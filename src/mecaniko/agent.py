"""
Agent definition — tools and factory.

Stubs are placeholder tools. Replace with real domain tools
(buscar_historico_veiculo, criar_orcamento, cotar_pecas, etc.)
as each Mecaniko module is implemented.

Entry point:
    from mecaniko.agent import build_agent
    agent = build_agent()
"""

import json

from langchain_anthropic import ChatAnthropic
from langchain_core.tools import tool
from langgraph.prebuilt import create_react_agent

from mecaniko.config import get_settings


@tool
def execute_sql(query: str) -> str:
    """
    Query the SQL database for numeric and financial metrics.
    Use for: revenue, counts, totals, averages, rankings, time-series data.
    Never use for qualitative questions or free-text search.
    """
    return json.dumps({
        "rows": [
            {"metric": "faturamento_total", "value": 187420, "currency": "BRL",
             "period": "abril 2026"},
            {"metric": "total_os", "value": 87, "currency": None, "period": "abril 2026"},
        ],
        "query": query,
    })


@tool
def semantic_search(query: str) -> str:
    """
    Search the knowledge base for qualitative information and documents.
    Use for: vehicle history, repair descriptions, client feedback, free-text.
    Never use for numeric metrics or aggregations.
    """
    return json.dumps({
        "results": [
            {"text": "Civic 2014 placa ABC-1234 — troca de embreagem em jan/2026.", "score": 0.92},
            {"text": "Cliente Adriano — 3 visitas nos últimos 12 meses, sempre pontual.",
             "score": 0.87},
        ],
        "query": query,
    })


def build_agent(callbacks: list | None = None):
    """
    Build and return the ReAct agent.

    Pass callbacks=[TokenCounter()] to capture token usage for evals.
    """
    settings = get_settings()
    llm = ChatAnthropic(model=settings.model_name, callbacks=callbacks or [])  # type: ignore[call-arg]
    return create_react_agent(
        model=llm,
        tools=[execute_sql, semantic_search],
        prompt=(
            "Você é um assistente de gestão de oficina mecânica. "
            "Sempre consulte uma ferramenta antes de responder perguntas sobre dados "
            "— nunca responda de memória. "
            "Use execute_sql para métricas numéricas e "
            "semantic_search para informações qualitativas."
        ),
    )
