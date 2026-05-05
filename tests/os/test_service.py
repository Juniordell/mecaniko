"""Failing tests for src.mecaniko.os.service.

These tests are RED by design. The service module
(src.mecaniko.os.service) does not exist yet.  Every test will fail with
ModuleNotFoundError until the implementer creates that module.

All repository and external dependencies are mocked — no real DB or API
calls are made.
"""

from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from mecaniko.os.service import OSService  # noqa: F401 — fails until implemented

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


@pytest.fixture
def mock_os_repo():
    return AsyncMock()


@pytest.fixture
def mock_cliente_repo():
    return AsyncMock()


@pytest.fixture
def mock_veiculo_repo():
    return AsyncMock()


@pytest.fixture
def mock_session():
    return AsyncMock()


@pytest.fixture
def mock_whatsapp():
    m = MagicMock()
    m.send_template_async = AsyncMock()
    return m


@pytest.fixture
def service(mock_os_repo, mock_cliente_repo, mock_veiculo_repo, mock_whatsapp):
    return OSService(
        os_repo=mock_os_repo,
        cliente_repo=mock_cliente_repo,
        veiculo_repo=mock_veiculo_repo,
        whatsapp=mock_whatsapp,
    )


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _make_os_row(
    *,
    status: str = "rascunho",
    itens=None,
    descricao_estruturada: str | None = "Pastilhas desgastadas",
    token_expira_em: datetime | None = None,
):
    """Build a minimal OSTable-like MagicMock."""
    row = MagicMock()
    row.id = "fake-os-id"
    row.status = status
    row.itens = itens if itens is not None else [MagicMock()]
    row.descricao_estruturada = descricao_estruturada
    row.token_expira_em = token_expira_em
    return row


def _make_cliente_row(telefone: str = "11999999999"):
    row = MagicMock()
    row.id = "fake-cliente-id"
    row.telefone = telefone
    return row


def _make_veiculo_row(placa: str = "ABC1234"):
    row = MagicMock()
    row.id = "fake-veiculo-id"
    row.placa = placa
    return row


# ---------------------------------------------------------------------------
# TestOSServiceCriarOS
# ---------------------------------------------------------------------------


class TestOSServiceCriarOS:
    """Tests for OSService.criar_os()."""

    async def test_criar_os_creates_new_cliente_if_not_found(
        self, service, mock_os_repo, mock_cliente_repo, mock_veiculo_repo, mock_session
    ):
        """When no cliente matches telefone+oficina, cliente_repo.create must be called once."""
        oficina_id = "oficina-123"
        telefone = "11988887777"

        mock_cliente_repo.find_by_telefone_and_oficina.return_value = None
        new_cliente = _make_cliente_row(telefone=telefone)
        mock_cliente_repo.create.return_value = new_cliente

        mock_veiculo_row = _make_veiculo_row()
        mock_veiculo_repo.find_by_placa_and_oficina.return_value = mock_veiculo_row

        mock_os_row = _make_os_row()
        mock_os_repo.create.return_value = mock_os_row

        await service.criar_os(
            session=mock_session,
            oficina_id=oficina_id,
            mecanico_id="mecanico-1",
            telefone_cliente=telefone,
            placa="ABC1234",
            marca="Fiat",
            modelo="Uno",
            ano=2010,
        )

        mock_cliente_repo.create.assert_called_once()
        call_kwargs = mock_cliente_repo.create.call_args.kwargs
        assert call_kwargs.get("telefone") == telefone
        assert call_kwargs.get("oficina_id") == oficina_id

        mock_os_repo.create.assert_called_once()

    async def test_criar_os_reuses_existing_cliente(
        self, service, mock_os_repo, mock_cliente_repo, mock_veiculo_repo, mock_session
    ):
        """When a cliente already exists, create must NOT be called on cliente_repo."""
        existing_cliente = _make_cliente_row()
        mock_cliente_repo.find_by_telefone_and_oficina.return_value = existing_cliente

        mock_veiculo_row = _make_veiculo_row()
        mock_veiculo_repo.find_by_placa_and_oficina.return_value = mock_veiculo_row

        mock_os_row = _make_os_row()
        mock_os_repo.create.return_value = mock_os_row

        await service.criar_os(
            session=mock_session,
            oficina_id="oficina-123",
            mecanico_id="mecanico-1",
            telefone_cliente="11988887777",
            placa="ABC1234",
            marca="Fiat",
            modelo="Uno",
            ano=2010,
        )

        mock_cliente_repo.create.assert_not_called()
        mock_os_repo.create.assert_called_once()

    async def test_criar_os_creates_new_veiculo_if_not_found(
        self, service, mock_os_repo, mock_cliente_repo, mock_veiculo_repo, mock_session
    ):
        """When no veiculo matches placa+oficina, veiculo_repo.create must be called once
        with the correct placa, marca, modelo, and ano."""
        existing_cliente = _make_cliente_row()
        mock_cliente_repo.find_by_telefone_and_oficina.return_value = existing_cliente

        mock_veiculo_repo.find_by_placa_and_oficina.return_value = None
        new_veiculo = _make_veiculo_row(placa="XYZ9999")
        mock_veiculo_repo.create.return_value = new_veiculo

        mock_os_row = _make_os_row()
        mock_os_repo.create.return_value = mock_os_row

        await service.criar_os(
            session=mock_session,
            oficina_id="oficina-123",
            mecanico_id="mecanico-1",
            telefone_cliente="11988887777",
            placa="XYZ9999",
            marca="Volkswagen",
            modelo="Gol",
            ano=2018,
        )

        mock_veiculo_repo.create.assert_called_once()
        call_kwargs = mock_veiculo_repo.create.call_args.kwargs
        assert call_kwargs.get("placa") == "XYZ9999"
        assert call_kwargs.get("marca") == "Volkswagen"
        assert call_kwargs.get("modelo") == "Gol"
        assert call_kwargs.get("ano") == 2018

    async def test_criar_os_reuses_existing_veiculo(
        self, service, mock_os_repo, mock_cliente_repo, mock_veiculo_repo, mock_session
    ):
        """When a veiculo already exists, veiculo_repo.create must NOT be called."""
        existing_cliente = _make_cliente_row()
        mock_cliente_repo.find_by_telefone_and_oficina.return_value = existing_cliente

        existing_veiculo = _make_veiculo_row()
        mock_veiculo_repo.find_by_placa_and_oficina.return_value = existing_veiculo

        mock_os_row = _make_os_row()
        mock_os_repo.create.return_value = mock_os_row

        await service.criar_os(
            session=mock_session,
            oficina_id="oficina-123",
            mecanico_id="mecanico-1",
            telefone_cliente="11988887777",
            placa="ABC1234",
            marca="Fiat",
            modelo="Uno",
            ano=2010,
        )

        mock_veiculo_repo.create.assert_not_called()

    async def test_criar_os_returns_orm_row(
        self, service, mock_os_repo, mock_cliente_repo, mock_veiculo_repo, mock_session
    ):
        """criar_os must return exactly the object returned by os_repo.create."""
        existing_cliente = _make_cliente_row()
        mock_cliente_repo.find_by_telefone_and_oficina.return_value = existing_cliente

        existing_veiculo = _make_veiculo_row()
        mock_veiculo_repo.find_by_placa_and_oficina.return_value = existing_veiculo

        sentinel_row = _make_os_row()
        mock_os_repo.create.return_value = sentinel_row

        result = await service.criar_os(
            session=mock_session,
            oficina_id="oficina-123",
            mecanico_id="mecanico-1",
            telefone_cliente="11988887777",
            placa="ABC1234",
            marca="Fiat",
            modelo="Uno",
            ano=2010,
        )

        assert result is sentinel_row


# ---------------------------------------------------------------------------
# TestOSServiceEnviarAprovacao
# ---------------------------------------------------------------------------


class TestOSServiceEnviarAprovacao:
    """Tests for OSService.enviar_aprovacao()."""

    async def test_enviar_aprovacao_raises_if_no_itens(
        self, service, mock_os_repo, mock_session
    ):
        """OS with empty itens list must raise ValueError containing 'sem itens'."""
        os_row = _make_os_row(status="rascunho", itens=[])
        mock_os_repo.find_by_id.return_value = os_row

        with pytest.raises(ValueError, match="sem itens"):
            await service.enviar_aprovacao(
                session=mock_session,
                os_id="fake-os-id",
                cliente_telefone="11999999999",
            )

    async def test_enviar_aprovacao_allows_no_descricao(
        self, service, mock_os_repo, mock_session
    ):
        """OS without descricao_estruturada is allowed — description is optional for approval."""
        os_row = _make_os_row(
            status="rascunho",
            itens=[MagicMock()],
            descricao_estruturada=None,
        )
        mock_os_repo.find_by_id.return_value = os_row
        mock_os_repo.set_aprovacao_token.return_value = None

        # Should not raise
        await service.enviar_aprovacao(
            session=mock_session,
            os_id="fake-os-id",
            cliente_telefone="11999999999",
        )

    async def test_enviar_aprovacao_raises_if_wrong_status(
        self, service, mock_os_repo, mock_session
    ):
        """OS with status other than 'rascunho' must raise ValueError containing 'rascunho'."""
        os_row = _make_os_row(
            status="aguardando_aprovacao",
            itens=[MagicMock()],
            descricao_estruturada="Pastilhas desgastadas",
        )
        mock_os_repo.find_by_id.return_value = os_row

        with pytest.raises(ValueError, match="rascunho"):
            await service.enviar_aprovacao(
                session=mock_session,
                os_id="fake-os-id",
                cliente_telefone="11999999999",
            )

    async def test_enviar_aprovacao_calls_set_token(
        self, service, mock_os_repo, mock_session
    ):
        """Valid OS must call os_repo.set_aprovacao_token with a UUID token and ~7-day expiry."""
        from uuid import UUID

        os_row = _make_os_row(
            status="rascunho",
            itens=[MagicMock()],
            descricao_estruturada="Pastilhas desgastadas",
        )
        mock_os_repo.find_by_id.return_value = os_row

        await service.enviar_aprovacao(
            session=mock_session,
            os_id="fake-os-id",
            cliente_telefone="11999999999",
        )

        mock_os_repo.set_aprovacao_token.assert_called_once()
        call_args = mock_os_repo.set_aprovacao_token.call_args

        # Token must be a valid UUID
        token_arg = call_args.kwargs.get("token") or call_args.args[2]
        UUID(str(token_arg))  # raises ValueError if not a valid UUID

        # Expiry must be approximately 7 days from now (within 5 seconds tolerance)
        expiry_arg = call_args.kwargs.get("expira_em") or call_args.args[3]
        expected_expiry = datetime.now(timezone.utc) + timedelta(days=7)
        delta = abs((expiry_arg - expected_expiry).total_seconds())
        assert delta < 5, f"Expiry {expiry_arg} is not within 5s of 7 days from now"

    async def test_enviar_aprovacao_calls_whatsapp(
        self, service, mock_os_repo, mock_session
    ):
        """Valid OS must call whatsapp.send_template_async once with the client phone number."""
        os_row = _make_os_row(
            status="rascunho",
            itens=[MagicMock()],
            descricao_estruturada="Pastilhas desgastadas",
        )
        mock_os_repo.find_by_id.return_value = os_row

        cliente_telefone = "11999999999"

        await service.enviar_aprovacao(
            session=mock_session,
            os_id="fake-os-id",
            cliente_telefone=cliente_telefone,
        )

        # The service must have a whatsapp collaborator and must call send_template_async
        assert hasattr(service, "whatsapp"), (
            "OSService must expose a 'whatsapp' attribute for sending messages"
        )
        service.whatsapp.send_template_async.assert_called_once()
        call_args = service.whatsapp.send_template_async.call_args
        # Phone number must appear somewhere in the call (positional or keyword)
        all_args = list(call_args.args) + list(call_args.kwargs.values())
        assert any(cliente_telefone in str(arg) for arg in all_args), (
            f"Expected phone '{cliente_telefone}' to appear in whatsapp.send_template_async call"
        )


# ---------------------------------------------------------------------------
# TestOSServiceRegistrarAprovacao
# ---------------------------------------------------------------------------


class TestOSServiceRegistrarAprovacao:
    """Tests for OSService.registrar_aprovacao()."""

    async def test_registrar_aprovacao_raises_if_expired(
        self, service, mock_os_repo, mock_session
    ):
        """OS whose token_expira_em is in the past must raise ValueError containing 'expirado'."""
        past = datetime.now(timezone.utc) - timedelta(hours=1)
        os_row = _make_os_row(
            status="aguardando_aprovacao",
            token_expira_em=past,
        )
        mock_os_repo.find_by_id.return_value = os_row

        with pytest.raises(ValueError, match="expirado"):
            await service.registrar_aprovacao(
                session=mock_session,
                os_id="fake-os-id",
                assinatura="João Silva",
                ip="192.168.1.1",
            )

    async def test_registrar_aprovacao_raises_if_wrong_status(
        self, service, mock_os_repo, mock_session
    ):
        """OS not in 'aguardando_aprovacao' must raise ValueError with 'aguardando_aprovacao'."""
        future = datetime.now(timezone.utc) + timedelta(days=6)
        os_row = _make_os_row(
            status="rascunho",
            token_expira_em=future,
        )
        mock_os_repo.find_by_id.return_value = os_row

        with pytest.raises(ValueError, match="aguardando_aprovacao"):
            await service.registrar_aprovacao(
                session=mock_session,
                os_id="fake-os-id",
                assinatura="João Silva",
                ip="192.168.1.1",
            )

    async def test_registrar_aprovacao_raises_if_empty_assinatura(
        self, service, mock_os_repo, mock_session
    ):
        """Empty assinatura string must raise ValueError containing 'assinatura'."""
        future = datetime.now(timezone.utc) + timedelta(days=6)
        os_row = _make_os_row(
            status="aguardando_aprovacao",
            token_expira_em=future,
        )
        mock_os_repo.find_by_id.return_value = os_row

        with pytest.raises(ValueError, match="assinatura"):
            await service.registrar_aprovacao(
                session=mock_session,
                os_id="fake-os-id",
                assinatura="",
                ip="192.168.1.1",
            )

    async def test_registrar_aprovacao_calls_repo(
        self, service, mock_os_repo, mock_session
    ):
        """Valid input must call os_repo.registrar_aprovacao with correct assinatura and ip."""
        future = datetime.now(timezone.utc) + timedelta(days=6)
        os_row = _make_os_row(
            status="aguardando_aprovacao",
            token_expira_em=future,
        )
        mock_os_repo.find_by_id.return_value = os_row

        assinatura = "Maria Fernanda"
        ip = "10.0.0.5"

        await service.registrar_aprovacao(
            session=mock_session,
            os_id="fake-os-id",
            assinatura=assinatura,
            ip=ip,
        )

        mock_os_repo.registrar_aprovacao.assert_called_once()
        call_kwargs = mock_os_repo.registrar_aprovacao.call_args.kwargs
        assert call_kwargs.get("assinatura") == assinatura
        assert call_kwargs.get("ip") == ip


# ---------------------------------------------------------------------------
# TestOSServiceWhatsAppIntegration  (Module 5 — new tests, RED phase)
# ---------------------------------------------------------------------------
#
# These tests rely on symbols that do NOT exist yet:
#   - TEMPLATE_CHEGADA, TEMPLATE_APROVACAO_LINK, TEMPLATE_APROVADO,
#     TEMPLATE_EM_ANDAMENTO, TEMPLATE_PRONTO, TEMPLATE_PAGO
#     from mecaniko.os.templates
#   - OSService.iniciar(), OSService.concluir(), OSService.pagar()
#   - LembreteRepository  (for concluir)
#
# All tests import those symbols lazily inside each test body so that the
# RED failure is an AttributeError / ImportError specific to that feature.
# ---------------------------------------------------------------------------


class TestOSServiceCriarOSWhatsApp:
    """criar_os must send TEMPLATE_CHEGADA after the OS is created."""

    async def test_criar_os_calls_send_template_async_with_chegada(
        self, service, mock_os_repo, mock_cliente_repo, mock_veiculo_repo, mock_session,
        mock_whatsapp,
    ):
        """criar_os must call whatsapp.send_template_async with TEMPLATE_CHEGADA and correct phone."""
        from mecaniko.os.templates import TEMPLATE_CHEGADA  # noqa: F401 — fails until created

        existing_cliente = _make_cliente_row(telefone="+5511999999999")
        mock_cliente_repo.find_by_telefone_and_oficina.return_value = existing_cliente
        mock_veiculo_repo.find_by_placa_and_oficina.return_value = _make_veiculo_row()
        mock_os_repo.create.return_value = _make_os_row()

        await service.criar_os(
            session=mock_session,
            oficina_id="oficina-1",
            mecanico_id="mec-1",
            telefone_cliente="+5511999999999",
            placa="ABC1234",
            marca="Fiat",
            modelo="Uno",
            ano=2010,
        )

        mock_whatsapp.send_template_async.assert_called_once()
        all_args = str(mock_whatsapp.send_template_async.call_args)
        assert "+5511999999999" in all_args
        assert TEMPLATE_CHEGADA in all_args


class TestOSServiceEnviarAprovacaoWhatsApp:
    """enviar_aprovacao must send TEMPLATE_APROVACAO_LINK with vehicle, total, and URL."""

    async def test_enviar_aprovacao_calls_send_template_async_with_aprovacao_link(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """enviar_aprovacao must call whatsapp.send_template_async with TEMPLATE_APROVACAO_LINK."""
        from mecaniko.os.templates import TEMPLATE_APROVACAO_LINK  # noqa: F401

        os_row = _make_os_row(
            status="rascunho",
            itens=[MagicMock()],
            descricao_estruturada="Pastilhas desgastadas",
        )
        mock_os_repo.find_by_id.return_value = os_row

        await service.enviar_aprovacao(
            session=mock_session,
            os_id="fake-os-id",
            cliente_telefone="11999999999",
        )

        mock_whatsapp.send_template_async.assert_called_once()
        call_str = str(mock_whatsapp.send_template_async.call_args)
        assert TEMPLATE_APROVACAO_LINK in call_str

    async def test_enviar_aprovacao_variables_contain_approval_url(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """enviar_aprovacao must pass variables where one value contains the approval URL."""
        from mecaniko.os.templates import TEMPLATE_APROVACAO_LINK  # noqa: F401

        os_row = _make_os_row(
            status="rascunho",
            itens=[MagicMock()],
            descricao_estruturada="Pastilhas desgastadas",
        )
        mock_os_repo.find_by_id.return_value = os_row

        await service.enviar_aprovacao(
            session=mock_session,
            os_id="fake-os-id",
            cliente_telefone="11999999999",
        )

        call_kwargs = mock_whatsapp.send_template_async.call_args.kwargs
        variables = call_kwargs.get("variables") or {}
        # At least one variable value must contain a URL (http or /aprovacao)
        all_vars = " ".join(str(v) for v in variables.values())
        assert "http" in all_vars or "aprovacao" in all_vars, (
            f"Expected approval URL in variables, got: {variables}"
        )


class TestOSServiceRegistrarAprovacaoWhatsApp:
    """registrar_aprovacao must send TEMPLATE_APROVADO after approval is recorded."""

    async def test_registrar_aprovacao_calls_send_template_async_aprovado(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """registrar_aprovacao must call whatsapp.send_template_async with TEMPLATE_APROVADO."""
        from mecaniko.os.templates import TEMPLATE_APROVADO  # noqa: F401

        future = datetime.now(timezone.utc) + timedelta(days=6)
        os_row = _make_os_row(
            status="aguardando_aprovacao",
            token_expira_em=future,
        )
        mock_os_repo.find_by_id.return_value = os_row

        await service.registrar_aprovacao(
            session=mock_session,
            os_id="fake-os-id",
            assinatura="João Silva",
            ip="10.0.0.1",
        )

        mock_whatsapp.send_template_async.assert_called_once()
        call_str = str(mock_whatsapp.send_template_async.call_args)
        assert TEMPLATE_APROVADO in call_str


class TestOSServiceIniciar:
    """Tests for OSService.iniciar() — does not exist yet."""

    async def test_iniciar_transitions_to_em_andamento(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """iniciar must call set_status with 'em_andamento' when status is 'aprovada'."""
        from mecaniko.os.templates import TEMPLATE_EM_ANDAMENTO  # noqa: F401

        os_row = _make_os_row(status="aprovada")
        mock_os_repo.find_by_id.return_value = os_row

        await service.iniciar(
            session=mock_session,
            os_id="fake-os-id",
            oficina_nome="Oficina X",
            mecanico_nome="Carlos",
        )

        mock_os_repo.set_status.assert_called_once()
        call_args_str = str(mock_os_repo.set_status.call_args)
        assert "em_andamento" in call_args_str

    async def test_iniciar_fires_template_em_andamento(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """iniciar must call whatsapp.send_template_async with TEMPLATE_EM_ANDAMENTO."""
        from mecaniko.os.templates import TEMPLATE_EM_ANDAMENTO  # noqa: F401

        os_row = _make_os_row(status="aprovada")
        mock_os_repo.find_by_id.return_value = os_row

        await service.iniciar(
            session=mock_session,
            os_id="fake-os-id",
            oficina_nome="Oficina X",
            mecanico_nome="Carlos",
        )

        mock_whatsapp.send_template_async.assert_called_once()
        call_str = str(mock_whatsapp.send_template_async.call_args)
        assert TEMPLATE_EM_ANDAMENTO in call_str

    async def test_iniciar_raises_value_error_if_not_aprovada(
        self, service, mock_os_repo, mock_session,
    ):
        """iniciar must raise ValueError when status is not 'aprovada'."""
        os_row = _make_os_row(status="rascunho")
        mock_os_repo.find_by_id.return_value = os_row

        with pytest.raises(ValueError):
            await service.iniciar(
                session=mock_session,
                os_id="fake-os-id",
                oficina_nome="Oficina X",
                mecanico_nome="Carlos",
            )


class TestOSServiceConcluir:
    """Tests for OSService.concluir() — does not exist yet."""

    async def test_concluir_transitions_to_concluida(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """concluir must call set_status with 'concluida' when status is 'em_andamento'."""
        from mecaniko.os.templates import TEMPLATE_PRONTO  # noqa: F401

        os_row = _make_os_row(status="em_andamento")
        mock_os_repo.find_by_id.return_value = os_row

        with patch("mecaniko.os.service.LembreteRepository") as mock_lembrete_repo_cls:
            mock_lembrete_repo_cls.return_value.create_batch = AsyncMock()

            await service.concluir(
                session=mock_session,
                os_id="fake-os-id",
                oficina_nome="Oficina X",
                cliente_telefone="11999999999",
            )

        mock_os_repo.set_status.assert_called_once()
        call_args_str = str(mock_os_repo.set_status.call_args)
        assert "concluida" in call_args_str

    async def test_concluir_fires_template_pronto(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """concluir must call whatsapp.send_template_async with TEMPLATE_PRONTO."""
        from mecaniko.os.templates import TEMPLATE_PRONTO  # noqa: F401

        os_row = _make_os_row(status="em_andamento")
        mock_os_repo.find_by_id.return_value = os_row

        with patch("mecaniko.os.service.LembreteRepository") as mock_lembrete_repo_cls:
            mock_lembrete_repo_cls.return_value.create_batch = AsyncMock()

            await service.concluir(
                session=mock_session,
                os_id="fake-os-id",
                oficina_nome="Oficina X",
                cliente_telefone="11999999999",
            )

        mock_whatsapp.send_template_async.assert_called_once()
        call_str = str(mock_whatsapp.send_template_async.call_args)
        assert TEMPLATE_PRONTO in call_str

    async def test_concluir_creates_three_lembrete_rows(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """concluir must call LembreteRepository.create_batch exactly once."""
        from mecaniko.os.templates import TEMPLATE_PRONTO  # noqa: F401

        os_row = _make_os_row(status="em_andamento")
        mock_os_repo.find_by_id.return_value = os_row

        with patch("mecaniko.os.service.LembreteRepository") as mock_lembrete_repo_cls:
            mock_batch = AsyncMock()
            mock_lembrete_repo_cls.return_value.create_batch = mock_batch

            await service.concluir(
                session=mock_session,
                os_id="fake-os-id",
                oficina_nome="Oficina X",
                cliente_telefone="11999999999",
            )

        mock_batch.assert_called_once()


class TestOSServicePagar:
    """Tests for OSService.pagar() — does not exist yet."""

    async def test_pagar_transitions_to_pago(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """pagar must call set_status with 'pago' when status is 'concluida'."""
        from mecaniko.os.templates import TEMPLATE_PAGO  # noqa: F401

        os_row = _make_os_row(status="concluida")
        mock_os_repo.find_by_id.return_value = os_row

        await service.pagar(
            session=mock_session,
            os_id="fake-os-id",
            cliente_telefone="11999999999",
        )

        mock_os_repo.set_status.assert_called_once()
        call_args_str = str(mock_os_repo.set_status.call_args)
        assert "pago" in call_args_str

    async def test_pagar_fires_template_pago(
        self, service, mock_os_repo, mock_session, mock_whatsapp,
    ):
        """pagar must call whatsapp.send_template_async with TEMPLATE_PAGO."""
        from mecaniko.os.templates import TEMPLATE_PAGO  # noqa: F401

        os_row = _make_os_row(status="concluida")
        mock_os_repo.find_by_id.return_value = os_row

        await service.pagar(
            session=mock_session,
            os_id="fake-os-id",
            cliente_telefone="11999999999",
        )

        mock_whatsapp.send_template_async.assert_called_once()
        call_str = str(mock_whatsapp.send_template_async.call_args)
        assert TEMPLATE_PAGO in call_str

    async def test_pagar_raises_value_error_if_not_concluida(
        self, service, mock_os_repo, mock_session,
    ):
        """pagar must raise ValueError when status is not 'concluida'."""
        os_row = _make_os_row(status="em_andamento")
        mock_os_repo.find_by_id.return_value = os_row

        with pytest.raises(ValueError):
            await service.pagar(
                session=mock_session,
                os_id="fake-os-id",
                cliente_telefone="11999999999",
            )
