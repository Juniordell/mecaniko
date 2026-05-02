"""Failing tests for src.mecaniko.clientes.models.

These tests are RED by design — the module src.mecaniko.clientes.models does
not exist yet.  Every test in this file will fail with ModuleNotFoundError
until the implementer creates that module.
"""

from uuid import UUID, uuid4

import pytest
from mecaniko.clientes.models import Cliente, Veiculo
from pydantic import ValidationError


class TestCliente:
    """Pydantic model for a workshop customer."""

    def test_valid_cliente(self):
        oficina_id = uuid4()
        cliente = Cliente(
            nome="Adriano",
            telefone="+5551988880001",
            oficina_id=oficina_id,
        )
        assert cliente.nome == "Adriano"
        assert cliente.telefone == "+5551988880001"
        assert cliente.oficina_id == oficina_id
        assert cliente.email is None

    def test_telefone_must_be_e164(self):
        """Phone number without leading '+' must be rejected."""
        with pytest.raises(ValidationError):
            Cliente(
                nome="Adriano",
                telefone="51988880001",
                oficina_id=uuid4(),
            )

    def test_telefone_must_start_with_55(self):
        """Phone numbers from countries other than Brazil (+55) must be rejected."""
        with pytest.raises(ValidationError):
            Cliente(
                nome="Adriano",
                telefone="+4411999999999",
                oficina_id=uuid4(),
            )

    def test_telefone_accepts_10_digit(self):
        """Brazilian landline with 10 digits after country code must be valid."""
        cliente = Cliente(
            nome="Adriano",
            telefone="+5551988880001",
            oficina_id=uuid4(),
        )
        assert cliente.telefone == "+5551988880001"

    def test_telefone_accepts_11_digit(self):
        """Brazilian mobile with 11 digits after country code must be valid."""
        cliente = Cliente(
            nome="Adriano",
            telefone="+5511999999999",
            oficina_id=uuid4(),
        )
        assert cliente.telefone == "+5511999999999"

    def test_nome_min_length_empty(self):
        """Empty name must raise ValidationError."""
        with pytest.raises(ValidationError):
            Cliente(
                nome="",
                telefone="+5551988880001",
                oficina_id=uuid4(),
            )

    def test_nome_min_length_single_char(self):
        """Single-character name must raise ValidationError."""
        with pytest.raises(ValidationError):
            Cliente(
                nome="A",
                telefone="+5551988880001",
                oficina_id=uuid4(),
            )

    def test_nome_max_length(self):
        """Name exceeding 120 characters must raise ValidationError."""
        long_name = "A" * 121
        with pytest.raises(ValidationError):
            Cliente(
                nome=long_name,
                telefone="+5551988880001",
                oficina_id=uuid4(),
            )

    def test_id_is_uuid(self):
        """Auto-generated id must be a UUID instance."""
        cliente = Cliente(
            nome="Adriano",
            telefone="+5551988880001",
            oficina_id=uuid4(),
        )
        assert isinstance(cliente.id, UUID)

    def test_email_optional_none(self):
        """Passing email=None must be accepted."""
        cliente = Cliente(
            nome="Adriano",
            telefone="+5551988880001",
            oficina_id=uuid4(),
            email=None,
        )
        assert cliente.email is None

    def test_email_optional_valid_address(self):
        """Passing a valid email address must be accepted."""
        cliente = Cliente(
            nome="Adriano",
            telefone="+5551988880001",
            oficina_id=uuid4(),
            email="adriano@example.com",
        )
        assert cliente.email == "adriano@example.com"


class TestVeiculo:
    """Pydantic model for a vehicle linked to a customer."""

    def test_valid_veiculo_old_format(self):
        """Old Brazilian plate format 'ABC-1234' must be accepted and stored without dash."""
        veiculo = Veiculo(
            placa="ABC-1234",
            marca="Ford",
            modelo="Ka",
            ano=2015,
            cliente_id=uuid4(),
            oficina_id=uuid4(),
        )
        assert veiculo.placa == "ABC1234"

    def test_valid_veiculo_mercosul(self):
        """Mercosul plate format 'ABC1D23' must be accepted."""
        veiculo = Veiculo(
            placa="ABC1D23",
            marca="Fiat",
            modelo="Pulse",
            ano=2022,
            cliente_id=uuid4(),
            oficina_id=uuid4(),
        )
        assert veiculo.placa == "ABC1D23"

    def test_placa_lowercase_normalized(self):
        """Lowercase plate 'abc-1234' must be normalized to 'ABC1234'."""
        veiculo = Veiculo(
            placa="abc-1234",
            marca="Ford",
            modelo="Ka",
            ano=2015,
            cliente_id=uuid4(),
            oficina_id=uuid4(),
        )
        assert veiculo.placa == "ABC1234"

    def test_invalid_placa_raises(self):
        """Plate in unknown format must raise ValidationError with 'Placa inválida'."""
        with pytest.raises(ValidationError, match="Placa inválida"):
            Veiculo(
                placa="XY-123",
                marca="Ford",
                modelo="Ka",
                ano=2015,
                cliente_id=uuid4(),
                oficina_id=uuid4(),
            )

    def test_ano_min_boundary_invalid(self):
        """ano=1949 must raise ValidationError."""
        with pytest.raises(ValidationError):
            Veiculo(
                placa="ABC1234",
                marca="Ford",
                modelo="Ka",
                ano=1949,
                cliente_id=uuid4(),
                oficina_id=uuid4(),
            )

    def test_ano_min_boundary_valid(self):
        """ano=1950 must be accepted."""
        veiculo = Veiculo(
            placa="ABC1234",
            marca="Ford",
            modelo="Ka",
            ano=1950,
            cliente_id=uuid4(),
            oficina_id=uuid4(),
        )
        assert veiculo.ano == 1950

    def test_ano_max_boundary_invalid(self):
        """ano=2031 must raise ValidationError."""
        with pytest.raises(ValidationError):
            Veiculo(
                placa="ABC1234",
                marca="Ford",
                modelo="Ka",
                ano=2031,
                cliente_id=uuid4(),
                oficina_id=uuid4(),
            )

    def test_ano_max_boundary_valid(self):
        """ano=2030 must be accepted."""
        veiculo = Veiculo(
            placa="ABC1234",
            marca="Ford",
            modelo="Ka",
            ano=2030,
            cliente_id=uuid4(),
            oficina_id=uuid4(),
        )
        assert veiculo.ano == 2030

    def test_cor_optional(self):
        """cor=None must be valid (field is optional)."""
        veiculo = Veiculo(
            placa="ABC1234",
            marca="Ford",
            modelo="Ka",
            ano=2015,
            cor=None,
            cliente_id=uuid4(),
            oficina_id=uuid4(),
        )
        assert veiculo.cor is None
