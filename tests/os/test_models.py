"""Failing tests for src.mecaniko.os.models.

These tests are RED by design — the module src.mecaniko.os.models does not
exist yet.  Every test in this file will fail with ModuleNotFoundError until
the implementer creates that module.
"""

from decimal import Decimal
from uuid import UUID, uuid4

import pytest
from mecaniko.os.models import ItemOS, OrdemServico, OSStatus, TipoServico
from pydantic import ValidationError


class TestOSStatus:
    """Enum defining all valid Ordem de Servico lifecycle states."""

    def test_all_statuses_defined(self):
        """Every required status variant must exist and be a string value."""
        assert OSStatus.RASCUNHO
        assert OSStatus.AGUARDANDO_APROVACAO
        assert OSStatus.APROVADA
        assert OSStatus.EM_ANDAMENTO
        assert OSStatus.CONCLUIDA
        assert OSStatus.CANCELADA

        # Values must be strings so they serialise cleanly to JSON / DB.
        for status in (
            OSStatus.RASCUNHO,
            OSStatus.AGUARDANDO_APROVACAO,
            OSStatus.APROVADA,
            OSStatus.EM_ANDAMENTO,
            OSStatus.CONCLUIDA,
            OSStatus.CANCELADA,
        ):
            assert isinstance(status.value, str)


class TestTipoServico:
    """Enum classifying the category of service performed."""

    def test_all_tipos_defined(self):
        """Every required service type variant must exist."""
        assert TipoServico.MOTOR
        assert TipoServico.FREIOS
        assert TipoServico.SUSPENSAO
        assert TipoServico.ELETRICA
        assert TipoServico.FUNILARIA
        assert TipoServico.PREVENTIVA
        assert TipoServico.OUTROS


class TestItemOS:
    """Pydantic model for a single line-item inside an Ordem de Servico."""

    def _valid_kwargs(self, **overrides):
        base = {
            "descricao": "Troca de pastilha",
            "tipo": "peca",
            "quantidade": Decimal("4"),
            "valor_unitario": Decimal("45.00"),
            "valor_total": Decimal("180.00"),
        }
        base.update(overrides)
        return base

    def test_valid_item(self):
        """Minimal valid ItemOS must be created without error."""
        item = ItemOS(**self._valid_kwargs())
        assert item.descricao == "Troca de pastilha"
        assert item.tipo == "peca"
        assert item.quantidade == Decimal("4")
        assert item.valor_unitario == Decimal("45.00")
        assert item.valor_total == Decimal("180.00")

    def test_descricao_min_length(self):
        """descricao with 2 or fewer characters must raise ValidationError."""
        with pytest.raises(ValidationError):
            ItemOS(**self._valid_kwargs(descricao="AB"))

    def test_descricao_max_length(self):
        """descricao longer than 200 characters must raise ValidationError."""
        with pytest.raises(ValidationError):
            ItemOS(**self._valid_kwargs(descricao="X" * 201))

    def test_tipo_must_be_literal(self):
        """tipo='servico' (not in the allowed Literal set) must raise ValidationError."""
        with pytest.raises(ValidationError):
            ItemOS(**self._valid_kwargs(tipo="servico"))

    def test_quantidade_must_be_positive(self):
        """quantidade=Decimal('0') must raise ValidationError."""
        with pytest.raises(ValidationError):
            ItemOS(**self._valid_kwargs(quantidade=Decimal("0")))

    def test_aprovado_defaults_none(self):
        """aprovado must default to None when not supplied."""
        item = ItemOS(**self._valid_kwargs())
        assert item.aprovado is None

    def test_id_is_uuid(self):
        """Auto-generated id must be a UUID instance."""
        item = ItemOS(**self._valid_kwargs())
        assert isinstance(item.id, UUID)


class TestOrdemServico:
    """Pydantic model for a full Ordem de Servico document."""

    def _valid_kwargs(self, **overrides):
        import datetime

        base = {
            "numero": "OS-2026-00001",
            "criado_em": datetime.datetime(2026, 1, 10, 8, 0, 0),
            "atualizado_em": datetime.datetime(2026, 1, 10, 8, 0, 0),
            "oficina_id": uuid4(),
            "mecanico_id": uuid4(),
            "veiculo_id": uuid4(),
        }
        base.update(overrides)
        return base

    def test_status_defaults_rascunho(self):
        """A freshly created OS must have status == OSStatus.RASCUNHO."""
        os_ = OrdemServico(**self._valid_kwargs())
        assert os_.status == OSStatus.RASCUNHO

    def test_itens_default_empty(self):
        """itens must default to an empty list."""
        os_ = OrdemServico(**self._valid_kwargs())
        assert os_.itens == []

    def test_fotos_default_empty(self):
        """fotos must default to an empty list."""
        os_ = OrdemServico(**self._valid_kwargs())
        assert os_.fotos == []

    def test_totals_default_zero(self):
        """total_mao_obra, total_pecas, and total must all default to Decimal('0.00')."""
        os_ = OrdemServico(**self._valid_kwargs())
        assert os_.total_mao_obra == Decimal("0.00")
        assert os_.total_pecas == Decimal("0.00")
        assert os_.total == Decimal("0.00")

    def test_token_aprovacao_default_none(self):
        """token_aprovacao must default to None."""
        os_ = OrdemServico(**self._valid_kwargs())
        assert os_.token_aprovacao is None

    def test_required_field_numero(self):
        """Missing numero must raise ValidationError."""
        kwargs = self._valid_kwargs()
        del kwargs["numero"]
        with pytest.raises(ValidationError):
            OrdemServico(**kwargs)

    def test_required_field_criado_em(self):
        """Missing criado_em must raise ValidationError."""
        kwargs = self._valid_kwargs()
        del kwargs["criado_em"]
        with pytest.raises(ValidationError):
            OrdemServico(**kwargs)

    def test_required_field_atualizado_em(self):
        """Missing atualizado_em must raise ValidationError."""
        kwargs = self._valid_kwargs()
        del kwargs["atualizado_em"]
        with pytest.raises(ValidationError):
            OrdemServico(**kwargs)

    def test_required_field_oficina_id(self):
        """Missing oficina_id must raise ValidationError."""
        kwargs = self._valid_kwargs()
        del kwargs["oficina_id"]
        with pytest.raises(ValidationError):
            OrdemServico(**kwargs)

    def test_required_field_mecanico_id(self):
        """Missing mecanico_id must raise ValidationError."""
        kwargs = self._valid_kwargs()
        del kwargs["mecanico_id"]
        with pytest.raises(ValidationError):
            OrdemServico(**kwargs)

    def test_required_field_veiculo_id(self):
        """Missing veiculo_id must raise ValidationError."""
        kwargs = self._valid_kwargs()
        del kwargs["veiculo_id"]
        with pytest.raises(ValidationError):
            OrdemServico(**kwargs)
