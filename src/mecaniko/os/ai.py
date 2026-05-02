import json

from mecaniko.os.models import TipoServico

_TIPOS = [e.value for e in TipoServico]

_PROMPT = (
    "Você é um assistente de mecânica. Analise a transcrição e retorne um JSON:\n"
    "- tipo_servico: um dos valores {tipos}\n"
    "- descricao: descrição objetiva e estruturada do serviço a ser realizado\n\n"
    "Transcrição: {transcript}\n\n"
    "Retorne apenas o JSON, sem texto adicional."
)


def __getattr__(name: str):
    # Lazy-load heavy AI packages so module import never blocks on slow filesystems.
    # Tests patch "mecaniko.os.ai.openai.AsyncOpenAI" and
    # "mecaniko.os.ai.ChatAnthropic" — this keeps both working.
    if name == "openai":
        import openai as _mod
        globals()["openai"] = _mod
        return _mod
    if name == "ChatAnthropic":
        from langchain_anthropic import ChatAnthropic as _ChatAnthropic
        globals()["ChatAnthropic"] = _ChatAnthropic
        return _ChatAnthropic
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


async def transcrever_voz(file_path: str) -> str:
    """Transcribe a voice memo using OpenAI Whisper."""
    if not file_path:
        raise ValueError("file_path must not be empty")
    import openai as _openai
    client = _openai.AsyncOpenAI()
    transcription = await client.audio.transcriptions.create(  # type: ignore[call-overload]
        model="whisper-1",
        file=file_path,
    )
    return transcription.text


async def gerar_descricao(transcript: str) -> tuple[TipoServico, str]:
    """Generate a structured service description from a voice transcript using Claude."""
    if not transcript:
        raise ValueError("transcript must not be empty")
    from langchain_anthropic import ChatAnthropic as _ChatAnthropic
    llm = _ChatAnthropic(model="claude-haiku-4-5-20251001")  # type: ignore[call-arg]
    message = llm.invoke(_PROMPT.format(tipos=_TIPOS, transcript=transcript))
    try:
        data = json.loads(str(message.content))
        tipo_raw = data.get("tipo_servico", "outros")
        try:
            tipo = TipoServico(tipo_raw)
        except ValueError:
            tipo = TipoServico.OUTROS
        descricao = data.get("descricao", "")
    except (json.JSONDecodeError, AttributeError):
        tipo = TipoServico.OUTROS
        descricao = str(message.content) if message else ""
    return tipo, descricao
