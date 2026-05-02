"""NFS-e client stub — logs emission without calling a real provider."""

import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal

logger = logging.getLogger(__name__)


@dataclass
class NFSeResult:
    numero_protocolo: str
    pdf_url: str | None
    emitida_em: datetime


class LoggingNFSeClient:
    def emitir(
        self,
        *,
        os_numero: str,
        cnpj_prestador: str | None,
        valor: Decimal,
        descricao: str,
        tomador_nome: str,
        tomador_doc: str | None = None,
    ) -> NFSeResult:
        logger.info("NFS-e [stub] os=%s valor=%s", os_numero, valor)
        return NFSeResult(
            numero_protocolo=f"NFSE-{os_numero}",
            pdf_url=None,
            emitida_em=datetime.now(timezone.utc),
        )


def make_nfse_client(settings) -> LoggingNFSeClient:
    return LoggingNFSeClient()
