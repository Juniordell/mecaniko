"""Failing tests for src.mecaniko.os.templates — Module 5 WhatsApp Automation.

RED by design. The file src/mecaniko/os/templates.py does not exist yet.
Every test will fail with ModuleNotFoundError until the implementer creates it.
"""

from decimal import Decimal
from unittest.mock import MagicMock

import pytest

# This import will fail until src/mecaniko/os/templates.py is created.
from mecaniko.os.templates import (  # noqa: F401
    TEMPLATE_APROVACAO_LINK,
    TEMPLATE_APROVADO,
    TEMPLATE_CHEGADA,
    TEMPLATE_EM_ANDAMENTO,
    TEMPLATE_LEMBRETE,
    TEMPLATE_PAGO,
    TEMPLATE_PRONTO,
    build_vars,
)

# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------


def _make_os_row(
    *,
    veiculo_descricao: str = "Gol 2018",
    total: Decimal = Decimal("350.00"),
    token_aprovacao=None,
):
    row = MagicMock()
    row.id = "fake-os-id"
    row.total = total
    row.token_aprovacao = token_aprovacao or "tok-abc-123"
    # veiculo_descricao is a convenience property computed from marca+modelo+ano
    row.veiculo_descricao = veiculo_descricao
    return row


# ---------------------------------------------------------------------------
# TestBuildVarsChegada
# ---------------------------------------------------------------------------


class TestBuildVarsChegada:
    """build_vars for TEMPLATE_CHEGADA."""

    def test_chegada_returns_oficina_and_veiculo(self):
        """TEMPLATE_CHEGADA vars must be {'1': oficina_nome, '2': veiculo_descricao}."""
        os_row = _make_os_row(veiculo_descricao="Uno 2010")
        result = build_vars(
            TEMPLATE_CHEGADA,
            os_row,
            oficina_nome="Oficina Silva",
            base_url="http://localhost:8000",
        )
        assert result["1"] == "Oficina Silva"
        assert result["2"] == "Uno 2010"

    def test_chegada_has_exactly_two_variables(self):
        """TEMPLATE_CHEGADA must produce exactly 2 variables (keys '1' and '2')."""
        os_row = _make_os_row()
        result = build_vars(
            TEMPLATE_CHEGADA,
            os_row,
            oficina_nome="Oficina X",
        )
        assert set(result.keys()) == {"1", "2"}


# ---------------------------------------------------------------------------
# TestBuildVarsAprovacaoLink
# ---------------------------------------------------------------------------


class TestBuildVarsAprovacaoLink:
    """build_vars for TEMPLATE_APROVACAO_LINK."""

    def test_aprovacao_link_contains_veiculo(self):
        """Variable '1' must be the vehicle description."""
        os_row = _make_os_row(veiculo_descricao="Gol 2018", token_aprovacao="tok-xyz")
        result = build_vars(
            TEMPLATE_APROVACAO_LINK,
            os_row,
            oficina_nome="Oficina Boa",
            base_url="http://localhost:8000",
        )
        assert result["1"] == "Gol 2018"

    def test_aprovacao_link_total_formatted_as_currency(self):
        """Variable '2' must be the total formatted as R$ Brazilian currency."""
        os_row = _make_os_row(total=Decimal("1350.50"), token_aprovacao="tok-xyz")
        result = build_vars(
            TEMPLATE_APROVACAO_LINK,
            os_row,
            oficina_nome="Oficina Boa",
            base_url="http://localhost:8000",
        )
        # Must contain "R$" and the amount in some form
        assert "R$" in result["2"] or "R$" in result["2"].replace(" ", "")
        assert "1350" in result["2"] or "1.350" in result["2"]

    def test_aprovacao_link_url_contains_token(self):
        """Variable '3' must be a URL containing the approval token."""
        os_row = _make_os_row(token_aprovacao="tok-abc-999")
        result = build_vars(
            TEMPLATE_APROVACAO_LINK,
            os_row,
            oficina_nome="Oficina Boa",
            base_url="http://mecaniko.app",
        )
        assert "tok-abc-999" in result["3"]
        assert "mecaniko.app" in result["3"] or "http" in result["3"]


# ---------------------------------------------------------------------------
# TestBuildVarsAprovado
# ---------------------------------------------------------------------------


class TestBuildVarsAprovado:
    """build_vars for TEMPLATE_APROVADO."""

    def test_aprovado_returns_dict(self):
        """TEMPLATE_APROVADO must produce a non-empty variables dict."""
        os_row = _make_os_row()
        result = build_vars(
            TEMPLATE_APROVADO,
            os_row,
            oficina_nome="Oficina X",
        )
        assert isinstance(result, dict)
        assert len(result) >= 1


# ---------------------------------------------------------------------------
# TestBuildVarsLembrete
# ---------------------------------------------------------------------------


class TestBuildVarsLembrete:
    """build_vars for TEMPLATE_LEMBRETE."""

    def test_lembrete_30_days_has_veiculo_and_dias(self):
        """TEMPLATE_LEMBRETE vars must include vehicle description and '30' for 30-day reminder."""
        os_row = _make_os_row(veiculo_descricao="Palio 2015")
        result = build_vars(
            TEMPLATE_LEMBRETE,
            os_row,
            oficina_nome="Oficina Top",
            mecanico_nome="Mecânico",
            # dias is passed via os_row or explicit kwarg — implementer decides
        )
        # The vehicle description must appear in some variable value
        all_values = " ".join(str(v) for v in result.values())
        assert "Palio 2015" in all_values

    def test_lembrete_dias_30_returns_30(self):
        """When dias=30, one of the variable values must be '30'."""
        os_row = _make_os_row(veiculo_descricao="Palio 2015")
        os_row.dias = 30
        result = build_vars(
            TEMPLATE_LEMBRETE,
            os_row,
            oficina_nome="Oficina Top",
        )
        assert result["1"] == "Palio 2015"
        assert result["2"] == "30"

    def test_lembrete_dias_60_returns_60(self):
        """When dias=60, variable '2' must be '60'."""
        os_row = _make_os_row(veiculo_descricao="Gol 2018")
        os_row.dias = 60
        result = build_vars(
            TEMPLATE_LEMBRETE,
            os_row,
            oficina_nome="Oficina Top",
        )
        assert result["2"] == "60"

    def test_lembrete_dias_90_returns_90(self):
        """When dias=90, variable '2' must be '90'."""
        os_row = _make_os_row(veiculo_descricao="Celta 2012")
        os_row.dias = 90
        result = build_vars(
            TEMPLATE_LEMBRETE,
            os_row,
            oficina_nome="Oficina Top",
        )
        assert result["2"] == "90"


# ---------------------------------------------------------------------------
# TestBuildVarsUnknownTemplate
# ---------------------------------------------------------------------------


class TestBuildVarsUnknownTemplate:
    """build_vars must raise ValueError for unknown template names."""

    def test_unknown_template_raises_value_error(self):
        """Passing an unknown template string must raise ValueError."""
        os_row = _make_os_row()
        with pytest.raises(ValueError):
            build_vars(
                "template_inexistente",
                os_row,
                oficina_nome="Oficina X",
            )

    def test_empty_template_raises_value_error(self):
        """Passing an empty string as template must raise ValueError."""
        os_row = _make_os_row()
        with pytest.raises(ValueError):
            build_vars(
                "",
                os_row,
                oficina_nome="Oficina X",
            )
