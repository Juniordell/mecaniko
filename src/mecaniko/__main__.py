"""
CLI entry point.

Usage:
    python -m mecaniko "Qual é o faturamento do mês?"
    uv run python -m mecaniko "Histórico do Civic placa ABC-1234"
"""

import logging
import sys

logging.basicConfig(level=logging.WARNING)


def main() -> None:
    question = " ".join(sys.argv[1:]).strip()
    if not question:
        print('Uso: python -m mecaniko "sua pergunta aqui"')
        sys.exit(1)

    from mecaniko.agent import build_agent
    from mecaniko.guardrails.retry import validated_invoke

    print(f"\nPergunta: {question}")
    print("Processando...\n")

    agent = build_agent()
    output, trace = validated_invoke(agent=agent, question=question)

    print(f"Resposta:    {output.answer}")
    print(f"Confiança:   {output.confidence:.0%}")
    print(f"Fontes:      {', '.join(output.sources) or 'nenhuma'}")
    print(f"Latência:    {trace.latency_ms:.0f}ms")


if __name__ == "__main__":
    main()
