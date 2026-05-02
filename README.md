<div align="center">

# mecaniko

**O sistema operacional da oficina mecânica independente.**

Built with Claude Code · FastAPI · LangChain · Next.js · Pydantic

</div>

---

Mecaniko é um SaaS vertical para oficinas mecânicas independentes no Brasil. O dono trabalha 12 horas por dia, conhece o motor pelo som, diagnostica o carro com as mãos. O problema é tudo que fica entre ele e o trabalho: o caderno que some, a planilha que ninguém atualiza, o revendedor que vendeu um sistema em 2009 e nunca mais voltou. O Mecaniko foi feito para tirar isso tudo do caminho.

---

## O produto

Seis módulos integrados que transformam uma operação fragmentada em um negócio gerenciável:

| Módulo | O que entrega |
|--------|--------------|
| **OS Digital** | Foto + voz → orçamento estruturado → aprovação pelo WhatsApp → assinatura digital |
| **Cliente & Veículo** | Histórico completo por placa, rastreamento de retorno em 90 dias |
| **Cotação de Peças** | Integração Mecanizou → 3+ fornecedores → pedido em 1 clique |
| **Pix + NFS-e** | Pix dinâmico por OS + confirmação via webhook + emissão automática de nota |
| **WhatsApp Automático** | Templates aprovados em todos os eventos do ciclo de vida da OS |
| **Dashboard** | 5 KPIs: faturamento, ticket médio, retorno 90 dias, top mecânico, tempo parado |

---

## Stack

```
Frontend    Next.js 15 · React 19 · Tailwind CSS 3 · TypeScript · PWA
Backend     FastAPI 0.111 · Python 3.11 · Pydantic v2 · LangChain 0.3 · LangGraph 0.2
AI          Claude Sonnet 4.6 (raciocínio) · Claude Haiku 4.5 (classificação) · Whisper (voz)
Infra       PostgreSQL · uv · GitHub Actions CI
```

---

## Desenvolvimento

**Pré-requisitos:** Python 3.11+, [uv](https://docs.astral.sh/uv/), [Claude Code](https://claude.ai/code), Node.js 20+

```bash
# Backend
uv sync --dev
uv run uvicorn src.mecaniko.api.main:app --reload --port 8000

# Frontend
cd frontend && npm install && npm run dev   # http://localhost:3000

# Testes
uv run pytest --tb=short                    # unitários
uv run pytest evals/ -m fast               # evals comportamentais (sem API real)
uv run pytest evals/ -m llm               # evals com API real (antes de release)
```

---

## Variáveis de ambiente

```bash
# .env — copie de .env.example
ANTHROPIC_API_KEY=sk-ant-...
MODEL_NAME=claude-sonnet-4-6
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mecaniko
```

---

## Metodologia

Todo feature segue 5 fases — nenhuma pode ser pulada:

```
/brainstorm   Problema e modelo mental completo        (Opus)
/define       Requisitos com Clarity Score ≥ 12/15    (Opus)
/design       Arquitetura + manifesto de arquivos      (Opus)
/build        TDD via subagentes isolados              (Sonnet)
/ship         Verificação + lições arquivadas          (Sonnet)
```

---

## Estrutura do projeto

```
mecaniko/
├── context/                    ← brand book e documento estratégico (fontes da verdade)
├── spec/                       ← documentação SDD por fase
├── tasks/lessons.md            ← lições aprendidas (atualizado automaticamente)
├── src/mecaniko/
│   ├── __init__.py
│   ├── agent.py                ← ferramentas e fábrica do agente ReAct
│   ├── config.py               ← configurações via pydantic-settings
│   ├── models.py               ← contratos Pydantic de I/O
│   ├── api/                    ← FastAPI (main.py, routes/, schemas.py)
│   ├── guardrails/             ← validated_invoke(), validators, GuardrailError
│   └── observability/          ← AgentTracer, AgentTrace, AgentStep
├── frontend/                   ← Next.js PWA
├── evals/                      ← testes comportamentais do agente
├── tests/                      ← testes unitários
└── pyproject.toml
```

---

## Guardrails

Todo invocação de agente passa por `validated_invoke()` — nunca chame `agent.invoke()` diretamente:

```python
from src.mecaniko.guardrails.retry import validated_invoke

output, trace = validated_invoke(
    agent=agent,
    question="Qual é o faturamento do mês?",
)
# output.answer     : resposta validada
# trace.tools_called: ["execute_sql"]
# trace.hallucinated: False
```

Três validadores semânticos rodam após cada resposta: `ConfidenceValidator` (confiança ≥ 0.7), `SourceValidator` (agente consultou uma fonte), `ToolRoutingValidator` (ferramenta certa para o tipo de pergunta). Em caso de falha, backoff exponencial e nova tentativa, até 3x. Depois: `GuardrailError`.

---

## Observabilidade

```python
with AgentTracer(question=question) as tracer:
    result = agent.invoke({"messages": [("user", question)]})
    tracer.set_output(answer, confidence=0.95)

trace = tracer.trace
print(trace.tools_called)   # ["execute_sql"]
print(trace.latency_ms)     # 1240.5
print(trace.hallucinated)   # False
```

---

## Roadmap

**v0.1 — Infraestrutura (atual)**
- Agente ReAct com guardrails, observabilidade e evals
- API FastAPI com streaming SSE
- Pipeline CI com lint, tipos, testes e cobertura ≥ 80%

**v0.2 — OS Digital**
- Criação de OS com foto + voz (Whisper)
- Geração de orçamento via Claude
- Link de aprovação por WhatsApp

**v0.3 — Dashboard + Pix**
- 5 KPIs em tempo real
- Pix dinâmico por OS
- Confirmação via webhook

---

<div align="center">

Mecaniko · Porto Alegre RS · mecaniko.com.br · Fundado por Nelson Dell

</div>
