"""FastAPI router for fornecedores + pedidos."""

from urllib.parse import quote
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.database import get_session
from mecaniko.fornecedores.db import PedidoPecaTable
from mecaniko.fornecedores.models import (
    AtualizarFornecedorRequest,
    AtualizarPedidoRequest,
    CriarFornecedorRequest,
    FornecedorResponse,
    PedidoResponse,
)
from mecaniko.fornecedores.repository import FornecedoresRepository
from mecaniko.oficinas.repository import OficinasRepository
from mecaniko.os.db import OSTable
from mecaniko.whatsapp import _render_body

router = APIRouter(prefix="/api")


_PRINT_STYLE = """
* { box-sizing: border-box; }
body {
  font-family: 'Helvetica Neue', Arial, sans-serif;
  color: #1C1F23;
  margin: 0 auto;
  padding: 32px;
  max-width: 720px;
}
h1 { font-size: 22px; margin: 0 0 4px; }
.subtitle { color: #6B7280; font-size: 13px; }
.section {
  margin-top: 28px;
  padding-top: 16px;
  border-top: 1px solid #E6E4DE;
}
.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 24px;
  font-size: 13px;
}
.label {
  color: #6B7280;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 2px;
}
.value { font-weight: 500; }
table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 16px;
  font-size: 13px;
}
th, td {
  text-align: left;
  padding: 10px 12px;
  border-bottom: 1px solid #EFEDE7;
}
th {
  background: #F4F2EC;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #6B7280;
}
td.right, th.right {
  text-align: right;
  font-family: 'JetBrains Mono', monospace;
}
.totals { margin-top: 16px; text-align: right; }
.totals .total-row {
  font-size: 16px;
  font-weight: 700;
  padding-top: 8px;
  border-top: 2px solid #1C1F23;
}
.footer {
  margin-top: 64px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}
.sig {
  border-top: 1px solid #1C1F23;
  padding-top: 6px;
  font-size: 11px;
  color: #6B7280;
  text-align: center;
}
.actions { margin: 24px 0; }
button {
  background: #1C1F23;
  color: white;
  border: 0;
  padding: 10px 18px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}
@media print {
  .actions { display: none; }
  body { padding: 0; }
}
"""


def _to_response(r) -> FornecedorResponse:
    return FornecedorResponse(
        id=r.id,
        nome=r.nome,
        whatsapp=r.whatsapp,
        especialidade=r.especialidade,
        ativo=r.ativo,
    )


@router.post("/fornecedores", response_model=FornecedorResponse, status_code=201)
async def criar_fornecedor(
    body: CriarFornecedorRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> FornecedorResponse:
    repo = FornecedoresRepository()
    row = await repo.create(
        session,
        oficina_id=oficina.id,
        nome=body.nome,
        whatsapp=body.whatsapp,
        especialidade=body.especialidade,
    )
    return _to_response(row)


@router.get("/fornecedores", response_model=list[FornecedorResponse])
async def listar_fornecedores(
    only_active: bool = False,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> list[FornecedorResponse]:
    repo = FornecedoresRepository()
    rows = await repo.list_by_oficina(session, oficina.id, only_active=only_active)
    return [_to_response(r) for r in rows]


@router.patch("/fornecedores/{fornecedor_id}", response_model=FornecedorResponse)
async def atualizar_fornecedor(
    fornecedor_id: UUID,
    body: AtualizarFornecedorRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> FornecedorResponse:
    repo = FornecedoresRepository()
    row = await repo.find_by_id(session, fornecedor_id)
    if row is None or str(row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="Fornecedor não encontrado")
    fields = {k: v for k, v in body.model_dump(exclude_unset=True).items()}
    row = await repo.update(session, fornecedor_id, **fields)
    return _to_response(row)


# ───────────────────────────────────────────────────────────────────────────
# Pedidos de peça
# ───────────────────────────────────────────────────────────────────────────


def _build_wa_link(p: PedidoPecaTable, oficina_nome: str) -> str | None:
    if p.status != "aguardando_envio_manual" or not p.fornecedor_whatsapp:
        return None
    valor_fmt = f"R$ {p.valor:.2f}".replace(".", ",")
    body = _render_body(
        "pedido_peca_fornecedor",
        {
            "1": oficina_nome or "Oficina",
            "2": "—",  # OS numero filled below
            "3": p.peca_descricao,
            "4": str(p.quantidade),
            "5": valor_fmt,
            "6": p.part_number or "—",
        },
    )
    digits = "".join(c for c in p.fornecedor_whatsapp if c.isdigit())
    return f"https://wa.me/{digits}?text={quote(body, safe='', encoding='utf-8')}"


def _pedido_to_response(
    p: PedidoPecaTable,
    *,
    os_numero: str | None,
    oficina_nome: str,
) -> PedidoResponse:
    wa_link: str | None = None
    if p.status == "aguardando_envio_manual" and p.fornecedor_whatsapp:
        valor_fmt = f"R$ {p.valor:.2f}".replace(".", ",")
        body = _render_body(
            "pedido_peca_fornecedor",
            {
                "1": oficina_nome or "Oficina",
                "2": os_numero or "—",
                "3": p.peca_descricao,
                "4": str(p.quantidade),
                "5": valor_fmt,
                "6": p.part_number or "—",
            },
        )
        digits = "".join(c for c in p.fornecedor_whatsapp if c.isdigit())
        wa_link = f"https://wa.me/{digits}?text={quote(body)}"

    return PedidoResponse(
        id=p.id,
        os_id=p.os_id,
        os_numero=os_numero,
        fornecedor_id=p.fornecedor_id,
        fornecedor_nome=p.fornecedor_nome,
        fornecedor_whatsapp=p.fornecedor_whatsapp,
        peca_descricao=p.peca_descricao,
        part_number=p.part_number,
        valor=str(p.valor),
        quantidade=p.quantidade,
        status=p.status,
        whatsapp_enviado_em=p.whatsapp_enviado_em.isoformat() if p.whatsapp_enviado_em else None,
        criado_em=p.criado_em.isoformat(),
        wa_link=wa_link,
    )


@router.get("/pedidos", response_model=list[PedidoResponse])
async def listar_pedidos(
    abertos: bool = True,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> list[PedidoResponse]:
    stmt = select(PedidoPecaTable).where(PedidoPecaTable.oficina_id == oficina.id)
    if abertos:
        stmt = stmt.where(
            PedidoPecaTable.status.in_(["aguardando_envio_manual", "enviado_whatsapp"])
        )
    stmt = stmt.order_by(PedidoPecaTable.criado_em.desc())
    result = await session.execute(stmt)
    pedidos = list(result.scalars().all())

    os_ids = {p.os_id for p in pedidos}
    os_map: dict[UUID, str] = {}
    if os_ids:
        os_stmt = select(OSTable.id, OSTable.numero).where(OSTable.id.in_(os_ids))
        for row in (await session.execute(os_stmt)).all():
            os_map[row.id] = row.numero

    of_repo = OficinasRepository()
    of_row = await of_repo.find_by_id(session, oficina.id)
    oficina_nome = of_row.nome if of_row else "Oficina"

    return [
        _pedido_to_response(p, os_numero=os_map.get(p.os_id), oficina_nome=oficina_nome)
        for p in pedidos
    ]


@router.patch("/pedidos/{pedido_id}", response_model=PedidoResponse)
async def atualizar_pedido(
    pedido_id: UUID,
    body: AtualizarPedidoRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> PedidoResponse:
    row = await session.get(PedidoPecaTable, pedido_id)
    if row is None or str(row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    row.status = body.status
    await session.commit()
    await session.refresh(row)

    os_row = await session.get(OSTable, row.os_id)
    of_repo = OficinasRepository()
    of_row = await of_repo.find_by_id(session, oficina.id)

    return _pedido_to_response(
        row,
        os_numero=os_row.numero if os_row else None,
        oficina_nome=of_row.nome if of_row else "Oficina",
    )


@router.get("/pedidos/{pedido_id}/imprimir", response_class=HTMLResponse)
async def imprimir_pedido(
    pedido_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
) -> HTMLResponse:
    row = await session.get(PedidoPecaTable, pedido_id)
    if row is None or str(row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="Pedido não encontrado")

    of_repo = OficinasRepository()
    of_row = await of_repo.find_by_id(session, oficina.id)
    os_row = await session.get(OSTable, row.os_id)

    valor_fmt = f"R$ {row.valor:.2f}".replace(".", ",")
    valor_total = row.valor * row.quantidade
    total_fmt = f"R$ {valor_total:.2f}".replace(".", ",")
    data_fmt = row.criado_em.strftime("%d/%m/%Y %H:%M")

    html = f"""<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>Ordem de Compra · {row.id}</title>
  <style>{_PRINT_STYLE}</style>
</head>
<body>
  <h1>Ordem de Compra</h1>
  <p class="subtitle">{(of_row.nome if of_row else 'Oficina')} · {data_fmt}</p>

  <div class="actions">
    <button onclick="window.print()">Imprimir / Salvar PDF</button>
  </div>

  <div class="section">
    <div class="grid">
      <div>
        <div class="label">De</div>
        <div class="value">{(of_row.nome if of_row else 'Oficina')}</div>
        <div>{(of_row.cnpj if of_row and of_row.cnpj else 'CNPJ não informado')}</div>
      </div>
      <div>
        <div class="label">Para</div>
        <div class="value">{row.fornecedor_nome}</div>
        <div>{row.fornecedor_whatsapp or 'WhatsApp não informado'}</div>
      </div>
      <div>
        <div class="label">OS de referência</div>
        <div class="value">{os_row.numero if os_row else '—'}</div>
      </div>
      <div>
        <div class="label">Pedido nº</div>
        <div class="value">{str(row.id)[:8].upper()}</div>
      </div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Descrição</th>
        <th>Código</th>
        <th class="right">Qtd</th>
        <th class="right">Valor unit.</th>
        <th class="right">Total</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>{row.peca_descricao}</td>
        <td>{row.part_number or '—'}</td>
        <td class="right">{row.quantidade}</td>
        <td class="right">{valor_fmt}</td>
        <td class="right">{total_fmt}</td>
      </tr>
    </tbody>
  </table>

  <div class="totals">
    <div class="total-row">Total: {total_fmt}</div>
  </div>

  <div class="footer">
    <div class="sig">Aprovação da oficina</div>
    <div class="sig">Confirmação do fornecedor</div>
  </div>
</body>
</html>"""
    return HTMLResponse(content=html)
