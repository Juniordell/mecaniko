<div align="center">

# mecaniko

**O sistema operacional da oficina mecânica independente.**

Built with Claude Code · FastAPI · LangChain · Next.js · Pydantic

</div>

---

Mecaniko é um SaaS vertical para oficinas mecânicas independentes no Brasil. O dono trabalha 12 horas por dia, conhece o motor pelo som, diagnostica o carro com as mãos. O problema é tudo que fica entre ele e o trabalho: o caderno que some, a planilha que ninguém atualiza, o revendedor que vendeu um sistema em 2009 e nunca mais voltou. O Mecaniko foi feito para tirar isso tudo do caminho.

---

## O produto

Onze módulos integrados que transformam uma operação fragmentada em um negócio gerenciável:

| Módulo | O que entrega | Status |
|--------|--------------|--------|
| **OS Digital** | Foto + voz → orçamento estruturado → aprovação pelo WhatsApp → assinatura digital. Kanban (Workflow) ou lista, com colunas que rolam independentemente. | ✅ |
| **Cliente & Veículo** | Histórico completo por placa, rastreamento de retorno em 90 dias | ✅ |
| **Cotação de Peças** | Claude Sonnet com web search (Anthropic built-in) consulta sites brasileiros e devolve 3-5 ofertas reais com preço/loja. Pedido pelo WhatsApp ao fornecedor cadastrado, ou wa.me link pré-preenchido para envio manual. | ✅ |
| **Pix + NFS-e** | Pix dinâmico por OS + cliente Focus NFe pronto (ativação por env var quando 1º cliente pagante chegar). Cobertura: 1.400+ municípios | ✅ código / 🟡 trial |
| **WhatsApp Automático** | Templates aprovados em todos os eventos do ciclo de vida da OS + pedidos a fornecedores. Twilio sandbox em dev, produção quando o sender for aprovado pelo Meta. | ✅ |
| **Pedidos a Fornecedores** | Página `/pedidos` com tabs Abertos/Histórico, status em tempo real, ordem de compra imprimível em PDF (HTML + browser) | ✅ |
| **Dashboard** | KPIs: faturamento mês/anterior, ticket médio, taxa de retorno, pipeline OS, serviços do mês, próximos retornos | ✅ |
| **Estoque** | Cadastro de peças com SKU/marca/categoria, alerta de estoque baixo, ajuste rápido +/- direto na lista, valor de compra/venda. | ✅ |
| **Agenda** | Calendário semanal (Seg-Sáb, 7-20h) clicável para criar agendamento, atribuição de mecânico, status (agendado/confirmado/concluído/cancelado/faltou). | ✅ |
| **Usuários e papéis** | Multi-user por oficina com 4 papéis (admin/gerente/recepção/mecânico). Sidebar role-gated, /api/users admin-only, regenerar chave por usuário. | ✅ |
| **Atividade (audit log)** | Registro imutável de OS criada/iniciada/concluída/paga/cancelada e usuário criado/alterado/removido. Visualização admin-only em Configurações > Atividade. | ✅ |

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

# Core
ANTHROPIC_API_KEY=sk-ant-...                      # cotação LLM + agente
MODEL_NAME=claude-sonnet-4-6
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/mecaniko
FRONTEND_URL=http://localhost:3000                # comma-separated em prod

# Twilio (WhatsApp) — sandbox por padrão
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886        # sender aprovado em prod

# Focus NFe — dormente até o trial ser ativado
FOCUS_NFE_TOKEN=                                  # vazio = stub log-only
FOCUS_NFE_SANDBOX=true                            # false em produção

# Storage
STORAGE_PATH=./uploads                            # servido em /uploads/*

# Sentry (opcional)
SENTRY_DSN=
```

### Migrations

Migrations rodam automaticamente no deploy via `docker-entrypoint.sh`
(`uv run alembic upgrade head`). Local: `uv run alembic upgrade head`.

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

**v0.1 — Infraestrutura ✅**
- Agente ReAct com guardrails, observabilidade e evals
- API FastAPI com streaming SSE
- Pipeline CI com lint, tipos, testes e cobertura ≥ 80%

**v0.2 — OS Digital ✅**
- Criação de OS com foto + voz (Whisper)
- Geração de orçamento via Claude
- Link de aprovação por WhatsApp
- Vista kanban (Workflow) com colunas independentes

**v0.3 — Dashboard + Pix ✅**
- KPIs em tempo real (faturamento, ticket médio, retorno, pipeline)
- Pix dinâmico por OS
- Bar chart de faturamento últimos 14 dias

**v0.4 — Cotação + Fornecedores ✅**
- Cotação via LLM com web search (Claude Sonnet built-in)
- CRUD de fornecedores
- Pedido híbrido: WhatsApp automático para cadastrados ou wa.me manual
- Página central de pedidos com tabs Abertos/Histórico
- Ordem de compra imprimível (HTML + browser print)

**v0.5 — NFSe + Configurações ✅ (NFSe dormente)**
- Cliente Focus NFe completo, ativação por env var
- Aba Integrações com cards profissionais
- Test endpoints (WhatsApp e NFSe homologação)
- Aba Fornecedores no painel de configurações

**v0.6 — Próximas peças**
- Tela "Pedidos abertos" com filtro avançado
- Vista de impressão para OS (orçamento) e recibo de pagamento
- Pipeline staging no Railway antes de prod
- Integração WhatsApp Business produção (sender aprovado pelo Meta)

---

<div align="center">

Mecaniko · Porto Alegre RS · mecaniko.com.br · Fundado por Nelson Dell

</div>
