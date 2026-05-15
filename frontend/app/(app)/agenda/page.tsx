'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  criarAgendamento,
  atualizarAgendamento,
  deletarAgendamento,
} from '@/lib/api'
import { useAgenda, mutateAgenda, useMecanicos } from '@/lib/cache'
import { Icon, fmtPhone, fmtDateBR } from '@/components/primitives/Design'
import { Modal } from '@/components/primitives/Modal'
import { Button } from '@/components/primitives/Button'
import { useConfirm } from '@/components/primitives/Confirm'
import { FormField } from '@/components/primitives/FormField'
import { LoadingDots } from '@/components/primitives/Spinner'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import type { Agendamento, AgendamentoStatus } from '@/lib/types'

const STATUS_LABEL: Record<AgendamentoStatus, string> = {
  agendado: 'Agendado',
  confirmado: 'Confirmado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  faltou: 'Faltou',
}

const STATUS_COLOR: Record<AgendamentoStatus, string> = {
  agendado: 'var(--blue)',
  confirmado: 'var(--green)',
  concluido: 'var(--ink-7)',
  cancelado: 'var(--red)',
  faltou: 'var(--orange)',
}

const HOUR_START = 7
const HOUR_END = 20
const HOURS = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i)

/** Adaptive row height. On a tall viewport the grid fills the available
 * space (cap 72px so individual hour slots stay clickable); on a short
 * viewport it shrinks down to the 48px floor (the original constant) and
 * the page becomes scrollable. */
function computeHourHeight(): number {
  if (typeof window === 'undefined') return 48
  // Reserve for topbar (52px) + page-header (~80px) + bottom padding (~24px)
  const reserved = 200
  const target = Math.floor((window.innerHeight - reserved) / HOURS.length)
  return Math.min(72, Math.max(48, target))
}
const DIAS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function startOfWeek(d: Date): Date {
  // Brazilian convention: week starts Sunday, but we render Monday-Saturday
  // (skip Sunday since most shops are closed). Compute Monday of this week.
  const date = new Date(d)
  date.setHours(0, 0, 0, 0)
  const day = date.getDay() // 0 = Sun
  const diff = day === 0 ? -6 : 1 - day // shift to Monday
  date.setDate(date.getDate() + diff)
  return date
}

function addDays(d: Date, n: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

function fmtTime(d: Date) {
  return fmtDateBR(d, 'time')
}

function isoLocal(d: Date) {
  // datetime-local needs YYYY-MM-DDTHH:MM, no timezone
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function AgendaPage() {
  const confirm = useConfirm()
  const [weekAnchor, setWeekAnchor] = useState(() => startOfWeek(new Date()))
  // HOUR_HEIGHT is dynamic so the calendar fills the viewport without a
  // big whitespace strip on tall screens.
  const [HOUR_HEIGHT, setHourHeight] = useState(48)
  useEffect(() => {
    const update = () => setHourHeight(computeHourHeight())
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  const weekDays = useMemo(
    () => Array.from({ length: 6 }, (_, i) => addDays(weekAnchor, i)),
    [weekAnchor],
  )
  const weekEnd = useMemo(() => addDays(weekAnchor, 6), [weekAnchor])

  // Mobile single-day view — independent anchor since it changes per day,
  // not per week. Defaults to today.
  const [mobileDay, setMobileDay] = useState(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  })

  // Fetch always covers a 9-day window: the week + 3 days on either side
  // of today, so the mobile picker can swipe forward without refetching.
  const fetchFrom = useMemo(() => {
    const a = new Date(Math.min(weekAnchor.getTime(), addDays(mobileDay, -2).getTime()))
    return a
  }, [weekAnchor, mobileDay])
  const fetchTo = useMemo(() => {
    const a = new Date(Math.max(weekEnd.getTime(), addDays(mobileDay, 4).getTime()))
    return a
  }, [weekEnd, mobileDay])

  const { data: agendamentos = [], isLoading } = useAgenda({
    from: fetchFrom,
    to: fetchTo,
  })

  const [editing, setEditing] = useState<Agendamento | 'new' | null>(null)
  const [defaultStart, setDefaultStart] = useState<Date | null>(null)
  const [error, setError] = useState<string | null>(null)

  const goToday = () => {
    setWeekAnchor(startOfWeek(new Date()))
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    setMobileDay(d)
  }
  const prevWeek = () => setWeekAnchor((w) => addDays(w, -7))
  const nextWeek = () => setWeekAnchor((w) => addDays(w, 7))
  const prevDay = () => setMobileDay((d) => addDays(d, -1))
  const nextDay = () => setMobileDay((d) => addDays(d, 1))

  const itemsForDay = (d: Date) => {
    const dayStart = new Date(d)
    dayStart.setHours(0, 0, 0, 0)
    const dayEnd = addDays(dayStart, 1)
    return agendamentos.filter((a) => {
      const t = new Date(a.data_inicio)
      return t >= dayStart && t < dayEnd
    })
  }

  const handleSlotClick = (day: Date, hour: number) => {
    const slot = new Date(day)
    slot.setHours(hour, 0, 0, 0)
    setDefaultStart(slot)
    setEditing('new')
  }

  const handleDelete = async (a: Agendamento) => {
    const ok = await confirm({
      title: 'Apagar agendamento',
      message: `Tem certeza que quer apagar "${a.titulo}"? Essa ação não pode ser desfeita.`,
      confirmLabel: 'Apagar',
      variant: 'danger',
    })
    if (!ok) return
    try {
      await deletarAgendamento(a.id)
      void mutateAgenda()
      setEditing(null)
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    }
  }

  return (
    <div className="content" style={{ maxWidth: 1280 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Agenda</h1>
          <p className="page-sub hidden md:block">
            Semana de {fmtDateBR(weekAnchor)} a {fmtDateBR(addDays(weekAnchor, 5))}
            {agendamentos.length > 0 && ` · ${agendamentos.length} agendamento${agendamentos.length === 1 ? '' : 's'}`}
          </p>
          <p className="page-sub md:hidden">
            {agendamentos.length === 0
              ? 'Nada agendado'
              : `${agendamentos.length} agendamento${agendamentos.length === 1 ? '' : 's'} esta semana`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Desktop: navegação por semana */}
          <div className="seg hidden md:inline-flex">
            <button onClick={prevWeek} aria-label="Semana anterior">‹</button>
            <button onClick={goToday}>Hoje</button>
            <button onClick={nextWeek} aria-label="Próxima semana">›</button>
          </div>
          <button
            onClick={() => { setDefaultStart(null); setEditing('new') }}
            className="btn btn--primary btn--sm"
          >
            {Icon.plus(12)} Novo
          </button>
        </div>
      </div>

      {error && <p className="text-body text-red mb-4" role="alert" aria-live="polite">Erro: {error}</p>}

      {/* Week grid — desktop only (≥ md) */}
      <div
        className="bg-surface border border-line rounded-mk-lg overflow-hidden hidden md:grid"
        style={{ gridTemplateColumns: '50px repeat(6, 1fr)' }}
      >
        {/* header row */}
        <div style={{ borderBottom: '1px solid var(--line)', borderRight: '1px solid var(--line-soft)' }} />
        {weekDays.map((d, i) => {
          const isToday = d.toDateString() === new Date().toDateString()
          return (
            <div
              key={i}
              style={{
                padding: '10px 10px 8px',
                textAlign: 'center',
                borderBottom: '1px solid var(--line)',
                borderRight: i < 5 ? '1px solid var(--line-soft)' : undefined,
                background: 'var(--surface-2)',
                position: 'relative',
              }}
            >
              <div className="text-micro text-ink-7 font-semibold uppercase tracking-wider">
                {DIAS_PT[d.getDay()]}
              </div>
              <div
                className={
                  'num text-h3 font-bold mt-0.5 inline-flex items-center justify-center ' +
                  (isToday
                    ? 'text-white bg-ink-12 rounded-full w-7 h-7 leading-none'
                    : 'text-ink-12')
                }
                style={isToday ? { fontSize: 13.5 } : undefined}
              >
                {d.getDate()}
              </div>
            </div>
          )
        })}

        {/* body: hour rows × day columns */}
        {/* hour labels column */}
        <div style={{ borderRight: '1px solid var(--line-soft)' }}>
          {HOURS.map((h) => (
            <div
              key={h}
              className="num text-meta text-ink-7 text-right pr-1 pt-0.5 border-b border-line-soft"
              style={{ height: HOUR_HEIGHT }}
            >
              {String(h).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* day columns */}
        {weekDays.map((d, di) => (
          <DayColumn
            key={di}
            day={d}
            items={itemsForDay(d)}
            onSlotClick={handleSlotClick}
            onItemClick={(a) => setEditing(a)}
            isLast={di === 5}
            hourHeight={HOUR_HEIGHT}
          />
        ))}
      </div>

      {/* Single-day grid — mobile only (< md) */}
      <div className="md:hidden bg-surface border border-line rounded-mk-lg overflow-hidden">
        {/* mobile day picker */}
        <div className="flex items-center justify-between p-2 border-b border-line bg-surface-2">
          <button
            onClick={prevDay}
            className="icon-btn"
            aria-label="Dia anterior"
          >
            ‹
          </button>
          <div className="text-center">
            <div className="text-micro text-ink-7 font-semibold uppercase tracking-wider">
              {DIAS_PT[mobileDay.getDay()]}
            </div>
            <div className="num text-section font-bold text-ink-12">
              {fmtDateBR(mobileDay)}
            </div>
          </div>
          <button
            onClick={nextDay}
            className="icon-btn"
            aria-label="Próximo dia"
          >
            ›
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '50px 1fr' }}>
          <div style={{ borderRight: '1px solid var(--line-soft)' }}>
            {HOURS.map((h) => (
              <div
                key={h}
                className="num text-meta text-ink-7 text-right pr-1 pt-0.5 border-b border-line-soft"
                style={{ height: HOUR_HEIGHT }}
              >
                {String(h).padStart(2, '0')}:00
              </div>
            ))}
          </div>
          <DayColumn
            day={mobileDay}
            items={itemsForDay(mobileDay)}
            onSlotClick={handleSlotClick}
            onItemClick={(a) => setEditing(a)}
            isLast
            mobile
            hourHeight={HOUR_HEIGHT}
          />
        </div>
      </div>

      {isLoading && (
        <p className="text-caption text-ink-7 mt-3 text-center inline-flex items-center justify-center gap-2 w-full">
          <LoadingDots />
          <span>Carregando agenda</span>
        </p>
      )}

      {!isLoading && agendamentos.length === 0 && (
        <div className="mt-4">
          <EmptyState
            icon={EmptyIcon.calendar}
            title="Sem agendamentos esta semana"
            description="Clique em qualquer horário do calendário pra criar um agendamento — ou use o botão Novo no topo."
            action={
              <button
                onClick={() => { setDefaultStart(null); setEditing('new') }}
                className="btn btn--primary btn--sm"
              >
                {Icon.plus(12)} Novo agendamento
              </button>
            }
          />
        </div>
      )}

      {editing && (
        <AgendamentoModal
          editing={editing === 'new' ? null : editing}
          defaultStart={editing === 'new' ? defaultStart : null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            void mutateAgenda()
            setEditing(null)
          }}
          onDelete={editing !== 'new' ? () => handleDelete(editing) : undefined}
        />
      )}
    </div>
  )
}

function DayColumn({
  day,
  items,
  onSlotClick,
  onItemClick,
  isLast,
  mobile,
  hourHeight,
}: {
  day: Date
  items: Agendamento[]
  onSlotClick: (day: Date, hour: number) => void
  onItemClick: (a: Agendamento) => void
  isLast: boolean
  mobile?: boolean
  hourHeight: number
}) {
  const HOUR_HEIGHT = hourHeight
  const isToday = day.toDateString() === new Date().toDateString()
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const nowTop = ((nowMin - HOUR_START * 60) / 60) * HOUR_HEIGHT
  const nowVisible = isToday && nowMin >= HOUR_START * 60 && nowMin < HOUR_END * 60

  return (
    <div
      style={{
        position: 'relative',
        borderRight: !isLast ? '1px solid var(--line-soft)' : undefined,
        background: isToday ? 'rgba(229,185,53,0.04)' : undefined,
      }}
    >
      {HOURS.map((h) => {
        const slotLabel = `Criar agendamento ${DIAS_PT[day.getDay()]} ${day.getDate()}/${String(day.getMonth() + 1).padStart(2, '0')} às ${String(h).padStart(2, '0')}:00`
        return (
          <button
            key={h}
            onClick={() => onSlotClick(day, h)}
            aria-label={slotLabel}
            className="agenda-slot"
            style={{
              height: HOUR_HEIGHT,
              borderBottom: '1px solid var(--line-soft)',
            }}
            title={`Criar às ${String(h).padStart(2, '0')}:00`}
          />
        )
      })}
      {nowVisible && (
        <div className="agenda-now" style={{ top: nowTop }} aria-hidden />
      )}
      {items.map((a) => {
        const start = new Date(a.data_inicio)
        const startMin = start.getHours() * 60 + start.getMinutes()
        const top = ((startMin - HOUR_START * 60) / 60) * HOUR_HEIGHT
        const heightPx = (a.duracao_minutos / 60) * HOUR_HEIGHT
        if (top < 0 || top > (HOUR_END - HOUR_START) * HOUR_HEIGHT) return null
        const color = STATUS_COLOR[a.status as AgendamentoStatus] ?? 'var(--blue)'
        return (
          <button
            key={a.id}
            onClick={(e) => { e.stopPropagation(); onItemClick(a) }}
            style={{
              position: 'absolute',
              left: 4,
              right: 4,
              top: top + 1,
              height: Math.max(heightPx - 2, 22),
              background: color,
              color: '#fff',
              borderRadius: 'var(--r-sm)',
              border: 0,
              padding: mobile ? '6px 8px' : '4px 6px',
              cursor: 'pointer',
              textAlign: 'left',
              overflow: 'hidden',
              fontSize: mobile ? 12 : 11,
              lineHeight: 1.2,
              fontWeight: 600,
              opacity: a.status === 'cancelado' ? 0.5 : 1,
              textDecoration: a.status === 'cancelado' ? 'line-through' : 'none',
            }}
          >
            <div style={{ fontWeight: 700 }}>{fmtTime(start)}</div>
            <div style={{ fontSize: mobile ? 11 : 10.5, fontWeight: 500, marginTop: 1 }}>
              {a.titulo}
            </div>
          </button>
        )
      })}
    </div>
  )
}

function AgendamentoModal({
  editing,
  defaultStart,
  onClose,
  onSaved,
  onDelete,
}: {
  editing: Agendamento | null
  defaultStart: Date | null
  onClose: () => void
  onSaved: () => void
  onDelete?: () => void
}) {
  const isEdit = editing !== null
  const { data: mecanicos = [] } = useMecanicos()

  const initialStart = editing
    ? new Date(editing.data_inicio)
    : defaultStart ?? new Date()

  const [titulo, setTitulo] = useState(editing?.titulo ?? '')
  const [dataInicio, setDataInicio] = useState(isoLocal(initialStart))
  const [duracao, setDuracao] = useState(String(editing?.duracao_minutos ?? 60))
  const [descricao, setDescricao] = useState(editing?.descricao ?? '')
  const [clienteNome, setClienteNome] = useState(editing?.cliente_nome ?? '')
  const [clienteTelefone, setClienteTelefone] = useState(editing?.cliente_telefone ?? '')
  const [veiculoPlaca, setVeiculoPlaca] = useState(editing?.veiculo_placa ?? '')
  const [mecanicoId, setMecanicoId] = useState(editing?.mecanico_id ?? '')
  const [status, setStatus] = useState<AgendamentoStatus>(
    (editing?.status as AgendamentoStatus) ?? 'agendado',
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!titulo.trim() || !dataInicio) {
      setError('Título e data são obrigatórios.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      // datetime-local input is in user's local TZ. Convert to ISO with TZ.
      const localDate = new Date(dataInicio)
      const payload = {
        titulo: titulo.trim(),
        data_inicio: localDate.toISOString(),
        duracao_minutos: Number(duracao) || 60,
        descricao: descricao.trim() || null,
        cliente_nome: clienteNome.trim() || null,
        cliente_telefone: clienteTelefone.trim() || null,
        veiculo_placa: veiculoPlaca.trim() || null,
        mecanico_id: mecanicoId || null,
      }
      if (isEdit && editing) {
        await atualizarAgendamento(editing.id, { ...payload, status })
      } else {
        await criarAgendamento(payload)
      }
      onSaved()
    } catch (err) {
      setError(String(err).replace(/^.*:\s*/, ''))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? 'Editar agendamento' : 'Novo agendamento'}
      footer={
        <>
          {onDelete && (
            <Button
              variant="danger-quiet"
              size="sm"
              type="button"
              onClick={onDelete}
              className="mr-auto"
            >
              Apagar
            </Button>
          )}
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" form="agenda-form" loading={saving}>
            {isEdit ? 'Salvar' : 'Criar'}
          </Button>
        </>
      }
    >
      <form id="agenda-form" onSubmit={submit} className="space-y-1">
        <FormField label="Título">
          <input
            className="input"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex: Revisão Honda Civic"
            autoFocus
            required
          />
        </FormField>

        <div className="field-row">
          <FormField label="Data e hora">
            <input
              className="input"
              type="datetime-local"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              required
            />
          </FormField>
          <FormField label="Duração">
            <select
              className="select"
              value={duracao}
              onChange={(e) => setDuracao(e.target.value)}
            >
              <option value="30">30 min</option>
              <option value="60">1 hora</option>
              <option value="90">1h30</option>
              <option value="120">2 horas</option>
              <option value="180">3 horas</option>
              <option value="240">4 horas</option>
              <option value="480">Dia inteiro</option>
            </select>
          </FormField>
        </div>

        <div className="field-row">
          <FormField label="Cliente" optional>
            <input
              className="input"
              value={clienteNome}
              onChange={(e) => setClienteNome(e.target.value)}
              placeholder="João da Silva"
            />
          </FormField>
          <FormField label="Placa" optional>
            <input
              className="input font-mono uppercase"
              value={veiculoPlaca}
              onChange={(e) => setVeiculoPlaca(e.target.value.toUpperCase().slice(0, 8))}
              placeholder="ABC-1234"
            />
          </FormField>
        </div>

        <div className="field-row">
          <FormField
            label="WhatsApp"
            optional
            hint={clienteTelefone ? fmtPhone(clienteTelefone) : undefined}
          >
            <input
              className="input"
              value={clienteTelefone}
              onChange={(e) => setClienteTelefone(e.target.value)}
              placeholder="+5551999999999"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
            />
          </FormField>
          <FormField label="Mecânico" optional>
            <select
              className="select"
              value={mecanicoId}
              onChange={(e) => setMecanicoId(e.target.value)}
            >
              <option value="">— Não atribuído —</option>
              {mecanicos.filter((m) => m.ativo).map((m) => (
                <option key={m.id} value={m.id}>{m.nome}</option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Observações" optional>
          <textarea
            className="textarea"
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="O que precisa ser feito, peças necessárias…"
            rows={3}
          />
        </FormField>

        {isEdit && (
          <FormField label="Status">
            <select
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value as AgendamentoStatus)}
            >
              {Object.entries(STATUS_LABEL).map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </select>
          </FormField>
        )}

        {error && <p className="field__error" role="alert" aria-live="polite">{error}</p>}
      </form>
    </Modal>
  )
}
