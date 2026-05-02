"""Failing tests for src.mecaniko.os.ai.

These tests are RED by design. The AI module (src.mecaniko.os.ai) does not
exist yet.  Every test will fail with ModuleNotFoundError until the
implementer creates that module.

All external API calls (OpenAI Whisper + Anthropic Claude) are mocked —
no real network calls are made.
"""

from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from mecaniko.os.ai import (  # noqa: F401 — fails until implemented
    gerar_descricao,
    transcrever_voz,
)
from mecaniko.os.models import TipoServico

# ---------------------------------------------------------------------------
# TestTranscreverVoz
# ---------------------------------------------------------------------------


class TestTranscreverVoz:
    """Tests for transcrever_voz(file_path: str) -> str."""

    @pytest.mark.fast
    async def test_transcrever_voz_returns_string(self):
        """transcrever_voz must return a non-empty string when the Whisper API succeeds."""
        mock_transcription = MagicMock()
        mock_transcription.text = "Freios com barulho, pastilhas precisam ser trocadas."

        mock_transcriptions = AsyncMock()
        mock_transcriptions.create = AsyncMock(return_value=mock_transcription)

        mock_audio = MagicMock()
        mock_audio.transcriptions = mock_transcriptions

        mock_client = MagicMock()
        mock_client.audio = mock_audio

        with patch("mecaniko.os.ai.openai.AsyncOpenAI", return_value=mock_client):
            result = await transcrever_voz("/tmp/audio.ogg")

        assert isinstance(result, str)
        assert len(result) > 0

    @pytest.mark.fast
    async def test_transcrever_voz_calls_whisper_api(self):
        """transcrever_voz must call client.audio.transcriptions.create with model='whisper-1'
        and the supplied file path."""
        file_path = "/tmp/os_audio.ogg"

        mock_transcription = MagicMock()
        mock_transcription.text = "Troca de óleo necessária."

        mock_transcriptions = AsyncMock()
        mock_transcriptions.create = AsyncMock(return_value=mock_transcription)

        mock_audio = MagicMock()
        mock_audio.transcriptions = mock_transcriptions

        mock_client = MagicMock()
        mock_client.audio = mock_audio

        with patch("mecaniko.os.ai.openai.AsyncOpenAI", return_value=mock_client):
            await transcrever_voz(file_path)

        mock_transcriptions.create.assert_called_once()
        call_kwargs = mock_transcriptions.create.call_args.kwargs

        assert call_kwargs.get("model") == "whisper-1", (
            "Whisper API must be called with model='whisper-1'"
        )
        # The file path must appear in the call (either as a direct value or open file handle)
        all_values = list(mock_transcriptions.create.call_args.args) + list(call_kwargs.values())
        assert any(file_path in str(v) for v in all_values), (
            f"Expected file path '{file_path}' to appear in transcriptions.create call"
        )

    @pytest.mark.fast
    async def test_transcrever_voz_raises_on_empty_path(self):
        """transcrever_voz called with an empty string path must raise ValueError."""
        with pytest.raises(ValueError):
            await transcrever_voz("")


# ---------------------------------------------------------------------------
# TestGerarDescricao
# ---------------------------------------------------------------------------


class TestGerarDescricao:
    """Tests for gerar_descricao(transcript: str) -> tuple[TipoServico, str]."""

    @pytest.mark.fast
    async def test_gerar_descricao_returns_tipo_and_descricao(self):
        """When Claude returns valid JSON with tipo_servico='freios', gerar_descricao must
        return (TipoServico.FREIOS, <descricao string>)."""
        import json

        raw_json = json.dumps(
            {"tipo_servico": "freios", "descricao": "Pastilhas desgastadas no eixo dianteiro."}
        )

        mock_message = MagicMock()
        mock_message.content = raw_json

        mock_llm = MagicMock()
        mock_llm.invoke = MagicMock(return_value=mock_message)

        with patch("mecaniko.os.ai.ChatAnthropic", return_value=mock_llm):
            tipo, descricao = await gerar_descricao(
                "Freios com barulho, pastilhas precisam ser trocadas."
            )

        assert tipo == TipoServico.FREIOS
        assert "Pastilhas desgastadas" in descricao

    @pytest.mark.fast
    async def test_gerar_descricao_defaults_to_outros_on_unknown_tipo(self):
        """When Claude returns an unrecognised tipo_servico value, tipo must default to
        TipoServico.OUTROS instead of raising an exception."""
        import json

        raw_json = json.dumps(
            {"tipo_servico": "unknown_value", "descricao": "Serviço não classificado."}
        )

        mock_message = MagicMock()
        mock_message.content = raw_json

        mock_llm = MagicMock()
        mock_llm.invoke = MagicMock(return_value=mock_message)

        with patch("mecaniko.os.ai.ChatAnthropic", return_value=mock_llm):
            tipo, descricao = await gerar_descricao("Algum problema no carro.")

        assert tipo == TipoServico.OUTROS

    @pytest.mark.fast
    async def test_gerar_descricao_raises_on_empty_transcript(self):
        """gerar_descricao called with an empty transcript string must raise ValueError."""
        with pytest.raises(ValueError):
            await gerar_descricao("")
