"""NFS-e clients: logging stub + Focus NFe (REST) implementation.

The Focus NFe client is wired but inactive until ``settings.focus_nfe_token``
is set. Until then, ``make_nfse_client`` returns the logging stub so the OS
payment flow keeps working without real fiscal emission.

Activation steps when the first paying customer arrives:
  1. Create a Focus NFe account (https://focusnfe.com.br) — 30-day trial.
  2. In the Focus dashboard, register each oficina's CNPJ.
  3. Set ``FOCUS_NFE_TOKEN`` env var on Railway with the API token.
  4. Keep ``FOCUS_NFE_SANDBOX=true`` until homologação validates, then flip
     to ``false`` for production.
"""

import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal
from typing import Protocol

import httpx

logger = logging.getLogger(__name__)

FOCUS_SANDBOX_BASE = "https://homologacao.focusnfe.com.br"
FOCUS_PRODUCTION_BASE = "https://api.focusnfe.com.br"


@dataclass
class NFSeResult:
    numero_protocolo: str
    pdf_url: str | None
    emitida_em: datetime


@dataclass
class TomadorData:
    razao_social: str
    cnpj_cpf: str | None = None
    email: str | None = None


@dataclass
class PrestadorData:
    cnpj: str
    inscricao_municipal: str | None = None
    municipio_codigo_ibge: str | None = None


class NFSeClient(Protocol):
    def emitir(
        self,
        *,
        os_numero: str,
        cnpj_prestador: str | None,
        valor: Decimal,
        descricao: str,
        tomador_nome: str,
        tomador_doc: str | None = None,
    ) -> NFSeResult: ...


class LoggingNFSeClient:
    """Stub used in dev and until the Focus NFe trial is activated."""

    def emitir(
        self,
        *,
        os_numero: str,
        cnpj_prestador: str | None,
        valor: Decimal,
        descricao: str,
        tomador_nome: str,
        tomador_doc: str | None = None,
        **_ignored,
    ) -> NFSeResult:
        logger.info("NFS-e [stub] os=%s valor=%s prestador=%s", os_numero, valor, cnpj_prestador)
        return NFSeResult(
            numero_protocolo=f"NFSE-{os_numero}",
            pdf_url=None,
            emitida_em=datetime.now(timezone.utc),
        )


class FocusNFeClient:
    """Real NFS-e client using Focus NFe's REST API.

    Auth is HTTP Basic with the API token as username and an empty password.
    Emission is async on Focus's side: POST returns 202, status is polled via
    GET. We poll up to 6 times with backoff to keep the OS payment flow snappy
    — if the note isn't ready in ~10s we return a "processando" result and
    rely on the next status check (or webhook) to update.
    """

    def __init__(self, token: str, sandbox: bool = True) -> None:
        self._token = token
        self._base = FOCUS_SANDBOX_BASE if sandbox else FOCUS_PRODUCTION_BASE

    def emitir(
        self,
        *,
        os_numero: str,
        cnpj_prestador: str | None,
        valor: Decimal,
        descricao: str,
        tomador_nome: str,
        tomador_doc: str | None = None,
        inscricao_municipal: str | None = None,
        municipio_codigo_ibge: str | None = None,
    ) -> NFSeResult:
        if not cnpj_prestador:
            logger.warning("NFS-e: oficina sem CNPJ, fallback para stub os=%s", os_numero)
            return LoggingNFSeClient().emitir(
                os_numero=os_numero,
                cnpj_prestador=cnpj_prestador,
                valor=valor,
                descricao=descricao,
                tomador_nome=tomador_nome,
                tomador_doc=tomador_doc,
            )

        ref = f"mecaniko-{os_numero}"
        body = self._build_body(
            cnpj_prestador=cnpj_prestador,
            inscricao_municipal=inscricao_municipal,
            municipio_codigo_ibge=municipio_codigo_ibge,
            valor=valor,
            descricao=descricao,
            tomador_nome=tomador_nome,
            tomador_doc=tomador_doc,
        )

        try:
            with httpx.Client(timeout=15) as client:
                resp = client.post(
                    f"{self._base}/v2/nfse",
                    params={"ref": ref},
                    json=body,
                    auth=(self._token, ""),
                )
            if resp.status_code not in (200, 201, 202):
                logger.error(
                    "NFS-e Focus emit failed status=%s body=%s",
                    resp.status_code,
                    resp.text[:300],
                )
                return self._fallback(os_numero, "erro_envio")

            return self._poll(ref, os_numero)
        except Exception as exc:
            logger.exception("NFS-e Focus emit exception os=%s err=%s", os_numero, exc)
            return self._fallback(os_numero, "erro_excecao")

    def _poll(self, ref: str, os_numero: str) -> NFSeResult:
        delays = [0.5, 1, 2, 3, 4]
        for delay in delays:
            try:
                with httpx.Client(timeout=10) as client:
                    resp = client.get(
                        f"{self._base}/v2/nfse/{ref}",
                        auth=(self._token, ""),
                    )
                if resp.status_code != 200:
                    import time
                    time.sleep(delay)
                    continue
                data = resp.json()
                status = data.get("status")
                if status == "autorizado":
                    return NFSeResult(
                        numero_protocolo=str(data.get("numero", ref)),
                        pdf_url=data.get("url_pdf"),
                        emitida_em=datetime.now(timezone.utc),
                    )
                if status in ("erro_autorizacao", "cancelado"):
                    logger.error(
                        "NFS-e Focus rejected ref=%s status=%s msg=%s",
                        ref, status, data.get("mensagem_sefaz"),
                    )
                    return self._fallback(os_numero, f"focus_{status}")
                import time
                time.sleep(delay)
            except Exception as exc:
                logger.warning("NFS-e Focus poll error ref=%s err=%s", ref, exc)
        return NFSeResult(
            numero_protocolo=ref,
            pdf_url=None,
            emitida_em=datetime.now(timezone.utc),
        )

    @staticmethod
    def _fallback(os_numero: str, marker: str) -> NFSeResult:
        return NFSeResult(
            numero_protocolo=f"NFSE-{os_numero}-{marker}",
            pdf_url=None,
            emitida_em=datetime.now(timezone.utc),
        )

    @staticmethod
    def _build_body(
        *,
        cnpj_prestador: str,
        inscricao_municipal: str | None,
        municipio_codigo_ibge: str | None,
        valor: Decimal,
        descricao: str,
        tomador_nome: str,
        tomador_doc: str | None,
    ) -> dict:
        body: dict = {
            "data_emissao": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S"),
            "prestador": {
                "cnpj": _digits(cnpj_prestador),
            },
            "servico": {
                "discriminacao": descricao[:1000],
                "valor_servicos": float(valor),
                "iss_retido": False,
            },
        }
        if inscricao_municipal:
            body["prestador"]["inscricao_municipal"] = _digits(inscricao_municipal)
        if municipio_codigo_ibge:
            body["servico"]["codigo_municipio"] = municipio_codigo_ibge

        tomador: dict = {"razao_social": tomador_nome[:100]}
        if tomador_doc:
            doc = _digits(tomador_doc)
            if len(doc) == 14:
                tomador["cnpj"] = doc
            elif len(doc) == 11:
                tomador["cpf"] = doc
        body["tomador"] = tomador
        return body


def _digits(value: str) -> str:
    return "".join(c for c in (value or "") if c.isdigit())


def make_nfse_client(settings) -> NFSeClient:
    """Return the real Focus NFe client when a token is configured.

    Until the token is set (i.e. the user provisions the Focus NFe trial when
    the first paying customer arrives), this returns the logging stub.
    """
    token = getattr(settings, "focus_nfe_token", None)
    if isinstance(token, str) and token:
        sandbox = bool(getattr(settings, "focus_nfe_sandbox", True))
        return FocusNFeClient(token=token, sandbox=sandbox)
    return LoggingNFSeClient()
