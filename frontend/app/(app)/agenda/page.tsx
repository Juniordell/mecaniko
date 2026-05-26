'use client'

import { useMemo, useState } from 'react'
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
import { FormAlert } from '@/components/primitives/Form'
import { FormField } from '@/components/primitives/FormField'
import { PageShell } from '@/components/primitives/Layout'
import { PlateInput } from '@/components/primitives/MaskedInputs'
import { LoadingDots } from '@/components/primitives/Spinner'
import { EmptyState, EmptyIcon } from '@/components/primitives/EmptyState'
import { ScheduleGrid } from '@/components/agenda/ScheduleGrid'
import type { Agendamento, AgendamentoStatus } from '@/lib/types'

const STATUS_LABEL: Record<AgendamentoStatus, string> = {
  agendado: 'Agendado',
  confirmado: 'Confirmado',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
  faltou: 'Faltou',
}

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

function isoLocal(d: Date) {
  // datetime-local needs YYYY-MM-DDTHH:MM, no timezone
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function AgendaPage() {
  const confirm = useConfirm()
  const [weekAnchor, setWeekAnchor] = useState(() => startOfWeek(new Date()))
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
    <PageShell
      title="Agenda"
      subtitle={
        <>
          <span className="hidden md:inline">
            Semana de {fmtDateBR(weekAnchor)} a {fmtDateBR(addDays(weekAnchor, 5))}
            {agendamentos.length > 0 && ` · ${agendamentos.length} agendamento${agendamentos.length === 1 ? '' : 's'}`}
          </span>
          <span className="md:hidden">
            {agendamentos.length === 0
              ? 'Nada agendado'
              : `${agendamentos.length} agendamento${agendamentos.length === 1 ? '' : 's'} esta semana`}
          </span>
        </>
      }
      actions={
        <>
          <div className="seg hidden md:inline-flex">
            <button type="button" onClick={prevWeek} aria-label="Semana anterior">‹</button>
            <button type="button" onClick={goToday}>Hoje</button>
            <button type="button" onClick={nextWeek} aria-label="Próxima semana">›</button>
          </div>
          <button
            type="button"
            onClick={() => { setDefaultStart(null); setEditing('new') }}
            className="btn btn--primary btn--sm"
          >
            {Icon.plus(12)} Novo
          </button>
        </>
      }
    >

      {error && (
        <FormAlert tone="error" className="mb-4">
          Erro: {error}
        </FormAlert>
      )}

      <ScheduleGrid
        weekDays={weekDays}
        mobileDay={mobileDay}
        itemsForDay={itemsForDay}
        onSlotClick={handleSlotClick}
        onItemClick={(a) => setEditing(a)}
        onPrevDay={prevDay}
        onNextDay={nextDay}
      />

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
    </PageShell>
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
        veiculo_placa: veiculoPlaca.trim().replace(/[^A-Z0-9]/gi, '').toUpperCase() || null,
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
            <PlateInput
              className="font-mono"
              value={veiculoPlaca}
              onChange={setVeiculoPlaca}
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

        {error && <FormAlert tone="error">{error}</FormAlert>}
      </form>
    </Modal>
  )
}
