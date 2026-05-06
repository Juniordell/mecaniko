"""Mecanizou parts quotation client stub — returns hardcoded results."""

import logging
from decimal import Decimal

from mecaniko.os.models import CotacaoResult

logger = logging.getLogger(__name__)


class MecanizouStub:
    async def buscar(self, query: str, **_ignored) -> list[CotacaoResult]:
        logger.info("Mecanizou [stub] buscar query=%s", query)
        return [
            CotacaoResult(
                supplier_name="AutoPeças BR",
                part_description=f"{query} 1L sintético",
                part_number="FO-5W30-1L",
                price=Decimal("45.00"),
                availability="em_estoque",
            ),
            CotacaoResult(
                supplier_name="PecasFácil",
                part_description=f"{query} 2L convencional",
                part_number="FO-5W30-2L",
                price=Decimal("38.50"),
                availability="em_estoque",
            ),
            CotacaoResult(
                supplier_name="DistribuidoraNacional",
                part_description=f"original {query} 1L",
                part_number="FO-ORI-1L",
                price=Decimal("62.90"),
                availability="sob_encomenda",
            ),
        ]


def make_mecanizou_client(settings) -> MecanizouStub:
    return MecanizouStub()
