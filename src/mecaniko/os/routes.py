"""FastAPI router for OS Digital endpoints."""

import asyncio
import logging
from uuid import UUID

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    HTTPException,
    Request,
    Response,
    UploadFile,
)
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.service import log_from_oficina
from mecaniko.auth import Oficina, get_current_oficina
from mecaniko.clientes.db import ClienteTable, VeiculoTable
from mecaniko.clientes.repository import ClienteRepository, VeiculoRepository
from mecaniko.config import get_settings
from mecaniko.database import get_session, get_session_factory
from mecaniko.notificacoes.service import notify_safe
from mecaniko.mecanicos.db import MecanicoTable
from mecaniko.mecanicos.models import AtribuirMecanicoRequest
from mecaniko.mecanicos.repository import MecanicoRepository
from mecaniko.nfse import make_nfse_client
from mecaniko.os.models import (
    AdicionarItemRequest,
    AprovarOSRequest,
    AtualizarDescontoRequest,
    CotacaoResponse,
    CotacaoResult,
    CriarOSRequest,
    OSStatus,
    PedirRequest,
    PedirResponse,
    PixResponse,
)
from mecaniko.os.pdf import build_orcamento_pdf, build_recibo_pdf
from mecaniko.os.repository import LembreteRepository, OSRepository
from mecaniko.rate_limit import limiter
from mecaniko.os.service import CotacaoService, OSService
from mecaniko.pix import build_pix_payload, build_pix_qr
from mecaniko.storage import make_storage
from mecaniko.whatsapp import make_whatsapp_client

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api")


def _str_or_none(value):
    return value if isinstance(value, str) else None


def _int_or_none(value):
    return value if isinstance(value, int) else None


def _veiculo_field(veiculo_id, veiculo_map, field):
    v = veiculo_map.get(veiculo_id)
    if v is None:
        return None
    val = getattr(v, field, None)
    if field == "ano":
        return _int_or_none(val)
    return _str_or_none(val)


def _cliente_name(veiculo_id, veiculo_map, cliente_map):
    v = veiculo_map.get(veiculo_id)
    if v is None:
        return None
    c = cliente_map.get(v.cliente_id)
    return _str_or_none(c.nome) if c else None


def _photo_url(path: str) -> str:
    """Normalize a stored photo path to a URL the frontend can fetch.

    Old rows store relative paths like 'os/{id}/fotos/foo.jpg'. Mount serves
    these under /uploads/. Absolute URLs and already-prefixed paths pass through.
    """
    if not path:
        return path
    if path.startswith("http://") or path.startswith("https://"):
        return path
    if path.startswith("/"):
        return path
    return f"/uploads/{path}"


def _service() -> OSService:
    settings = get_settings()
    backend_base = settings.base_url.rstrip("/")
    return OSService(
        os_repo=OSRepository(),
        cliente_repo=ClienteRepository(),
        veiculo_repo=VeiculoRepository(),
        whatsapp=make_whatsapp_client(settings),
        nfse_client=make_nfse_client(settings),
        base_url=settings.canonical_frontend_url,
        status_callback_url=f"{backend_base}/api/webhooks/twilio/status",
    )


# ---------------------------------------------------------------------------
# GET /api/os — list all OS for the current oficina
# ---------------------------------------------------------------------------


@router.get("/os")
async def listar_os(
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    from sqlalchemy import select as _select

    from mecaniko.clientes.db import ClienteTable, VeiculoTable

    repo = OSRepository()
    rows = await repo.list_by_oficina(session, oficina.id)

    mecanico_ids = {r.mecanico_id for r in rows if r.mecanico_id}
    mecanico_names: dict = {}
    if mecanico_ids:
        result = await session.execute(
            _select(MecanicoTable).where(
                MecanicoTable.id.in_(mecanico_ids),
                MecanicoTable.oficina_id == oficina.id,
            )
        )
        for m in result.scalars():
            mecanico_names[m.id] = m.nome

    veiculo_ids = {r.veiculo_id for r in rows}
    veiculo_map: dict = {}
    cliente_map: dict = {}
    if veiculo_ids:
        v_result = await session.execute(
            _select(VeiculoTable).where(VeiculoTable.id.in_(veiculo_ids))
        )
        veiculos = list(v_result.scalars())
        for v in veiculos:
            veiculo_map[v.id] = v
        cliente_ids = {v.cliente_id for v in veiculos}
        if cliente_ids:
            c_result = await session.execute(
                _select(ClienteTable).where(ClienteTable.id.in_(cliente_ids))
            )
            for c in c_result.scalars():
                cliente_map[c.id] = c

    return [
        {
            "id": str(r.id),
            "numero": r.numero,
            "status": r.status,
            "criado_em": r.criado_em,
            "iniciado_em": r.iniciado_em,
            "veiculo_id": str(r.veiculo_id),
            "fotos": [_photo_url(p) for p in (r.fotos or [])],
            "voz_url": r.voz_url,
            "descricao_transcrita": r.descricao_transcrita,
            "tipo_servico": r.tipo_servico,
            "descricao_estruturada": r.descricao_estruturada,
            "itens": [
                {
                    "id": str(i.id),
                    "descricao": i.descricao,
                    "tipo": i.tipo,
                    "quantidade": str(i.quantidade),
                    "valor_unitario": str(i.valor_unitario),
                    "valor_total": str(i.valor_total),
                    "aprovado": i.aprovado,
                    "garantia_meses": i.garantia_meses,
                }
                for i in (r.itens or [])
            ],
            "total_mao_obra": str(r.total_mao_obra),
            "total_pecas": str(r.total_pecas),
            "desconto": str(r.desconto),
            "total": str(r.total),
            "quilometragem": r.quilometragem,
            "token_aprovacao": str(r.token_aprovacao) if r.token_aprovacao else None,
            "token_expira_em": r.token_expira_em,
            "aprovado_em": r.aprovado_em,
            "whatsapp_status": r.whatsapp_status,
            "whatsapp_status_at": r.whatsapp_status_at,
            "mecanico_id": str(r.mecanico_id) if r.mecanico_id else None,
            "mecanico_nome": mecanico_names.get(r.mecanico_id) if r.mecanico_id else None,
            "cliente_nome": _cliente_name(r.veiculo_id, veiculo_map, cliente_map),
            "veiculo_placa": _veiculo_field(r.veiculo_id, veiculo_map, "placa"),
            "veiculo_marca": _veiculo_field(r.veiculo_id, veiculo_map, "marca"),
            "veiculo_modelo": _veiculo_field(r.veiculo_id, veiculo_map, "modelo"),
            "veiculo_ano": _veiculo_field(r.veiculo_id, veiculo_map, "ano"),
            "veiculo_cor": _veiculo_field(r.veiculo_id, veiculo_map, "cor"),
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# GET /api/os/{os_id} — fetch a single OS
# ---------------------------------------------------------------------------


@router.get("/os/{os_id}")
async def get_os(
    os_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    row = await repo.find_by_id(session, os_id)
    if row is None or str(row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="OS não encontrada")

    mecanico_nome = None
    if row.mecanico_id:
        mecanico_row = await session.get(MecanicoTable, row.mecanico_id)
        mecanico_nome = mecanico_row.nome if mecanico_row else None

    veiculo = await session.get(VeiculoTable, row.veiculo_id)
    cliente = None
    if veiculo:
        cliente = await session.get(ClienteTable, veiculo.cliente_id)

    return {
        "id": str(row.id),
        "numero": row.numero,
        "status": row.status,
        "criado_em": row.criado_em,
        "iniciado_em": row.iniciado_em,
        "veiculo_id": str(row.veiculo_id),
        "fotos": [_photo_url(p) for p in (row.fotos or [])],
        "voz_url": row.voz_url,
        "descricao_transcrita": row.descricao_transcrita,
        "tipo_servico": row.tipo_servico,
        "descricao_estruturada": row.descricao_estruturada,
        "itens": [
            {
                "id": str(i.id),
                "descricao": i.descricao,
                "tipo": i.tipo,
                "quantidade": str(i.quantidade),
                "valor_unitario": str(i.valor_unitario),
                "valor_total": str(i.valor_total),
                "aprovado": i.aprovado,
                "garantia_meses": i.garantia_meses,
            }
            for i in (row.itens or [])
        ],
        "total_mao_obra": str(row.total_mao_obra),
        "total_pecas": str(row.total_pecas),
        "desconto": str(row.desconto),
        "total": str(row.total),
        "quilometragem": row.quilometragem,
        "token_aprovacao": str(row.token_aprovacao) if row.token_aprovacao else None,
        "token_expira_em": row.token_expira_em,
        "aprovado_em": row.aprovado_em,
        "nfse_numero": row.nfse_numero,
        "nfse_pdf_url": row.nfse_pdf_url,
        "nfse_emitida_em": row.nfse_emitida_em,
        "whatsapp_status": row.whatsapp_status,
        "whatsapp_status_at": row.whatsapp_status_at,
        "mecanico_id": str(row.mecanico_id) if row.mecanico_id else None,
        "mecanico_nome": mecanico_nome,
        "cliente_nome": _str_or_none(cliente.nome) if cliente else None,
        "veiculo_placa": _str_or_none(veiculo.placa) if veiculo else None,
        "veiculo_marca": _str_or_none(veiculo.marca) if veiculo else None,
        "veiculo_modelo": _str_or_none(veiculo.modelo) if veiculo else None,
        "veiculo_ano": _int_or_none(veiculo.ano) if veiculo else None,
        "veiculo_cor": _str_or_none(veiculo.cor) if veiculo else None,
    }


# ---------------------------------------------------------------------------
# POST /api/os — create a new Ordem de Servico
# ---------------------------------------------------------------------------


@router.post("/os", status_code=201)
async def criar_os(
    body: CriarOSRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    svc = _service()
    try:
        row = await svc.criar_os(
            session,
            oficina_id=oficina.id,
            oficina_nome=getattr(oficina, "nome", "Oficina"),
            mecanico_id=None,
            telefone_cliente=body.telefone_cliente,
            placa=body.placa,
            marca=body.marca,
            modelo=body.modelo,
            ano=body.ano,
            cor=body.cor,
            quilometragem=body.quilometragem,
            nome_cliente=body.nome_cliente,
            descricao=body.descricao,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    await log_from_oficina(
        session,
        oficina,
        action="os.created",
        target_type="os",
        target_id=str(row.id),
        meta={"numero": row.numero, "placa": body.placa},
    )
    await session.commit()
    return {"id": str(row.id), "numero": row.numero, "status": row.status}


# ---------------------------------------------------------------------------
# POST /api/os/{os_id}/fotos — attach a photo
# ---------------------------------------------------------------------------


_FOTO_MAX_BYTES = 10_000_000  # 10 MB — typical phone photo
_FOTO_MIMES = {
    "image/jpeg", "image/jpg", "image/png", "image/webp", "image/heic", "image/heif",
}
_VOZ_MAX_BYTES = 25_000_000  # 25 MB — comfortably covers ~30min ogg/opus
_VOZ_MIMES = {
    "audio/ogg", "audio/opus", "audio/webm", "audio/mp4", "audio/mpeg",
    "audio/wav", "audio/x-wav", "audio/mp3", "audio/aac", "audio/3gpp",
}


def _looks_like_image(content: bytes) -> bool:
    """Verify the bytes actually start with a known image signature.

    Content-Type is client-declared and the storage backend serves user files
    from a public domain, so an attacker could otherwise upload an HTML/SVG
    polyglot under an image name and get it rendered in a victim's browser on
    the CDN origin. Magic-byte sniffing closes that.
    """
    if len(content) < 12:
        return False
    return (
        content[:3] == b"\xff\xd8\xff"  # JPEG
        or content[:8] == b"\x89PNG\r\n\x1a\n"  # PNG
        or (content[:4] == b"RIFF" and content[8:12] == b"WEBP")  # WebP
        or content[4:8] == b"ftyp"  # HEIC/HEIF (and other ISO-BMFF)
    )


@router.post("/os/{os_id}/fotos")
async def upload_foto(
    os_id: UUID,
    file: UploadFile,
    request: Request,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    # Tenant gate — OS must belong to the requesting oficina.
    repo = OSRepository()
    if await repo.find_by_id(session, os_id, oficina.id) is None:
        raise HTTPException(status_code=404, detail="OS não encontrada")

    # Require a declared image content-type — the `and` guard used to skip
    # validation entirely when the client sent a blank/missing type.
    if file.content_type not in _FOTO_MIMES:
        raise HTTPException(
            status_code=400,
            detail="Formato não suportado. Use JPG, PNG, WebP ou HEIC.",
        )

    storage = make_storage(get_settings())
    content = await file.read()
    if len(content) > _FOTO_MAX_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Foto grande demais. Máx {_FOTO_MAX_BYTES // 1_000_000} MB.",
        )
    # Content-Type is client-declared; confirm the bytes are actually an image
    # so a polyglot can't be stored and served inline from the CDN.
    if not _looks_like_image(content):
        raise HTTPException(status_code=400, detail="Arquivo não é uma imagem válida.")
    url = storage.save(content, f"os/{os_id}/fotos", file.filename or "foto.jpg")
    row = await repo.add_foto(session, os_id, url)
    return {"foto_url": _photo_url(url), "total_fotos": len(row.fotos)}


@router.delete("/os/{os_id}/fotos")
async def delete_foto(
    os_id: UUID,
    foto_url: str,
    request: Request,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    row = await repo.find_by_id(session, os_id)
    if row is None or str(row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="OS não encontrada")

    updated = await repo.remove_foto(session, os_id, foto_url)
    if updated is None:
        raise HTTPException(status_code=404, detail="OS não encontrada")

    # Best-effort: also delete from the underlying storage backend. The S3
    # delete is a sync boto3 call — run it off the event loop like the upload.
    storage = make_storage(get_settings())
    await asyncio.to_thread(storage.delete, foto_url)

    return {"total_fotos": len(updated.fotos or [])}


# ---------------------------------------------------------------------------
# POST /api/os/{os_id}/voz — attach voice note and kick off AI processing
# ---------------------------------------------------------------------------


@router.post("/os/{os_id}/voz", status_code=202)
@limiter.limit("20/minute")
async def upload_voz(
    os_id: UUID,
    file: UploadFile,
    background_tasks: BackgroundTasks,
    request: Request,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    """Upload + queue transcription. Returns 202 immediately.

    The response shouldn't block on either the storage upload (S3 PUT can
    take 1-2s on slower connections from BR) or the Whisper call (10-15s
    for a 30s clip). Pattern:

    1. Read bytes (fast, async).
    2. Hand the storage upload to the threadpool via asyncio.to_thread —
       boto3.put_object() is sync, so without this it'd block the event
       loop and freeze every other in-flight request to this worker for
       the duration. Local filesystem writes are also blocking but tiny.
    3. Persist voz_url so the UI can render the player immediately.
    4. Queue Whisper + Anthropic via BackgroundTasks (already non-blocking
       since FastAPI awaits the async fn after returning the response).
    """
    import asyncio
    # Tenant gate — block IDOR via os_id of another oficina.
    repo = OSRepository()
    if await repo.find_by_id(session, os_id, oficina.id) is None:
        raise HTTPException(status_code=404, detail="OS não encontrada")

    # Require a declared audio content-type (the `and` guard used to skip the
    # check on a blank/missing type).
    if file.content_type not in _VOZ_MIMES:
        raise HTTPException(
            status_code=400,
            detail="Formato de áudio não suportado. Use OGG, WebM, MP3 ou WAV.",
        )

    storage = make_storage(get_settings())
    content = await file.read()
    if len(content) > _VOZ_MAX_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Áudio grande demais. Máx {_VOZ_MAX_BYTES // 1_000_000} MB.",
        )
    filename = file.filename or "voz.ogg"
    url = await asyncio.to_thread(storage.save, content, f"os/{os_id}/voz", filename)
    await repo.set_voz_url(session, os_id, url)
    background_tasks.add_task(_processar_voz, os_id, url, request.app.state.engine)
    return {"status": "processando", "voz_url": url}


async def _processar_voz(os_id: UUID, file_path: str, engine) -> None:
    from mecaniko.os import ai

    repo = OSRepository()
    try:
        transcript = await ai.transcrever_voz(file_path)
        # gerar_descricao internally calls langchain's `.invoke()` which is
        # synchronous + blocks the event loop. Wrap in to_thread so other
        # background tasks (and the scheduler) keep moving while Anthropic
        # cooks the response.
        import asyncio
        tipo, descricao = await asyncio.to_thread(
            _run_gerar_descricao_sync, transcript
        )
        factory = get_session_factory(engine)
        session = factory()
        try:
            await repo.set_ai_fields(
                session,
                os_id,
                transcript=transcript,
                tipo_servico=tipo.value,
                descricao=descricao,
            )
        finally:
            await session.close()
    except Exception as exc:
        logger.error("processar_voz failed os_id=%s: %s", os_id, exc)


def _run_gerar_descricao_sync(transcript: str):
    """Sync wrapper so we can hand the langchain .invoke() to a threadpool.

    asyncio.to_thread expects a sync callable. gerar_descricao is `async def`
    only because the surrounding service is async — internally it does a
    blocking llm.invoke(). We just call asyncio.run() on it from the worker
    thread so the existing async signature is preserved.
    """
    import asyncio as _a

    from mecaniko.os import ai
    return _a.run(ai.gerar_descricao(transcript))


# ---------------------------------------------------------------------------
# POST /api/os/{os_id}/enviar-aprovacao — send WhatsApp approval link
# ---------------------------------------------------------------------------


@router.post("/os/{os_id}/enviar-aprovacao")
async def enviar_aprovacao(
    os_id: UUID,
    request: Request,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_id(session, os_id, oficina.id)
    if os_row is None:
        raise HTTPException(status_code=404, detail="OS não encontrada")

    cliente_telefone = await _get_cliente_telefone(session, os_row.veiculo_id)

    svc = _service()
    try:
        await svc.enviar_aprovacao(
            session,
            os_id=os_id,
            cliente_telefone=cliente_telefone,
            oficina_nome=getattr(oficina, "nome", "Oficina"),
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    updated = await repo.find_by_id(session, os_id, oficina.id)
    if updated is None:
        raise HTTPException(status_code=404, detail="OS não encontrada")
    frontend_url = getattr(
        request.app.state, "canonical_frontend_url", get_settings().canonical_frontend_url
    )
    link = f"{frontend_url}/aprovacao/{updated.token_aprovacao}"
    return {
        "token": str(updated.token_aprovacao),
        "link": link,
        "whatsapp_enviado": True,
        "expira_em": updated.token_expira_em,
    }


# ---------------------------------------------------------------------------
# GET /api/aprovacao/{token} — public client-facing view (no auth)
# ---------------------------------------------------------------------------


@router.get("/aprovacao/{token}")
async def get_aprovacao(
    token: UUID,
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_token(session, token)
    if os_row is None:
        raise HTTPException(status_code=404, detail="Link de aprovação inválido ou expirado")
    # Load oficina branding so the public approval page shows the workshop's
    # logo + name (#41 — until now the page was unbranded).
    oficina_row = await _load_oficina_row(session, os_row.oficina_id)
    return {
        "os_id": str(os_row.id),
        "numero": os_row.numero,
        "status": os_row.status,
        "descricao": os_row.descricao_estruturada,
        "tipo_servico": os_row.tipo_servico,
        "total": str(os_row.total),
        "expira_em": os_row.token_expira_em,
        "oficina_nome": oficina_row.nome if oficina_row else None,
        "oficina_logo_url": getattr(oficina_row, "logo_url", None),
        "itens": [
            {
                "id": str(item.id),
                "descricao": item.descricao,
                "tipo": item.tipo,
                "quantidade": str(item.quantidade),
                "valor_unitario": str(item.valor_unitario),
                "valor_total": str(item.valor_total),
            }
            for item in os_row.itens
        ],
    }


# ---------------------------------------------------------------------------
# POST /api/aprovacao/{token} — client submits approval
# ---------------------------------------------------------------------------


@router.post("/aprovacao/{token}")
async def submit_aprovacao(
    token: UUID,
    body: AprovarOSRequest,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_token(session, token)
    if os_row is None:
        raise HTTPException(status_code=404, detail="Link de aprovação inválido ou expirado")

    client_ip = request.client.host if request.client else "unknown"
    svc = _service()
    try:
        await svc.registrar_aprovacao(
            session,
            os_id=os_row.id,
            assinatura=body.assinatura_digital,
            ip=client_ip,
            itens_aprovados=body.itens_aprovados,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    await notify_safe(
        session,
        os_row.oficina_id,
        tipo="os_aprovada",
        titulo=f"OS {os_row.numero} aprovada pelo cliente",
        corpo="Orcamento aprovado pelo link de aprovacao.",
        href=f"/os/{os_row.id}",
    )
    await session.commit()

    return {
        "status": "aprovada",
        "total_aprovado": str(os_row.total),
        "aprovado_em": os_row.aprovado_em,
    }


# ---------------------------------------------------------------------------
# POST /api/os/{os_id}/iniciar — transition to em_andamento
# ---------------------------------------------------------------------------


@router.post("/os/{os_id}/iniciar")
async def iniciar_os(
    os_id: UUID,
    request: Request,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_id(session, os_id, oficina.id)
    if os_row is None:
        raise HTTPException(status_code=404, detail="OS não encontrada")

    svc = _service()
    try:
        await svc.iniciar(
            session,
            os_id=os_id,
            oficina_nome=getattr(oficina, "nome", "Oficina"),
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    await log_from_oficina(
        session,
        oficina,
        action="os.started",
        target_type="os",
        target_id=str(os_id),
        meta={"numero": os_row.numero},
    )
    await session.commit()
    return {"status": "em_andamento", "os_id": str(os_id)}


# ---------------------------------------------------------------------------
# POST /api/os/{os_id}/concluir — transition to concluida
# ---------------------------------------------------------------------------


@router.post("/os/{os_id}/concluir")
async def concluir_os(
    os_id: UUID,
    request: Request,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_id(session, os_id, oficina.id)
    if os_row is None:
        raise HTTPException(status_code=404, detail="OS não encontrada")

    cliente_telefone = await _get_cliente_telefone(session, os_row.veiculo_id)

    settings = get_settings()
    pix_key = getattr(oficina, "pix_key", None) or settings.pix_key or "mecaniko@pix"
    pix_copia_cola = build_pix_payload(
        pix_key=pix_key,
        valor=os_row.total,
        nome_beneficiario=oficina.nome,
        cidade="Brasil",
        referencia=os_row.numero,
    )

    svc = _service()
    try:
        await svc.concluir(
            session,
            os_id=os_id,
            oficina_nome=getattr(oficina, "nome", "Oficina"),
            cliente_telefone=cliente_telefone,
            pix_copia_cola=pix_copia_cola,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    await log_from_oficina(
        session,
        oficina,
        action="os.completed",
        target_type="os",
        target_id=str(os_id),
        meta={"numero": os_row.numero, "total": str(os_row.total)},
    )
    await session.commit()
    return {"status": "concluida", "os_id": str(os_id), "lembretes_agendados": 3}


# ---------------------------------------------------------------------------
# POST /api/os/{os_id}/pagar — transition to pago
# ---------------------------------------------------------------------------


@router.post("/os/{os_id}/pagar")
async def pagar_os(
    os_id: UUID,
    request: Request,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_id(session, os_id, oficina.id)
    if os_row is None:
        raise HTTPException(status_code=404, detail="OS não encontrada")

    cliente_telefone = await _get_cliente_telefone(session, os_row.veiculo_id)

    svc = _service()
    try:
        nfse_numero = await svc.pagar(
            session,
            os_id=os_id,
            cliente_telefone=cliente_telefone,
            oficina_cnpj=getattr(oficina, "cnpj", None),
            oficina_nome=getattr(oficina, "nome", ""),
            oficina_inscricao_municipal=getattr(oficina, "inscricao_municipal", None),
            oficina_municipio_codigo_ibge=getattr(oficina, "municipio_codigo_ibge", None),
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    await log_from_oficina(
        session,
        oficina,
        action="os.paid",
        target_type="os",
        target_id=str(os_id),
        meta={
            "numero": os_row.numero,
            "total": str(os_row.total),
            "nfse_numero": nfse_numero,
        },
    )
    await session.commit()
    return {"status": "pago", "os_id": str(os_id), "nfse_numero": nfse_numero}


# ---------------------------------------------------------------------------
# GET /api/os/{os_id}/orcamento.pdf — orçamento PDF (auth)
# GET /api/os/{os_id}/recibo.pdf    — recibo PDF (auth, only if pago)
# ---------------------------------------------------------------------------


async def _load_os_with_context(
    session: AsyncSession,
    os_id: UUID,
    oficina_id: UUID,
):
    repo = OSRepository()
    os_row = await repo.find_by_id(session, os_id)
    if os_row is None or str(os_row.oficina_id) != str(oficina_id):
        raise HTTPException(status_code=404, detail="OS não encontrada")
    veiculo = await session.get(VeiculoTable, os_row.veiculo_id)
    cliente = None
    if veiculo is not None:
        cliente = await session.get(ClienteTable, veiculo.cliente_id)
    return os_row, veiculo, cliente


async def _load_oficina_row(session: AsyncSession, oficina_id: UUID):
    from mecaniko.oficinas.db import OficinasTable
    return await session.get(OficinasTable, oficina_id)


def _pdf_response(content: bytes, filename: str) -> Response:
    return Response(
        content=content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{filename}"'},
    )


@router.get("/os/{os_id}/orcamento.pdf")
async def orcamento_pdf(
    os_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    os_row, veiculo, cliente = await _load_os_with_context(session, os_id, oficina.id)
    oficina_row = await _load_oficina_row(session, oficina.id)
    pdf = build_orcamento_pdf(
        os_row=os_row, oficina=oficina_row, cliente=cliente, veiculo=veiculo,
    )
    return _pdf_response(pdf, f"orcamento-{os_row.numero}.pdf")


@router.get("/os/{os_id}/recibo.pdf")
async def recibo_pdf(
    os_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    os_row, veiculo, cliente = await _load_os_with_context(session, os_id, oficina.id)
    if os_row.status != "pago":
        raise HTTPException(status_code=409, detail="Recibo só disponível após pagamento")
    oficina_row = await _load_oficina_row(session, oficina.id)
    pdf = build_recibo_pdf(
        os_row=os_row, oficina=oficina_row, cliente=cliente, veiculo=veiculo,
    )
    return _pdf_response(pdf, f"recibo-{os_row.numero}.pdf")


@router.get("/aprovacao/{token}/orcamento.pdf")
async def orcamento_pdf_publico(
    token: UUID,
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_token(session, token)
    if os_row is None:
        raise HTTPException(status_code=404, detail="Link de aprovação inválido ou expirado")
    veiculo = await session.get(VeiculoTable, os_row.veiculo_id)
    cliente = None
    if veiculo is not None:
        cliente = await session.get(ClienteTable, veiculo.cliente_id)
    oficina_row = await _load_oficina_row(session, os_row.oficina_id)
    pdf = build_orcamento_pdf(
        os_row=os_row, oficina=oficina_row, cliente=cliente, veiculo=veiculo,
    )
    return _pdf_response(pdf, f"orcamento-{os_row.numero}.pdf")


# ---------------------------------------------------------------------------
# POST /api/os/{os_id}/cancelar — soft-delete OS (status=cancelada)
# ---------------------------------------------------------------------------


@router.post("/os/{os_id}/cancelar")
async def cancelar_os(
    os_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_id(session, os_id)
    if os_row is None or str(os_row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="OS não encontrada")

    svc = _service()
    try:
        await svc.cancelar(session, os_id=os_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    await log_from_oficina(
        session,
        oficina,
        action="os.cancelled",
        target_type="os",
        target_id=str(os_id),
        meta={"numero": os_row.numero},
    )
    await session.commit()
    return {"status": "cancelada", "os_id": str(os_id)}


# ---------------------------------------------------------------------------
# PATCH /api/os/{os_id}/desconto — update OS discount and recalculate total
# ---------------------------------------------------------------------------


@router.patch("/os/{os_id}/desconto")
async def atualizar_desconto(
    os_id: UUID,
    body: AtualizarDescontoRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    row = await repo.find_by_id(session, os_id)
    if row is None or str(row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="OS não encontrada")
    if row.status not in {s.value for s in EDITABLE_STATUSES}:
        raise HTTPException(status_code=409, detail="OS não pode ser editada neste status")
    updated = await repo.set_desconto(session, os_id, body.desconto)
    if updated is None:
        raise HTTPException(status_code=404, detail="OS não encontrada")
    return {
        "desconto": str(updated.desconto),
        "total": str(updated.total),
    }


# ---------------------------------------------------------------------------
# GET /api/os/{os_id}/pix — generate Pix payment QR code
# ---------------------------------------------------------------------------


@router.get("/os/{os_id}/pix")
async def get_pix(
    os_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    row = await repo.find_by_id(session, os_id)
    if row is None or row.oficina_id != oficina.id:
        raise HTTPException(status_code=404, detail="OS não encontrada")
    if row.status != "concluida":
        raise HTTPException(status_code=422, detail="OS deve estar em concluida para gerar Pix")
    settings = get_settings()
    pix_key = getattr(oficina, "pix_key", None) or settings.pix_key or "mecaniko@pix"
    payload = build_pix_payload(
        pix_key=pix_key,
        valor=row.total,
        nome_beneficiario=oficina.nome,
        cidade="Brasil",
        referencia=row.numero,
    )
    qr_b64 = build_pix_qr(payload)
    return PixResponse(
        pix_copia_cola=payload,
        qr_image_base64=qr_b64,
        valor=row.total,
        os_numero=row.numero,
    )


# ---------------------------------------------------------------------------
# Module 3 — Items (pecas / mao_obra)
# ---------------------------------------------------------------------------

EDITABLE_STATUSES = {OSStatus.RASCUNHO, OSStatus.APROVADA, OSStatus.EM_ANDAMENTO}


async def _get_editable_os(
    os_id: UUID,
    oficina_id: UUID,
    session: AsyncSession,
):
    repo = OSRepository()
    row = await repo.find_by_id(session, os_id)
    if row is None or row.oficina_id != oficina_id:
        raise HTTPException(status_code=404, detail="OS não encontrada")
    if row.status not in {s.value for s in EDITABLE_STATUSES}:
        raise HTTPException(status_code=409, detail="OS não pode ser editada neste status")
    return row


@router.post("/os/{os_id}/itens", status_code=201)
async def adicionar_item(
    os_id: UUID,
    body: AdicionarItemRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    await _get_editable_os(os_id, oficina.id, session)
    valor_total = body.quantidade * body.valor_unitario
    repo = OSRepository()
    item = await repo.add_item(session, os_id, {
        "descricao": body.descricao,
        "tipo": body.tipo,
        "quantidade": body.quantidade,
        "valor_unitario": body.valor_unitario,
        "valor_total": valor_total,
        "garantia_meses": body.garantia_meses,
    })
    await repo.recalculate_totals(session, os_id)
    return {
        "id": str(item.id),
        "descricao": item.descricao,
        "tipo": item.tipo,
        "quantidade": str(item.quantidade),
        "valor_unitario": str(item.valor_unitario),
        "valor_total": str(item.valor_total),
        "aprovado": item.aprovado,
        "garantia_meses": item.garantia_meses,
    }


@router.put("/os/{os_id}/itens/{item_id}")
async def atualizar_item(
    os_id: UUID,
    item_id: UUID,
    body: AdicionarItemRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    await _get_editable_os(os_id, oficina.id, session)
    valor_total = body.quantidade * body.valor_unitario
    repo = OSRepository()
    item = await repo.update_item(
        session,
        item_id,
        os_id,
        descricao=body.descricao,
        tipo=body.tipo,
        quantidade=body.quantidade,
        valor_unitario=body.valor_unitario,
        valor_total=valor_total,
        garantia_meses=body.garantia_meses,
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    await repo.recalculate_totals(session, os_id)
    return {
        "id": str(item.id),
        "descricao": item.descricao,
        "tipo": item.tipo,
        "quantidade": str(item.quantidade),
        "valor_unitario": str(item.valor_unitario),
        "valor_total": str(item.valor_total),
        "aprovado": item.aprovado,
        "garantia_meses": item.garantia_meses,
    }


@router.delete("/os/{os_id}/itens/{item_id}", status_code=204)
async def remover_item(
    os_id: UUID,
    item_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    await _get_editable_os(os_id, oficina.id, session)
    repo = OSRepository()
    deleted = await repo.delete_item(session, item_id, os_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Item não encontrado")
    await repo.recalculate_totals(session, os_id)


# ---------------------------------------------------------------------------
# Module 5 — Lembretes
# ---------------------------------------------------------------------------


@router.get("/os/{os_id}/lembretes")
async def listar_lembretes(
    os_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_id(session, os_id)
    if os_row is None or os_row.oficina_id != oficina.id:
        raise HTTPException(status_code=404, detail="OS não encontrada")
    lembrete_repo = LembreteRepository()
    rows = await lembrete_repo.list_by_os(session, os_id)
    return [
        {
            "id": str(r.id),
            "os_id": str(r.os_id),
            "dias": r.dias,
            "enviar_em": r.enviar_em,
            "enviado": r.enviado,
            "enviado_em": r.enviado_em,
            "cancelado": r.cancelado,
            "veiculo_descricao": r.veiculo_descricao,
        }
        for r in rows
    ]


@router.delete("/lembretes/{lembrete_id}")
async def cancelar_lembrete(
    lembrete_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    lembrete_repo = LembreteRepository()
    result = await lembrete_repo.find_by_id_with_os(session, lembrete_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Lembrete não encontrado")
    lembrete = result if not isinstance(result, tuple) else result[0]
    os_row = lembrete.os if not isinstance(result, tuple) else result[1]
    if os_row.oficina_id != oficina.id:
        raise HTTPException(status_code=404, detail="Lembrete não encontrado")
    if lembrete.enviado:
        raise HTTPException(status_code=409, detail="Lembrete já enviado")
    if not lembrete.cancelado:
        await lembrete_repo.cancel(session, lembrete_id)
    return {"id": str(lembrete_id), "cancelado": True}


# ---------------------------------------------------------------------------
# Module 3 — Parts Quotation (FR-01, FR-04)
# ---------------------------------------------------------------------------


@router.get("/os/{os_id}/cotacao")
@limiter.limit("20/minute")
async def get_cotacao(
    os_id: UUID,
    q: str,
    request: Request,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_id(session, os_id)
    if os_row is None or str(os_row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="OS não encontrada")

    veiculo = await session.get(VeiculoTable, os_row.veiculo_id)

    svc = CotacaoService()
    results = await svc.buscar(
        q,
        veiculo_marca=veiculo.marca if veiculo else None,
        veiculo_modelo=veiculo.modelo if veiculo else None,
        veiculo_ano=veiculo.ano if veiculo else None,
    )
    return CotacaoResponse(
        query=q,
        os_id=str(os_id),
        results=[
            CotacaoResult(
                supplier_name=r.supplier_name,
                part_description=r.part_description,
                part_number=r.part_number,
                price=r.price,
                availability=r.availability,
            )
            for r in results
        ],
    )


@router.post("/os/{os_id}/cotacao/pedir")
async def pedir_cotacao(
    os_id: UUID,
    body: PedirRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    repo = OSRepository()
    os_row = await repo.find_by_id(session, os_id)
    if os_row is None or str(os_row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="OS não encontrada")
    svc = CotacaoService()
    result = await svc.pedir(
        session,
        os_row,
        body,
        oficina_id=oficina.id,
        oficina_nome=getattr(oficina, "nome", "") or "Oficina",
    )
    return PedirResponse(
        pedido_id=result["pedido_id"],
        status=result["status"],
        fornecedor_whatsapp=result.get("fornecedor_whatsapp"),
        wa_link=result.get("wa_link"),
    )


@router.get("/os/{os_id}/pedidos")
async def listar_pedidos_os(
    os_id: UUID,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    from sqlalchemy import select

    from mecaniko.fornecedores.db import PedidoPecaTable

    os_repo = OSRepository()
    os_row = await os_repo.find_by_id(session, os_id)
    if os_row is None or str(os_row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="OS não encontrada")

    stmt = (
        select(PedidoPecaTable)
        .where(PedidoPecaTable.os_id == os_id)
        .order_by(PedidoPecaTable.criado_em.desc())
    )
    result = await session.execute(stmt)
    rows = list(result.scalars().all())
    return [
        {
            "id": str(r.id),
            "fornecedor_nome": r.fornecedor_nome,
            "fornecedor_whatsapp": r.fornecedor_whatsapp,
            "peca_descricao": r.peca_descricao,
            "part_number": r.part_number,
            "valor": str(r.valor),
            "quantidade": r.quantidade,
            "status": r.status,
            "whatsapp_enviado_em": (
                r.whatsapp_enviado_em.isoformat() if r.whatsapp_enviado_em else None
            ),
            "criado_em": r.criado_em.isoformat(),
        }
        for r in rows
    ]


# ---------------------------------------------------------------------------
# Module 7 — Assign mechanic to OS
# ---------------------------------------------------------------------------


@router.patch("/os/{os_id}/mecanico")
async def atribuir_mecanico(
    os_id: UUID,
    req: AtribuirMecanicoRequest,
    oficina: Oficina = Depends(get_current_oficina),
    session: AsyncSession = Depends(get_session),
):
    os_repo = OSRepository()
    os_row = await os_repo.find_by_id(session, os_id)
    if os_row is None or str(os_row.oficina_id) != str(oficina.id):
        raise HTTPException(status_code=404, detail="OS não encontrada")

    if req.mecanico_id is not None:
        mec_repo = MecanicoRepository()
        mec_row = await mec_repo.find_by_id(session, req.mecanico_id)
        # Scope to this oficina — find_by_id is tenant-agnostic, so without
        # this check a user could reference (and confirm the existence of) a
        # mechanic belonging to another oficina.
        if mec_row is None or str(mec_row.oficina_id) != str(oficina.id):
            raise HTTPException(status_code=422, detail="Mecânico não encontrado nesta oficina")

    os_row.mecanico_id = req.mecanico_id
    await session.commit()
    return {"mecanico_id": str(req.mecanico_id) if req.mecanico_id is not None else None}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


async def _get_cliente_telefone(session: AsyncSession, veiculo_id: UUID) -> str:
    from mecaniko.clientes.db import ClienteTable, VeiculoTable

    veiculo = await session.get(VeiculoTable, veiculo_id)
    if veiculo is None:
        return ""
    cliente = await session.get(ClienteTable, veiculo.cliente_id)
    return cliente.telefone if cliente else ""
