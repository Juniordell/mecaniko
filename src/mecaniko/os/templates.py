"""WhatsApp template names and variable builders for OS lifecycle events."""

from decimal import Decimal

TEMPLATE_CHEGADA = "os_chegada_confirmada"
TEMPLATE_APROVACAO_LINK = "os_aprovacao_link"
TEMPLATE_APROVADO = "os_aprovacao_confirmada"
TEMPLATE_EM_ANDAMENTO = "os_diagnostico_iniciado"
TEMPLATE_PRONTO = "os_veiculo_pronto"
TEMPLATE_PAGO = "os_pagamento_confirmado"
TEMPLATE_LEMBRETE = "os_lembrete_revisao"
TEMPLATE_PIX = "os_pix_cobranca"

_ALL = {
    TEMPLATE_CHEGADA,
    TEMPLATE_APROVACAO_LINK,
    TEMPLATE_APROVADO,
    TEMPLATE_EM_ANDAMENTO,
    TEMPLATE_PRONTO,
    TEMPLATE_PAGO,
    TEMPLATE_LEMBRETE,
    TEMPLATE_PIX,
}


def _fmt_brl(value) -> str:
    try:
        return f"R$ {Decimal(str(value)):.2f}".replace(".", ",")
    except Exception:
        return "R$ 0,00"


def build_vars(
    template: str,
    os_row,
    *,
    oficina_nome: str,
    base_url: str = "",
    mecanico_nome: str = "Mecânico",
    dias: int | None = None,
    pix_copia_cola: str = "",
) -> dict:
    if template not in _ALL:
        raise ValueError(f"Unknown template: {template!r}")

    veiculo = getattr(os_row, "veiculo_descricao", None) or _veiculo_desc(os_row)
    token = getattr(os_row, "token_aprovacao", None)
    approval_url = f"{base_url}/aprovacao/{token}" if token else ""

    if template == TEMPLATE_CHEGADA:
        return {"1": oficina_nome, "2": veiculo}
    if template == TEMPLATE_APROVACAO_LINK:
        total = _fmt_brl(getattr(os_row, "total", 0))
        return {"1": veiculo, "2": total, "3": approval_url}
    if template == TEMPLATE_APROVADO:
        total = _fmt_brl(getattr(os_row, "total", 0))
        return {"1": veiculo, "2": total}
    if template == TEMPLATE_EM_ANDAMENTO:
        return {"1": veiculo, "2": mecanico_nome}
    if template == TEMPLATE_PRONTO:
        total = _fmt_brl(getattr(os_row, "total", 0))
        return {"1": veiculo, "2": total}
    if template == TEMPLATE_PAGO:
        total = _fmt_brl(getattr(os_row, "total", 0))
        return {"1": total}
    if template == TEMPLATE_LEMBRETE:
        row_dias = getattr(os_row, "dias", None)
        effective_dias = dias if dias is not None else row_dias
        return {"1": veiculo, "2": str(effective_dias or 30)}
    if template == TEMPLATE_PIX:
        total = _fmt_brl(getattr(os_row, "total", 0))
        return {"1": veiculo, "2": total, "3": pix_copia_cola}
    raise ValueError(f"Unhandled template: {template!r}")


def _veiculo_desc(os_row) -> str:
    marca = getattr(os_row, "marca", "") or ""
    modelo = getattr(os_row, "modelo", "") or ""
    ano = getattr(os_row, "ano", "") or ""
    placa = getattr(os_row, "placa", "") or ""
    if marca or modelo:
        return f"{marca} {modelo} {ano}".strip()
    return placa or "veículo"
