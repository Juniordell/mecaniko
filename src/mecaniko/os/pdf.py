"""PDF generation for OS orçamento and recibo via reportlab.

Two public entrypoints:
- build_orcamento_pdf(os_row, oficina_row, cliente, veiculo) -> bytes
- build_recibo_pdf(os_row, oficina_row, cliente, veiculo) -> bytes

Returns raw PDF bytes; the route layer wraps in a Starlette Response.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from decimal import Decimal
from io import BytesIO
from typing import Any

import httpx
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Image,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

_pdf_log = logging.getLogger(__name__)


_INK = colors.HexColor("#0E1014")
_MUTE = colors.HexColor("#6B7384")
_LINE = colors.HexColor("#E4E6EB")
_SURFACE_2 = colors.HexColor("#F2F3F6")
_ACCENT = colors.HexColor("#E5B935")
_GREEN = colors.HexColor("#16A34A")
_ORANGE = colors.HexColor("#EA580C")


def _fmt_brl(v: Decimal | float | int | str | None) -> str:
    if v is None:
        return "—"
    try:
        n = Decimal(str(v))
    except Exception:
        return "—"
    s = f"{n:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"R$ {s}"


def _fmt_date(d: datetime | None) -> str:
    if d is None:
        return "—"
    return d.astimezone(timezone.utc).strftime("%d/%m/%Y")


def _styles() -> dict[str, ParagraphStyle]:
    base = getSampleStyleSheet()
    return {
        "h1": ParagraphStyle(
            "h1", parent=base["Heading1"],
            fontName="Helvetica-Bold", fontSize=20, textColor=_INK,
            leading=24, spaceAfter=4,
        ),
        "h2": ParagraphStyle(
            "h2", parent=base["Heading2"],
            fontName="Helvetica-Bold", fontSize=11, textColor=_INK,
            leading=14, spaceBefore=14, spaceAfter=6,
        ),
        "label": ParagraphStyle(
            "label", parent=base["Normal"],
            fontName="Helvetica-Bold", fontSize=8, textColor=_MUTE,
            leading=11, spaceAfter=2,
        ),
        "body": ParagraphStyle(
            "body", parent=base["Normal"],
            fontName="Helvetica", fontSize=10, textColor=_INK, leading=14,
        ),
        "small": ParagraphStyle(
            "small", parent=base["Normal"],
            fontName="Helvetica", fontSize=8.5, textColor=_MUTE, leading=11,
        ),
        "muted": ParagraphStyle(
            "muted", parent=base["Normal"],
            fontName="Helvetica", fontSize=10, textColor=_MUTE, leading=14,
        ),
    }


def _fetch_logo(url: str | None) -> Image | None:
    """Best-effort fetch + resize. Returns None on any failure (network,
    invalid image, SVG which reportlab doesn't render natively, etc.).
    """
    if not url:
        return None
    try:
        with httpx.Client(timeout=4.0) as client:
            resp = client.get(url)
        if not resp.is_success:
            return None
        # SVG isn't supported by reportlab.platypus.Image directly. Skip
        # and fall back to text-only header — better than crashing the PDF.
        if resp.headers.get("content-type", "").startswith("image/svg"):
            _pdf_log.info("PDF logo: SVG skipped (use PNG/JPG)")
            return None
        from io import BytesIO as _BytesIO
        img = Image(_BytesIO(resp.content), width=22 * mm, height=22 * mm, kind="proportional")
        return img
    except Exception:
        _pdf_log.warning("PDF logo fetch failed url=%s", url, exc_info=True)
        return None


def _header(oficina: Any, doc_title: str, doc_subtitle: str, styles: dict) -> list[Any]:
    nome = getattr(oficina, "nome", "Oficina")
    cnpj = getattr(oficina, "cnpj", None)
    end_parts = [
        getattr(oficina, "endereco", None),
        getattr(oficina, "cidade", None),
        getattr(oficina, "estado", None),
        getattr(oficina, "cep", None),
    ]
    endereco = " · ".join(p for p in end_parts if p)

    info = []
    info.append(Paragraph(f"<b>{nome}</b>", styles["body"]))
    if cnpj:
        info.append(Paragraph(f"CNPJ {cnpj}", styles["small"]))
    if endereco:
        info.append(Paragraph(endereco, styles["small"]))

    right = [
        Paragraph(doc_title, styles["h1"]),
        Paragraph(doc_subtitle, styles["small"]),
    ]

    logo = _fetch_logo(getattr(oficina, "logo_url", None))
    if logo is not None:
        # 3-col layout: logo · oficina-info · doc-title
        table = Table(
            [[logo, info, right]],
            colWidths=[26 * mm, 74 * mm, 80 * mm],
        )
    else:
        table = Table(
            [[info, right]],
            colWidths=[100 * mm, 80 * mm],
        )
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ALIGN", (-1, 0), (-1, 0), "RIGHT"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
    ]))
    return [table, Spacer(1, 6 * mm)]


def _cliente_veiculo_block(cliente: Any, veiculo: Any, os_row: Any, styles: dict) -> Any:
    cliente_nome = getattr(cliente, "nome", "—") if cliente else "—"
    cliente_tel = getattr(cliente, "telefone", "—") if cliente else "—"

    placa = getattr(veiculo, "placa", None) if veiculo else None
    if placa and len(placa) == 7:
        placa = f"{placa[:3]}-{placa[3:]}"

    veh_label = " ".join(
        str(p) for p in (
            getattr(veiculo, "marca", None) if veiculo else None,
            getattr(veiculo, "modelo", None) if veiculo else None,
            getattr(veiculo, "ano", None) if veiculo else None,
        ) if p
    ) or "—"
    cor = getattr(veiculo, "cor", None) if veiculo else None
    km = getattr(os_row, "quilometragem", None)

    rows = [
        [Paragraph("Cliente", styles["label"]), Paragraph(cliente_nome, styles["body"])],
        [Paragraph("WhatsApp", styles["label"]), Paragraph(cliente_tel, styles["body"])],
        [Paragraph("Veículo", styles["label"]), Paragraph(veh_label, styles["body"])],
        [Paragraph("Placa", styles["label"]),
         Paragraph(f"<b>{placa or '—'}</b>", styles["body"])],
    ]
    if cor:
        rows.append([Paragraph("Cor", styles["label"]), Paragraph(cor, styles["body"])])
    if km is not None:
        rows.append([
            Paragraph("Quilometragem", styles["label"]),
            Paragraph(f"{km:,} km".replace(",", "."), styles["body"]),
        ])

    table = Table(rows, colWidths=[35 * mm, 145 * mm])
    table.setStyle(TableStyle([
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BACKGROUND", (0, 0), (-1, -1), _SURFACE_2),
        ("BOX", (0, 0), (-1, -1), 0.5, _LINE),
        ("LEFTPADDING", (0, 0), (-1, -1), 12),
        ("RIGHTPADDING", (0, 0), (-1, -1), 12),
    ]))
    return table


def _itens_table(itens: list, desconto: Decimal, total: Decimal,
                 total_pecas: Decimal, total_mao_obra: Decimal,
                 styles: dict) -> Any:
    header = ["Item", "Qtd", "Unit.", "Total"]
    data: list[list[Any]] = [header]
    for it in itens:
        prefix = "Peça" if it.tipo == "peca" else "M.O."
        descricao = f"{prefix} — {it.descricao}"
        if getattr(it, "garantia_meses", None):
            descricao += (
                f"<br/><font size='8' color='#6B7384'>"
                f"Garantia {it.garantia_meses} meses</font>"
            )
        data.append([
            Paragraph(descricao, styles["body"]),
            f"{it.quantidade}",
            _fmt_brl(it.valor_unitario),
            _fmt_brl(it.valor_total),
        ])

    if not itens:
        data.append([Paragraph("<i>Sem itens</i>", styles["muted"]), "", "", ""])

    sub = total_pecas + total_mao_obra
    data.append(["", "", "Subtotal peças", _fmt_brl(total_pecas)])
    data.append(["", "", "Subtotal mão de obra", _fmt_brl(total_mao_obra)])
    if Decimal(str(desconto or 0)) > 0:
        data.append(["", "", "Desconto", f"− {_fmt_brl(desconto)}"])
        data.append(["", "", "Subtotal", _fmt_brl(sub)])
    data.append(["", "", Paragraph("<b>TOTAL</b>", styles["body"]),
                 Paragraph(f"<b>{_fmt_brl(total)}</b>", styles["body"])])

    last = len(data) - 1
    extra_summary_rows = 3 if Decimal(str(desconto or 0)) > 0 else 2
    summary_start = last - extra_summary_rows

    style = TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), _INK),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, 0), 9),
        ("ALIGN", (1, 0), (-1, 0), "RIGHT"),
        ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
        ("TOPPADDING", (0, 0), (-1, 0), 8),
        ("BOTTOMPADDING", (0, 1), (-1, -1), 6),
        ("TOPPADDING", (0, 1), (-1, -1), 6),
        ("LINEBELOW", (0, 1), (-1, -1), 0.4, _LINE),
        ("LINEBELOW", (0, summary_start - 1), (-1, summary_start - 1), 1.2, _INK),
        ("FONTSIZE", (0, summary_start), (-1, last - 1), 9),
        ("TEXTCOLOR", (0, summary_start), (-1, last - 1), _MUTE),
        ("FONTSIZE", (0, last), (-1, last), 11),
        ("BACKGROUND", (0, last), (-1, last), _SURFACE_2),
        ("LINEABOVE", (0, last), (-1, last), 1.2, _INK),
    ])
    if Decimal(str(desconto or 0)) > 0:
        style.add("TEXTCOLOR", (2, summary_start + 2), (-1, summary_start + 2), _ORANGE)

    table = Table(
        data,
        colWidths=[95 * mm, 15 * mm, 32 * mm, 38 * mm],
    )
    table.setStyle(style)
    return table


def _build_pdf(elements: list[Any]) -> bytes:
    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=15 * mm,
        bottomMargin=18 * mm,
    )
    doc.build(elements)
    return buf.getvalue()


def build_orcamento_pdf(
    *,
    os_row: Any,
    oficina: Any,
    cliente: Any,
    veiculo: Any,
) -> bytes:
    styles = _styles()
    el: list[Any] = []
    el += _header(
        oficina,
        doc_title="ORÇAMENTO",
        doc_subtitle=(
            f"Nº {getattr(os_row, 'numero', '')} · "
            f"{_fmt_date(getattr(os_row, 'criado_em', None))}"
        ),
        styles=styles,
    )
    el.append(_cliente_veiculo_block(cliente, veiculo, os_row, styles))
    el.append(Spacer(1, 6 * mm))

    if getattr(os_row, "descricao_estruturada", None):
        el.append(Paragraph("Diagnóstico", styles["h2"]))
        el.append(Paragraph(os_row.descricao_estruturada, styles["body"]))

    el.append(Paragraph("Itens", styles["h2"]))
    el.append(_itens_table(
        getattr(os_row, "itens", []) or [],
        Decimal(str(getattr(os_row, "desconto", 0) or 0)),
        Decimal(str(getattr(os_row, "total", 0) or 0)),
        Decimal(str(getattr(os_row, "total_pecas", 0) or 0)),
        Decimal(str(getattr(os_row, "total_mao_obra", 0) or 0)),
        styles,
    ))

    el.append(Spacer(1, 8 * mm))
    el.append(Paragraph(
        "Validade do orçamento: 7 dias. Sujeito a alteração mediante diagnóstico complementar.",
        styles["small"],
    ))
    el.append(Spacer(1, 14 * mm))
    el.append(Paragraph("________________________________________", styles["small"]))
    el.append(Paragraph("Assinatura do cliente", styles["small"]))

    return _build_pdf(el)


def build_recibo_pdf(
    *,
    os_row: Any,
    oficina: Any,
    cliente: Any,
    veiculo: Any,
) -> bytes:
    styles = _styles()
    el: list[Any] = []
    el += _header(
        oficina,
        doc_title="RECIBO",
        doc_subtitle=(
            f"Nº {getattr(os_row, 'numero', '')} · "
            f"{_fmt_date(getattr(os_row, 'criado_em', None))}"
        ),
        styles=styles,
    )
    el.append(_cliente_veiculo_block(cliente, veiculo, os_row, styles))
    el.append(Spacer(1, 6 * mm))

    valor = Decimal(str(getattr(os_row, "total", 0) or 0))
    nome = getattr(cliente, "nome", "—") if cliente else "—"
    nfse = getattr(os_row, "nfse_numero", None)

    declaracao = (
        f"Recebemos de <b>{nome}</b> a importância de <b>{_fmt_brl(valor)}</b>, "
        f"referente aos serviços prestados na ordem de serviço "
        f"<b>{getattr(os_row, 'numero', '')}</b>."
    )
    el.append(Paragraph(declaracao, styles["body"]))
    el.append(Spacer(1, 4 * mm))

    el.append(Paragraph("Detalhamento", styles["h2"]))
    el.append(_itens_table(
        getattr(os_row, "itens", []) or [],
        Decimal(str(getattr(os_row, "desconto", 0) or 0)),
        valor,
        Decimal(str(getattr(os_row, "total_pecas", 0) or 0)),
        Decimal(str(getattr(os_row, "total_mao_obra", 0) or 0)),
        styles,
    ))

    if nfse:
        el.append(Spacer(1, 4 * mm))
        el.append(Paragraph(f"NFS-e: <b>{nfse}</b>", styles["small"]))

    el.append(Spacer(1, 12 * mm))
    el.append(Paragraph(
        f"Pagamento confirmado em {_fmt_date(getattr(os_row, 'atualizado_em', None))}.",
        styles["muted"],
    ))
    el.append(Spacer(1, 18 * mm))
    el.append(Paragraph("________________________________________", styles["small"]))
    el.append(Paragraph(getattr(oficina, "nome", "Oficina"), styles["small"]))

    return _build_pdf(el)
