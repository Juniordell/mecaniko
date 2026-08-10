import asyncio
from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

from sqlalchemy.ext.asyncio import AsyncSession

from mecaniko.chat.repository import ChatRepository
from mecaniko.chat.service import with_branding
from mecaniko.clientes.db import VeiculoTable
from mecaniko.os.repository import LembreteRepository
from mecaniko.os.templates import (
    TEMPLATE_APROVACAO_LINK,
    TEMPLATE_APROVADO,
    TEMPLATE_CHEGADA,
    TEMPLATE_EM_ANDAMENTO,
    TEMPLATE_PAGO,
    TEMPLATE_PIX,
    TEMPLATE_PRONTO,
    build_vars,
)
from mecaniko.whatsapp import _render_body


class OSService:
    def __init__(
        self,
        os_repo,
        cliente_repo,
        veiculo_repo,
        whatsapp=None,
        lembrete_repo=None,
        base_url: str = "",
        nfse_client=None,
        status_callback_url: str | None = None,
    ):
        self.os_repo = os_repo
        self.cliente_repo = cliente_repo
        self.veiculo_repo = veiculo_repo
        self.whatsapp = whatsapp
        self.lembrete_repo = lembrete_repo
        self.base_url = base_url
        self.nfse_client = nfse_client
        # URL Twilio chamará pra status updates do orçamento. Settada na
        # construção do service via main.py com o BASE_URL público.
        self.status_callback_url = status_callback_url

    async def criar_os(
        self,
        session: AsyncSession,
        *,
        oficina_id,
        oficina_nome: str = "Oficina",
        mecanico_id,
        telefone_cliente: str,
        placa: str,
        marca: str,
        modelo: str,
        ano: int,
        cor: str | None = None,
        quilometragem: int | None = None,
        nome_cliente: str | None = None,
        descricao: str | None = None,
    ):
        cliente = await self.cliente_repo.find_by_telefone_and_oficina(
            session, telefone_cliente, oficina_id
        )
        if cliente is None:
            cliente = await self.cliente_repo.create(
                session,
                nome=nome_cliente if nome_cliente is not None else telefone_cliente,
                telefone=telefone_cliente,
                oficina_id=oficina_id,
            )

        veiculo = await self.veiculo_repo.find_by_placa_and_oficina(session, placa, oficina_id)
        if veiculo is None:
            veiculo = await self.veiculo_repo.create(
                session,
                placa=placa,
                marca=marca,
                modelo=modelo,
                ano=ano,
                cor=cor,
                cliente_id=cliente.id,
                oficina_id=oficina_id,
            )
        elif cor and not veiculo.cor:
            veiculo.cor = cor
            await session.commit()

        row = await self.os_repo.create(
            session,
            oficina_id=oficina_id,
            mecanico_id=mecanico_id,
            veiculo_id=veiculo.id,
            quilometragem=quilometragem,
        )

        if descricao:
            await self.os_repo.set_ai_fields(
                session,
                row.id,
                transcript=descricao,
                tipo_servico="outros",
                descricao=descricao,
            )

        if self.whatsapp is not None:
            await self.whatsapp.send_template_async(
                to=telefone_cliente,
                template=TEMPLATE_CHEGADA,
                variables=build_vars(
                    TEMPLATE_CHEGADA,
                    row,
                    oficina_nome=oficina_nome,
                ),
            )

        return row

    async def enviar_aprovacao(
        self,
        session: AsyncSession,
        *,
        os_id,
        cliente_telefone: str,
        oficina_nome: str = "Oficina",
    ) -> None:
        os_row = await self.os_repo.find_by_id(session, os_id)
        if not os_row.itens:
            raise ValueError("OS sem itens para aprovação")
        if os_row.status != "rascunho":
            raise ValueError("OS deve estar em status rascunho para envio")

        token = uuid4()
        expira_em = datetime.now(timezone.utc) + timedelta(days=7)
        await self.os_repo.set_aprovacao_token(
            session, os_id, token=token, expira_em=expira_em
        )

        if self.whatsapp is not None:
            # Patch the token onto the row so build_vars can use it
            os_row.token_aprovacao = token
            variables = build_vars(
                TEMPLATE_APROVACAO_LINK,
                os_row,
                oficina_nome=oficina_nome,
                base_url=self.base_url,
            )
            # Render the template body, brand it with the workshop name so
            # the customer (talking to Mecaniko's shared number) knows who
            # the message is from. Pass the branded body directly to Twilio
            # via the `template` arg — _render_body returns it as-is when
            # the string isn't a key in _MESSAGES.
            rendered = _render_body(TEMPLATE_APROVACAO_LINK, variables)
            branded = with_branding(oficina_nome, rendered)
            sid = await self.whatsapp.send_template_async(
                to=cliente_telefone,
                template=branded,
                variables=None,
                status_callback=self.status_callback_url,
            )
            if sid:
                await self.os_repo.set_whatsapp_send(
                    session, os_id, message_sid=sid
                )
                # Mirror in chat_messages — starts the conversation thread
                # that will accumulate the customer's replies via the
                # /api/webhooks/twilio/incoming webhook.
                veiculo = await session.get(VeiculoTable, os_row.veiculo_id)
                if veiculo is not None:
                    chat_repo = ChatRepository()
                    await chat_repo.create_outbound(
                        session,
                        oficina_id=os_row.oficina_id,
                        cliente_id=veiculo.cliente_id,
                        body=branded,
                        message_sid=sid,
                        template_name=TEMPLATE_APROVACAO_LINK,
                        os_id=os_id,
                    )

    async def registrar_aprovacao(
        self,
        session: AsyncSession,
        *,
        os_id,
        assinatura: str,
        ip: str,
        itens_aprovados: list[UUID] | None = None,
        cliente_telefone: str = "",
    ) -> None:
        os_row = await self.os_repo.find_by_id(session, os_id)
        if os_row.token_expira_em < datetime.now(timezone.utc):
            raise ValueError("Link de aprovação expirado")
        if os_row.status != "aguardando_aprovacao":
            raise ValueError("OS não está em aguardando_aprovacao")
        if not assinatura.strip():
            raise ValueError("assinatura inválida")

        await self.os_repo.registrar_aprovacao(
            session,
            os_id,
            assinatura=assinatura,
            ip=ip,
            itens_aprovados=itens_aprovados or [],
        )

        if self.whatsapp is not None:
            variables = build_vars(
                TEMPLATE_APROVADO,
                os_row,
                oficina_nome="",
            )
            await self.whatsapp.send_template_async(
                to=cliente_telefone,
                template=TEMPLATE_APROVADO,
                variables=variables,
            )

    async def iniciar(
        self,
        session: AsyncSession,
        *,
        os_id,
        oficina_nome: str = "Oficina",
        mecanico_nome: str = "Mecânico",
        cliente_telefone: str = "",
    ) -> None:
        os_row = await self.os_repo.find_by_id(session, os_id)
        if os_row.status != "aprovada":
            raise ValueError("OS deve estar em aprovada para iniciar")

        await self.os_repo.set_status(session, os_id, "em_andamento")

        if self.whatsapp is not None:
            variables = build_vars(
                TEMPLATE_EM_ANDAMENTO,
                os_row,
                oficina_nome=oficina_nome,
                mecanico_nome=mecanico_nome,
            )
            await self.whatsapp.send_template_async(
                to=cliente_telefone,
                template=TEMPLATE_EM_ANDAMENTO,
                variables=variables,
            )

    async def concluir(
        self,
        session: AsyncSession,
        *,
        os_id,
        oficina_nome: str = "Oficina",
        cliente_telefone: str = "",
        pix_copia_cola: str | None = None,
    ) -> None:
        os_row = await self.os_repo.find_by_id(session, os_id)
        if os_row.status != "em_andamento":
            raise ValueError("OS deve estar em em_andamento para concluir")

        await self.os_repo.set_status(session, os_id, "concluida")

        if self.whatsapp is not None:
            variables = build_vars(
                TEMPLATE_PRONTO,
                os_row,
                oficina_nome=oficina_nome,
            )
            await self.whatsapp.send_template_async(
                to=cliente_telefone,
                template=TEMPLATE_PRONTO,
                variables=variables,
            )
            if pix_copia_cola is not None:
                variables = build_vars(
                    TEMPLATE_PIX,
                    os_row,
                    oficina_nome=oficina_nome,
                    pix_copia_cola=pix_copia_cola,
                )
                await self.whatsapp.send_template_async(
                    to=cliente_telefone,
                    template=TEMPLATE_PIX,
                    variables=variables,
                )

        lembrete_repo = LembreteRepository()
        veiculo_desc = getattr(os_row, "veiculo_descricao", None) or ""
        await lembrete_repo.create_batch(
            session,
            os_id=os_id,
            cliente_telefone=cliente_telefone,
            veiculo_descricao=str(veiculo_desc),
            concluida_em=datetime.now(timezone.utc),
        )

    async def pagar(
        self,
        session: AsyncSession,
        *,
        os_id,
        cliente_telefone: str = "",
        oficina_cnpj: str | None = None,
        oficina_nome: str = "",
        oficina_inscricao_municipal: str | None = None,
        oficina_municipio_codigo_ibge: str | None = None,
    ) -> str | None:
        os_row = await self.os_repo.find_by_id(session, os_id)
        if os_row.status != "concluida":
            raise ValueError("OS deve estar em concluida para pagar")

        await self.os_repo.set_status(session, os_id, "pago")

        if self.whatsapp is not None:
            variables = build_vars(
                TEMPLATE_PAGO,
                os_row,
                oficina_nome="",
            )
            await self.whatsapp.send_template_async(
                to=cliente_telefone,
                template=TEMPLATE_PAGO,
                variables=variables,
            )

        nfse_numero = None
        if self.nfse_client is not None:
            try:
                emitir_kwargs = dict(
                    os_numero=os_row.numero,
                    cnpj_prestador=oficina_cnpj,
                    valor=os_row.total,
                    descricao=os_row.descricao_estruturada or os_row.numero,
                    tomador_nome=oficina_nome,
                )
                if oficina_inscricao_municipal:
                    emitir_kwargs["inscricao_municipal"] = oficina_inscricao_municipal
                if oficina_municipio_codigo_ibge:
                    emitir_kwargs["municipio_codigo_ibge"] = oficina_municipio_codigo_ibge
                # emitir() is synchronous (httpx.Client + up to ~10s of
                # time.sleep polling). Run it off the event loop so a single
                # /pagar call doesn't freeze every other request on this worker.
                try:
                    result = await asyncio.to_thread(
                        self.nfse_client.emitir, **emitir_kwargs
                    )
                except TypeError:
                    emitir_kwargs.pop("inscricao_municipal", None)
                    emitir_kwargs.pop("municipio_codigo_ibge", None)
                    result = await asyncio.to_thread(
                        self.nfse_client.emitir, **emitir_kwargs
                    )
                await self.os_repo.store_nfse(
                    session,
                    os_id,
                    numero=result.numero_protocolo,
                    pdf_url=result.pdf_url,
                    emitida_em=result.emitida_em,
                )
                nfse_numero = result.numero_protocolo
            except Exception:
                import logging as _logging
                _logging.getLogger(__name__).exception(
                    "NFS-e emission failed for OS %s", os_id
                )

        return nfse_numero

    async def cancelar(
        self,
        session: AsyncSession,
        *,
        os_id,
    ) -> None:
        os_row = await self.os_repo.find_by_id(session, os_id)
        if os_row is None:
            raise ValueError("OS não encontrada")
        if os_row.status == "pago":
            raise ValueError("OS paga não pode ser cancelada")
        if os_row.status == "cancelada":
            return
        await self.os_repo.set_status(session, os_id, "cancelada")


class CotacaoService:
    async def buscar(
        self,
        query: str,
        *,
        veiculo_marca: str | None = None,
        veiculo_modelo: str | None = None,
        veiculo_ano: int | None = None,
    ):
        from mecaniko.config import get_settings
        from mecaniko.cotacao_llm import make_cotacao_client

        settings = get_settings()
        client = make_cotacao_client(settings)
        return await client.buscar(
            query,
            veiculo_marca=veiculo_marca,
            veiculo_modelo=veiculo_modelo,
            veiculo_ano=veiculo_ano,
        )

    async def pedir(
        self,
        session: AsyncSession,
        os_row,
        req,
        *,
        oficina_id,
        oficina_nome: str = "",
    ) -> dict:
        """Hybrid order flow: persist pedido row, send WhatsApp if fornecedor
        has a number, otherwise return a wa.me link the user can click.
        """
        from datetime import datetime, timezone
        from decimal import Decimal
        from urllib.parse import quote
        from uuid import UUID, uuid4

        from mecaniko.config import get_settings
        from mecaniko.fornecedores.db import PedidoPecaTable
        from mecaniko.fornecedores.repository import FornecedoresRepository
        from mecaniko.whatsapp import make_whatsapp_client

        settings = get_settings()
        repo = FornecedoresRepository()

        fornecedor_row = None
        if req.fornecedor_id:
            try:
                fornecedor_row = await repo.find_by_id(session, UUID(req.fornecedor_id))
                if fornecedor_row and str(fornecedor_row.oficina_id) != str(oficina_id):
                    fornecedor_row = None
            except (ValueError, AttributeError):
                fornecedor_row = None

        if fornecedor_row is None and req.salvar_fornecedor and req.fornecedor_whatsapp:
            existing = await repo.find_by_nome(session, oficina_id, req.supplier_name)
            if existing:
                fornecedor_row = existing
                if not existing.whatsapp:
                    fornecedor_row = await repo.update(
                        session, existing.id, whatsapp=_normalize_phone(req.fornecedor_whatsapp)
                    )
            else:
                fornecedor_row = await repo.create(
                    session,
                    oficina_id=oficina_id,
                    nome=req.supplier_name,
                    whatsapp=_normalize_phone(req.fornecedor_whatsapp),
                    especialidade=None,
                )

        whatsapp_to = (
            _normalize_phone(req.fornecedor_whatsapp)
            if req.fornecedor_whatsapp
            else (fornecedor_row.whatsapp if fornecedor_row else None)
        )

        valor_fmt = f"R$ {req.price:.2f}".replace(".", ",")
        message_vars = {
            "1": oficina_nome or "Oficina",
            "2": os_row.numero,
            "3": req.part_description,
            "4": str(req.quantidade),
            "5": valor_fmt,
            "6": req.part_number or "—",
        }

        status = "aguardando_envio_manual"
        whatsapp_enviado_em = None
        wa_link: str | None = None

        if whatsapp_to and settings.twilio_account_sid:
            try:
                client = make_whatsapp_client(settings)
                await client.send_template_async(
                    whatsapp_to, "pedido_peca_fornecedor", message_vars
                )
                status = "enviado_whatsapp"
                whatsapp_enviado_em = datetime.now(timezone.utc)
            except Exception as exc:  # pragma: no cover
                import logging
                logging.getLogger(__name__).warning(
                    "Falha ao enviar WhatsApp ao fornecedor: %s", exc
                )

        if status == "aguardando_envio_manual" and whatsapp_to:
            from mecaniko.whatsapp import _render_body
            body = _render_body("pedido_peca_fornecedor", message_vars)
            digits = "".join(c for c in whatsapp_to if c.isdigit())
            wa_link = f"https://wa.me/{digits}?text={quote(body, safe='', encoding='utf-8')}"

        pedido = PedidoPecaTable(
            id=uuid4(),
            oficina_id=oficina_id,
            os_id=os_row.id,
            fornecedor_id=fornecedor_row.id if fornecedor_row else None,
            fornecedor_nome=req.supplier_name[:120],
            fornecedor_whatsapp=whatsapp_to,
            peca_descricao=req.part_description[:500],
            part_number=(req.part_number or None),
            valor=Decimal(str(req.price)),
            quantidade=req.quantidade,
            status=status,
            whatsapp_enviado_em=whatsapp_enviado_em,
            criado_em=datetime.now(timezone.utc),
        )
        session.add(pedido)
        await session.commit()
        await session.refresh(pedido)

        return {
            "pedido_id": str(pedido.id),
            "status": status,
            "fornecedor_whatsapp": whatsapp_to,
            "wa_link": wa_link,
        }


def _normalize_phone(raw: str | None) -> str | None:
    if not raw:
        return None
    digits = "".join(c for c in raw if c.isdigit() or c == "+")
    if not digits:
        return None
    if not digits.startswith("+"):
        digits = f"+55{digits.lstrip('0')}"
    return digits
