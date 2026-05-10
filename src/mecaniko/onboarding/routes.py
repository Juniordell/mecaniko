"""GET /api/onboarding/status + POST /api/onboarding/dismiss.

Surfaces the checklist that appears at the top of /os for new admins.
6 steps tracked, each detected via a single-table count or boolean check —
no historical state, no migration on existing oficinas. The day a user
first hits this endpoint, all 6 are evaluated against current DB state;
items that happen to already be true (e.g. an oficina that already created
mechanics before the feature shipped) start out checked.

Admin-only: mecânico/recepção/gerente don't manage onboarding decisions.
The endpoint returns 200 with `visible: false` for non-admin so the frontend
can short-circuit without 403 noise in console.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.audit.service import log_audit
from mecaniko.auth import CurrentUser, get_current_user
from mecaniko.database import get_session
from mecaniko.fornecedores.db import FornecedoresTable
from mecaniko.mecanicos.db import MecanicoTable
from mecaniko.oficinas.db import OficinasTable
from mecaniko.os.db import OSTable

router = APIRouter(prefix="/api/onboarding", tags=["onboarding"])


class OnboardingItem(BaseModel):
    key: str
    label: str
    description: str
    cta_label: str
    cta_href: str
    done: bool


class OnboardingStatus(BaseModel):
    visible: bool
    progress: int  # 0-100
    items: list[OnboardingItem]
    dismissed: bool


def _items(
    *,
    has_mecanico: bool,
    has_pix: bool,
    has_logo: bool,
    has_fornecedor: bool,
    has_os: bool,
    has_aprovacao_enviada: bool,
) -> list[OnboardingItem]:
    return [
        OnboardingItem(
            key="mecanico",
            label="Cadastre seu primeiro mecânico",
            description="Sem isso, OS não tem responsável atribuído.",
            cta_label="Adicionar mecânico",
            cta_href="/configuracoes?tab=equipe",
            done=has_mecanico,
        ),
        OnboardingItem(
            key="pix",
            label="Conecte sua chave Pix",
            description="Pra gerar cobrança automática quando a OS for paga.",
            cta_label="Conectar Pix",
            cta_href="/configuracoes?tab=fiscal",
            done=has_pix,
        ),
        OnboardingItem(
            key="logo",
            label="Suba o logo da oficina",
            description="Aparece no orçamento PDF e na página de aprovação que o cliente vê.",
            cta_label="Subir logo",
            cta_href="/configuracoes?tab=oficina",
            done=has_logo,
        ),
        OnboardingItem(
            key="fornecedor",
            label="Cadastre seu primeiro fornecedor",
            description="Pra cotar peças e mandar pedidos via WhatsApp.",
            cta_label="Adicionar fornecedor",
            cta_href="/configuracoes?tab=fornecedores",
            done=has_fornecedor,
        ),
        OnboardingItem(
            key="primeira_os",
            label="Crie sua primeira OS",
            description="Foto + voz → orçamento estruturado em minutos.",
            cta_label="Nova OS",
            cta_href="/os/novo",
            done=has_os,
        ),
        OnboardingItem(
            key="aprovacao_whatsapp",
            label="Envie um orçamento por WhatsApp",
            description="Cliente aprova item por item pelo celular dele.",
            cta_label="Ver Workflow",
            cta_href="/os",
            done=has_aprovacao_enviada,
        ),
    ]


@router.get("/status", response_model=OnboardingStatus)
async def get_status(
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    if not user.is_admin:
        return OnboardingStatus(visible=False, progress=100, items=[], dismissed=True)

    of_id = user.oficina_id

    # Single round-trip: 4 counts + 1 fetch on oficina row.
    of_row = await session.get(OficinasTable, of_id)
    if of_row is None:
        return OnboardingStatus(visible=False, progress=100, items=[], dismissed=True)

    has_mecanico = (
        await session.execute(
            select(func.count())
            .select_from(MecanicoTable)
            .where(MecanicoTable.oficina_id == of_id)
        )
    ).scalar_one() > 0
    has_fornecedor = (
        await session.execute(
            select(func.count())
            .select_from(FornecedoresTable)
            .where(FornecedoresTable.oficina_id == of_id)
        )
    ).scalar_one() > 0
    has_os = (
        await session.execute(
            select(func.count())
            .select_from(OSTable)
            .where(OSTable.oficina_id == of_id)
        )
    ).scalar_one() > 0
    # "Sent for approval" = at least one OS that left rascunho. The audit
    # log would also work but this is cheaper.
    has_aprovacao_enviada = (
        await session.execute(
            select(func.count())
            .select_from(OSTable)
            .where(
                OSTable.oficina_id == of_id,
                OSTable.status.notin_(["rascunho", "cancelada"]),
            )
        )
    ).scalar_one() > 0

    items = _items(
        has_mecanico=has_mecanico,
        has_pix=bool(of_row.pix_key),
        has_logo=bool(of_row.logo_url),
        has_fornecedor=has_fornecedor,
        has_os=has_os,
        has_aprovacao_enviada=has_aprovacao_enviada,
    )
    done = sum(1 for i in items if i.done)
    progress = int(round(done / len(items) * 100))

    dismissed = of_row.onboarding_completed_at is not None
    # Auto-hide once everything's done AND user dismissed. Or hide on
    # explicit dismiss. Otherwise visible while progress < 100%.
    visible = not dismissed

    return OnboardingStatus(
        visible=visible,
        progress=progress,
        items=items,
        dismissed=dismissed,
    )


@router.post("/dismiss", status_code=204)
async def dismiss(
    user: CurrentUser = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
):
    """Mark onboarding as completed/dismissed by the admin. Irreversible
    via UI; if user wants the checklist back, support clears the column
    in the DB."""
    if not user.is_admin:
        return

    of_row = await session.get(OficinasTable, user.oficina_id)
    if of_row is None:
        return
    if of_row.onboarding_completed_at is not None:
        return  # idempotent

    of_row.onboarding_completed_at = datetime.now(timezone.utc)
    await log_audit(
        session,
        oficina_id=user.oficina_id,
        user_id=user.user_id,
        user_email=user.email,
        user_role=user.role,
        action="onboarding.dismissed",
        target_type="oficina",
        target_id=str(user.oficina_id),
    )
    await session.commit()
