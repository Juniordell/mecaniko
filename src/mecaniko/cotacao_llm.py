"""Real-time parts quotation using Claude with built-in web search.

Replaces the old MecanizouStub. Sends the user's query plus vehicle context
(marca/modelo/ano da OS) to Claude, which uses its web_search tool to scan
Brazilian auto parts sites and returns 3-5 structured offers.

Falls back to MecanizouStub when ANTHROPIC_API_KEY is not configured or
cotacao_llm_enabled is False, so dev/test environments keep working.
"""

import json
import logging
import re
from decimal import Decimal, InvalidOperation

from mecaniko.os.models import CotacaoResult

logger = logging.getLogger(__name__)


class LLMCotacaoClient:
    def __init__(self, api_key: str, model: str = "claude-sonnet-4-6") -> None:
        try:
            from anthropic import AsyncAnthropic
        except ImportError as exc:
            raise RuntimeError("anthropic package not installed") from exc
        self._client = AsyncAnthropic(api_key=api_key)
        self._model = model

    async def buscar(
        self,
        query: str,
        *,
        veiculo_marca: str | None = None,
        veiculo_modelo: str | None = None,
        veiculo_ano: int | None = None,
        **_ignored,
    ) -> list[CotacaoResult]:
        veiculo_descr = ""
        if veiculo_marca and veiculo_modelo:
            ano = f" {veiculo_ano}" if veiculo_ano else ""
            veiculo_descr = f" para {veiculo_marca} {veiculo_modelo}{ano}"

        prompt = f"""Cote a peça automotiva abaixo em sites brasileiros de autopeças.

PEÇA: {query}{veiculo_descr}

INSTRUÇÕES:
1. Use a ferramenta web_search para buscar a peça em sites como Mercado Livre,
   Karkulo, AutoPeçasBR, Comercial Automotiva, Promotor, lojas de distribuidores.
2. Encontre 3 a 5 ofertas reais com preços recentes (últimos 30 dias).
3. Prefira lojas brasileiras (.com.br) com avaliação positiva.
4. Responda APENAS com um JSON array, sem markdown, sem prefixos, sem
   explicações fora do JSON. Schema:

[
  {{
    "supplier_name": "nome da loja",
    "part_description": "descrição completa da peça",
    "part_number": "código do produto ou URL",
    "price": "R$ 99,90",
    "availability": "em_estoque"
  }}
]

availability deve ser: em_estoque | sob_encomenda | esgotado.
Se algum campo não estiver disponível, use string vazia (mantenha o campo)."""

        try:
            response = await self._client.messages.create(
                model=self._model,
                max_tokens=4096,
                tools=[
                    {
                        "type": "web_search_20250305",
                        "name": "web_search",
                        "max_uses": 5,
                    }
                ],
                messages=[{"role": "user", "content": prompt}],
            )
        except Exception as exc:
            logger.exception("LLMCotacao buscar failed query=%s err=%s", query, exc)
            return []

        text_content = ""
        for block in response.content:
            text = getattr(block, "text", None)
            if text:
                text_content = text  # last text block wins

        json_match = re.search(r"\[\s*\{.*?\}\s*\]", text_content, re.DOTALL)
        if not json_match:
            logger.warning("LLMCotacao no JSON in response: %s", text_content[:300])
            return []

        try:
            data = json.loads(json_match.group(0))
        except json.JSONDecodeError as exc:
            logger.warning("LLMCotacao invalid JSON err=%s body=%s", exc, json_match.group(0)[:300])
            return []

        results: list[CotacaoResult] = []
        for item in data:
            if not isinstance(item, dict):
                continue
            try:
                results.append(
                    CotacaoResult(
                        supplier_name=str(item.get("supplier_name", ""))[:100],
                        part_description=str(item.get("part_description", ""))[:200],
                        part_number=str(item.get("part_number", ""))[:200],
                        price=_parse_price(str(item.get("price", "0"))),
                        availability=str(item.get("availability", "em_estoque"))[:30],
                    )
                )
            except Exception as exc:
                logger.warning("LLMCotacao skipping item %s err=%s", item, exc)
        return results[:5]


def _parse_price(s: str) -> Decimal:
    """'R$ 1.234,56' -> Decimal('1234.56'). Best-effort, falls back to 0."""
    if not s:
        return Decimal("0")
    cleaned = re.sub(r"[^\d,.\-]", "", s)
    if "," in cleaned:
        cleaned = cleaned.replace(".", "").replace(",", ".")
    try:
        return Decimal(cleaned)
    except (InvalidOperation, ValueError):
        return Decimal("0")


def make_cotacao_client(settings):
    """Return the LLM client when Anthropic key is set, else fall back to stub.

    In production, falling back to the stub means workshops see the same
    three hardcoded "AutoPeças BR / PecasFácil / DistribuidoraNacional"
    rows every search instead of real prices — broken feature with no
    visible error. Log loudly so the misconfig is caught early.
    """
    if not getattr(settings, "cotacao_llm_enabled", True):
        logger.info("Cotação LLM disabled via setting; using MecanizouStub")
        from mecaniko.mecanizou import make_mecanizou_client
        return make_mecanizou_client(settings)
    api_key = getattr(settings, "anthropic_api_key", None)
    if not api_key:
        if getattr(settings, "is_production", False):
            logger.error(
                "Cotação LLM misconfigured in production: ANTHROPIC_API_KEY "
                "missing — falling back to MecanizouStub (3 hardcoded rows). "
                "Set ANTHROPIC_API_KEY on Railway to enable real web search."
            )
        else:
            logger.info(
                "ANTHROPIC_API_KEY not set; using MecanizouStub (dev mode)"
            )
        from mecaniko.mecanizou import make_mecanizou_client
        return make_mecanizou_client(settings)
    model = getattr(settings, "model_name", "claude-sonnet-4-6")
    return LLMCotacaoClient(api_key=api_key, model=model)
