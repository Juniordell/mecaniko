"""FastAPI router for Cliente and Veiculo endpoints."""

import csv
from datetime import datetime, timezone
from io import StringIO
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.clientes.models import (
    AtualizarClienteRequest,
    ClienteDetalheResponse,
    ClienteListItem,
    CriarClienteRequest,
    CriarVeiculoRequest,
    OSResumo,
    VeiculoHistoricoResponse,
    VeiculoResumo,
)
from mecaniko.clientes.repository import ClienteRepository, VeiculoRepository
from mecaniko.database import get_session

router = APIRouter(prefix="/api")


def _dias(ultima_visita: datetime | None) -> int | None:
    if ultima_visita is None:
        return None
    return (datetime.now(timezone.utc).date() - ultima_visita.date()).days


# ---------------------------------------------------------------------------
# GET /api/clientes — list all clients for oficina
# ---------------------------------------------------------------------------


@router.get("/clientes", response_model=list[ClienteListItem])
async def listar_clientes(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = ClienteRepository()
    stats = await repo.list_with_stats(session, oficina.id)
    return [
        ClienteListItem(
            id=s.cliente.id,
            nome=s.cliente.nome,
            telefone=s.cliente.telefone,
            email=s.cliente.email,
            total_veiculos=s.total_veiculos,
            total_os=s.total_os,
            ultima_visita=s.ultima_visita,
            dias_desde_ultima_visita=_dias(s.ultima_visita),
        )
        for s in stats
    ]


# ---------------------------------------------------------------------------
# GET /api/clientes.csv — export all clients to CSV
# MUST come before /clientes/{id}
# ---------------------------------------------------------------------------


@router.get("/clientes.csv")
async def exportar_clientes_csv(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = ClienteRepository()
    stats = await repo.list_with_stats(session, oficina.id)

    buf = StringIO()
    writer = csv.writer(buf, dialect="excel")
    writer.writerow([
        "nome", "telefone", "email", "veiculos", "os_count",
        "ultima_visita", "dias_desde_ultima_visita",
    ])
    for s in stats:
        writer.writerow([
            s.cliente.nome,
            s.cliente.telefone,
            s.cliente.email or "",
            s.total_veiculos,
            s.total_os,
            s.ultima_visita.strftime("%Y-%m-%d") if s.ultima_visita else "",
            _dias(s.ultima_visita) if s.ultima_visita else "",
        ])

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    return Response(
        content=buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="clientes-{today}.csv"',
        },
    )


# ---------------------------------------------------------------------------
# GET /api/clientes/retorno — clients not seen in >90 days (FR-03)
# MUST come before /clientes/{id}
# ---------------------------------------------------------------------------


@router.get("/clientes/retorno", response_model=list[ClienteListItem])
async def listar_clientes_retorno(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = ClienteRepository()
    stats = await repo.list_with_stats(session, oficina.id)

    items = []
    for s in stats:
        dias = _dias(s.ultima_visita)
        if dias is None or dias > 90:
            items.append(
                ClienteListItem(
                    id=s.cliente.id,
                    nome=s.cliente.nome,
                    telefone=s.cliente.telefone,
                    email=s.cliente.email,
                    total_veiculos=s.total_veiculos,
                    total_os=s.total_os,
                    ultima_visita=s.ultima_visita,
                    dias_desde_ultima_visita=dias,
                )
            )

    items.sort(
        key=lambda x: (x.dias_desde_ultima_visita is None, -(x.dias_desde_ultima_visita or 0))
    )
    return items


# ---------------------------------------------------------------------------
# GET /api/clientes/{id} — get client detail with vehicles
# ---------------------------------------------------------------------------


@router.get("/clientes/{id}", response_model=ClienteDetalheResponse)
async def get_cliente(
    id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = ClienteRepository()
    result = await repo.get_with_vehicles(session, id, oficina.id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    cliente, veiculo_stats = result
    return ClienteDetalheResponse(
        id=cliente.id,
        nome=cliente.nome,
        telefone=cliente.telefone,
        email=cliente.email,
        dias_desde_ultima_visita=_dias(
            max(
                (vs.ultima_visita for vs in veiculo_stats if vs.ultima_visita is not None),
                default=None,
            )
        ),
        veiculos=[
            VeiculoResumo(
                id=vs.veiculo.id,
                placa=vs.veiculo.placa,
                marca=vs.veiculo.marca,
                modelo=vs.veiculo.modelo,
                ano=vs.veiculo.ano,
                total_os=vs.total_os,
                ultima_visita=vs.ultima_visita,
            )
            for vs in veiculo_stats
        ],
    )


# ---------------------------------------------------------------------------
# PUT /api/clientes/{id} — update client nome and email
# ---------------------------------------------------------------------------


@router.put("/clientes/{id}", response_model=ClienteDetalheResponse)
async def update_cliente(
    id: UUID,
    body: AtualizarClienteRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = ClienteRepository()
    existing = await repo.find_by_id(session, id)
    if existing is None or str(existing.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    raw = body.model_dump(exclude_unset=True)
    updated = await repo.update(
        session,
        id,
        nome=raw.get("nome"),
        telefone=raw.get("telefone"),
        email=raw.get("email"),
        email_provided="email" in raw,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    result = await repo.get_with_vehicles(session, id, oficina.id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cliente não encontrado")
    cliente, veiculo_stats = result
    return ClienteDetalheResponse(
        id=cliente.id,
        nome=cliente.nome,
        telefone=cliente.telefone,
        email=cliente.email,
        dias_desde_ultima_visita=_dias(
            max(
                (vs.ultima_visita for vs in veiculo_stats if vs.ultima_visita is not None),
                default=None,
            )
        ),
        veiculos=[
            VeiculoResumo(
                id=vs.veiculo.id,
                placa=vs.veiculo.placa,
                marca=vs.veiculo.marca,
                modelo=vs.veiculo.modelo,
                ano=vs.veiculo.ano,
                total_os=vs.total_os,
                ultima_visita=vs.ultima_visita,
            )
            for vs in veiculo_stats
        ],
    )


# ---------------------------------------------------------------------------
# POST /api/clientes — create a standalone client (without OS)
# ---------------------------------------------------------------------------


@router.post("/clientes", response_model=ClienteListItem, status_code=201)
async def criar_cliente(
    body: CriarClienteRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = ClienteRepository()
    existing = await repo.find_by_telefone_and_oficina(session, body.telefone, oficina.id)
    if existing is not None:
        raise HTTPException(status_code=409, detail="Telefone já cadastrado nesta oficina")
    cliente = await repo.create(
        session,
        nome=body.nome,
        telefone=body.telefone,
        email=body.email,
        oficina_id=oficina.id,
    )
    return ClienteListItem(
        id=cliente.id,
        nome=cliente.nome,
        telefone=cliente.telefone,
        email=cliente.email,
        total_veiculos=0,
        total_os=0,
        ultima_visita=None,
        dias_desde_ultima_visita=None,
    )


# ---------------------------------------------------------------------------
# POST /api/veiculos — create a vehicle for an existing client
# ---------------------------------------------------------------------------


@router.post("/veiculos", response_model=VeiculoResumo, status_code=201)
async def criar_veiculo(
    body: CriarVeiculoRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    cliente_repo = ClienteRepository()
    cliente = await cliente_repo.find_by_id(session, body.cliente_id)
    if cliente is None or str(cliente.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="Cliente não encontrado nesta oficina")

    veiculo_repo = VeiculoRepository()
    try:
        veiculo = await veiculo_repo.create_for_oficina(
            session,
            placa=body.placa,
            marca=body.marca,
            modelo=body.modelo,
            ano=body.ano,
            cor=body.cor,
            cliente_id=body.cliente_id,
            oficina_id=oficina.id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc

    return VeiculoResumo(
        id=veiculo.id,
        placa=veiculo.placa,
        marca=veiculo.marca,
        modelo=veiculo.modelo,
        ano=veiculo.ano,
        total_os=0,
        ultima_visita=None,
    )


# ---------------------------------------------------------------------------
# GET /api/veiculos/{placa} — vehicle history
# ---------------------------------------------------------------------------


@router.get("/veiculos/{placa}", response_model=VeiculoHistoricoResponse)
async def get_veiculo_historico(
    placa: str,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    placa_norm = placa.upper().replace("-", "").replace(" ", "")
    repo = VeiculoRepository()
    result = await repo.find_by_placa_with_history(session, placa_norm, oficina.id)
    if result is None:
        raise HTTPException(status_code=404, detail="Veículo não encontrado")

    veiculo, cliente, os_list = result
    concluidas = [o for o in os_list if o.status == "concluida"]
    ultima_visita = max((o.criado_em for o in concluidas), default=None)

    return VeiculoHistoricoResponse(
        id=veiculo.id,
        placa=veiculo.placa,
        marca=veiculo.marca,
        modelo=veiculo.modelo,
        ano=veiculo.ano,
        cor=veiculo.cor,
        cliente_id=veiculo.cliente_id,
        cliente_nome=cliente.nome,
        cliente_telefone=cliente.telefone,
        total_visitas=len(concluidas),
        ultima_visita=ultima_visita,
        historico=[
            OSResumo(
                id=o.id,
                numero=o.numero,
                status=o.status,
                tipo_servico=o.tipo_servico,
                descricao_estruturada=o.descricao_estruturada,
                total=o.total,
                criado_em=o.criado_em,
                aprovado_em=o.aprovado_em,
            )
            for o in os_list
        ],
    )
