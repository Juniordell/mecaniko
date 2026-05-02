"""Pix EMV BR Code payload builder and QR code generator."""

import base64
import io
from decimal import Decimal

import qrcode


def _tlv(tag: str, value: str) -> str:
    length = f"{len(value):02d}"
    return tag + length + value


def _crc16(data: str) -> int:
    crc = 0xFFFF
    for char in data:
        crc ^= ord(char) << 8
        for _ in range(8):
            if crc & 0x8000:
                crc = (crc << 1) ^ 0x1021
            else:
                crc <<= 1
            crc &= 0xFFFF
    return crc


def build_pix_payload(
    *,
    pix_key: str,
    valor: Decimal,
    nome_beneficiario: str,
    cidade: str,
    referencia: str,
) -> str:
    payload_format = _tlv("00", "01")
    merchant_account = _tlv("00", "br.gov.bcb.pix") + _tlv("01", pix_key)
    merchant_account_info = _tlv("26", merchant_account)
    merchant_category = _tlv("52", "0000")
    currency = _tlv("53", "986")
    amount = _tlv("54", f"{valor:.2f}")
    country = _tlv("58", "BR")
    name = _tlv("59", nome_beneficiario[:25])
    city = _tlv("60", cidade[:15])
    additional = _tlv("62", _tlv("05", referencia[:25]))

    payload = (
        payload_format
        + merchant_account_info
        + merchant_category
        + currency
        + amount
        + country
        + name
        + city
        + additional
        + "6304"
    )

    crc = _crc16(payload)
    return payload + f"{crc:04X}"


def build_pix_qr(payload: str) -> str:
    img = qrcode.make(payload)
    buf = io.BytesIO()
    img.save(buf)
    return base64.b64encode(buf.getvalue()).decode()
