'use client'

import { useState, useMemo } from 'react'
import {
  criarAgendamento,
  atualizarAgendamento,
  deletarAgendamento,
} from '@/lib/api'
import { useAgenda, mutateAgenda, useMecanicos } from '@/lib/cache'
import { Icon, fmtPhone } from '@/components/primitives/Design'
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

const HOUR_HEIGHT = 48 // px per hour
const HOUR_START = 7
const HOUR_END = 20
const HOURS = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i)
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

function fmtDateBR(d: Date) {
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

function isoLocal(d: Date) {
  // datetime-local needs YYYY-MM-DDTHH:MM, no timezone
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function AgendaPage() {
  const [weekAnchor, setWeekAnchor] = useState(() => startOfWeek(new Date()))
  const weekDays = useMemo(
    () => Array.from({ length: 6 }, (_, i) => addDays(weekAnchor, i)),
    [weekAnchor],
  )
  const weekEnd = useMemo(() => addDays(weekAnchor, 6), [weekAnchor])

  const { data: agendamentos = [], isLoading } = useAgenda({
    from: weekAnchor,
    to: weekEnd,
  })

  const [editing, setEditing] = useState<Agendamento | 'new' | null>(null)
  const [defaultStart, setDefaultStart] = useState<Date | null>(null)
  const [error, setError] = useState<string | null>(null)

  const goToday = () => setWeekAnchor(startOfWeek(new Date()))
  const prevWeek = () => setWeekAnchor((w) => addDays(w, -7))
  const nextWeek = () => setWeekAnchor((w) => addDays(w, 7))

  const handleSlotClick = (day: Date, hour: number) => {
    const slot = new Date(day)
    slot.setHours(hour, 0, 0, 0)
    setDefaultStart(slot)
    setEditing('new')
  }

  const handleDelete = async (a: Agendamento) => {
    if (!window.confirm(`Apagar "${a.titulo}"?`)) return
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
          <p className="page-sub">
            Semana de {fmtDateBR(weekAnchor)} a {fmtDateBR(addDays(weekAnchor, 5))}
            {agendamentos.length > 0 && ` · ${agendamentos.length} agendamento${agendamentos.length === 1 ? '' : 's'}`}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div className="seg">
            <button onClick={prevWeek}>‹</button>
            <button onClick={goToday} className="is-active">Hoje</button>
            <button onClick={nextWeek}>›</button>
          </div>
          <button
            onClick={() => { setDefaultStart(null); setEditing('new') }}
            className="btn btn--primary btn--sm"
          >
            {Icon.plus(12)} Novo
          </button>
        </div>
      </div>

      {error && <p className="text-[13px] text-red-500 mb-4">Erro: {error}</p>}

      {/* Week grid */}
      <div
        className="bg-surface border border-line rounded-lg overflow-hidden"
        style={{ display: 'grid', gridTemplateColumns: '50px repeat(6, 1fr)' }}
      >
        {/* header row */}
        <div style={{ borderBottom: '1px solid var(--line)', borderRight: '1px solid var(--line-soft)' }} />
        {weekDays.map((d, i) => {
          const isToday = d.toDateString() === new Date().toDateString()
          return (
            <div
              key={i}
              style={{
                padding: '8px 10px',
                textAlign: 'center',
                borderBottom: '1px solid var(--line)',
                borderRight: i < 5 ? '1px solid var(--line-soft)' : undefined,
                background: isToday ? 'var(--accent-soft)' : undefined,
              }}
            >
              <div style={{ fontSize: 11, color: 'var(--ink-7)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {DIAS_PT[d.getDay()]}
              </div>
              <div style={{ fontSize: 16, fontWeight: 700, color: isToday ? 'var(--accent-deep)' : 'var(--ink-12)', marginTop: 2 }} className="num">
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
              style={{
                height: HOUR_HEIGHT,
                fontSize: 10,
                color: 'var(--ink-7)',
                fontFamily: 'var(--mono)',
                paddingTop: 2,
                paddingRight: 4,
                textAlign: 'right',
                borderBottom: '1px solid var(--line-soft)',
              }}
            >
              {String(h).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* day columns */}
        {weekDays.map((d, di) => {
          const dayStart = new Date(d)
          dayStart.setHours(0, 0, 0, 0)
          const dayEnd = addDays(dayStart, 1)
          const dayItems = agendamentos.filter((a) => {
            const t = new Date(a.data_inicio)
            return t >= dayStart && t < dayEnd
          })
          return (
            <div
              key={di}
              style={{
                position: 'relative',
                borderRight: di < 5 ? '1px solid var(--line-soft)' : undefined,
              }}
            >
              {HOURS.map((h) => (
                <button
                  key={h}
                  onClick={() => handleSlotClick(d, h)}
                  style={{
                    width: '100%',
                    height: HOUR_HEIGHT,
                    border: 0,
                    borderBottom: '1px solid var(--line-soft)',
                    background: 'transparent',
                    cursor: 'pointer',
                  }}
                  className="hover:bg-[var(--ink-1)]"
                  title={`Criar às ${String(h).padStart(2, '0')}:00`}
                />
              ))}
              {dayItems.map((a) => {
                const start = new Date(a.data_inicio)
                const startMin = start.getHours() * 60 + start.getMinutes()
                const top = ((startMin - HOUR_START * 60) / 60) * HOUR_HEIGHT
                const heightPx = (a.duracao_minutos / 60) * HOUR_HEIGHT
                if (top < 0 || top > (HOUR_END - HOUR_START) * HOUR_HEIGHT) return null
                const color = STATUS_COLOR[a.status as AgendamentoStatus] ?? 'var(--blue)'
                return (
                  <button
                    key={a.id}
                    onClick={(e) => { e.stopPropagation(); setEditing(a) }}
                    style={{
                      position: 'absolute',
                      left: 4,
                      right: 4,
                      top: top + 1,
                      height: Math.max(heightPx - 2, 22),
                      background: color,
                      color: '#fff',
                      borderRadius: 4,
                      border: 0,
                      padding: '4px 6px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      overflow: 'hidden',
                      fontSize: 11,
                      lineHeight: 1.2,
                      fontWeight: 600,
                      opacity: a.status === 'cancelado' ? 0.5 : 1,
                      textDecoration: a.status === 'cancelado' ? 'line-through' : 'none',
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{fmtTime(start)}</div>
                    <div style={{ fontSize: 10.5, fontWeight: 500, marginTop: 1 }}>
                      {a.titulo}
                    </div>
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>

      {isLoading && (
        <p className="text-[12px] text-mute mt-3 text-center">Carregando…</p>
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
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="bg-surface border border-line rounded-xl max-w-md w-full p-5 space-y-3"
      >
        <h2 className="text-[15px] font-semibold text-gunmetal">
          {isEdit ? 'Editar agendamento' : 'Novo agendamento'}
        </h2>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gunmetal">Título</label>
          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex: Revisão Honda Civic"
            className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal focus:outline-none focus:border-gunmetal"
            autoFocus
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">Data e hora</label>
            <input
              type="datetime-local"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal focus:outline-none focus:border-gunmetal"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">Duração</label>
            <select
              value={duracao}
              onChange={(e) => setDuracao(e.target.value)}
              className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal"
            >
              <option value="30">30 min</option>
              <option value="60">1 hora</option>
              <option value="90">1h30</option>
              <option value="120">2 horas</option>
              <option value="180">3 horas</option>
              <option value="240">4 horas</option>
              <option value="480">Dia inteiro</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">Cliente <span className="text-faint font-normal">(opcional)</span></label>
            <input
              value={clienteNome}
              onChange={(e) => setClienteNome(e.target.value)}
              placeholder="João da Silva"
              className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">Placa <span className="text-faint font-normal">(opcional)</span></label>
            <input
              value={veiculoPlaca}
              onChange={(e) => setVeiculoPlaca(e.target.value.toUpperCase().slice(0, 8))}
              placeholder="ABC-1234"
              className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal font-mono uppercase"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">WhatsApp <span className="text-faint font-normal">(opcional)</span></label>
            <input
              value={clienteTelefone}
              onChange={(e) => setClienteTelefone(e.target.value)}
              placeholder="+5551999999999"
              type="tel"
              className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal"
            />
            {clienteTelefone && (
              <span className="text-[11px] text-mute font-mono">{fmtPhone(clienteTelefone)}</span>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">Mecânico <span className="text-faint font-normal">(opcional)</span></label>
            <select
              value={mecanicoId}
              onChange={(e) => setMecanicoId(e.target.value)}
              className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal"
            >
              <option value="">— Não atribuído —</option>
              {mecanicos.filter((m) => m.ativo).map((m) => (
                <option key={m.id} value={m.id}>{m.nome}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gunmetal">Observações <span className="text-faint font-normal">(opcional)</span></label>
          <textarea
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="O que precisa ser feito, peças necessárias…"
            rows={3}
            className="px-3 py-2 bg-surface border border-line rounded-md text-sm text-gunmetal resize-vertical focus:outline-none focus:border-gunmetal"
          />
        </div>

        {isEdit && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gunmetal">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AgendamentoStatus)}
              className="h-[38px] px-3 bg-surface border border-line rounded-md text-sm text-gunmetal"
            >
              {Object.entries(STATUS_LABEL).map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </select>
          </div>
        )}

        {error && <p className="text-[12px] text-red-500">{error}</p>}

        <div className="flex justify-end gap-2 pt-2 border-t border-line-soft">
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="h-9 px-3 text-[12px] text-mute hover:text-red rounded-md transition-colors mr-auto"
            >
              Apagar
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 border border-line bg-surface text-[13px] font-medium text-gunmetal rounded-md hover:border-gunmetal transition-colors"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="h-9 px-4 bg-gunmetal text-white text-[13px] font-semibold rounded-md hover:bg-black transition-colors disabled:opacity-50"
          >
            {saving ? 'Salvando…' : isEdit ? 'Salvar' : 'Criar'}
          </button>
        </div>
      </form>
    </div>
  )
}
