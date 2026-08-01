'use client'

import { fmtDateBR } from '@/components/primitives/Design'
import { Icon } from '@/components/primitives/Icon'
import type { Agendamento, AgendamentoStatus } from '@/lib/types'

export const AGENDAMENTO_STATUS_LABEL: Record<AgendamentoStatus, string> = {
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

const HOUR_HEIGHT = 48
const HOUR_START = 7
const HOUR_END = 20
const DAY_END_MIN = HOUR_END * 60
const HOURS = Array.from({ length: HOUR_END - HOUR_START }, (_, i) => HOUR_START + i)
const DIAS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function fmtTime(d: Date) {
  return fmtDateBR(d, 'time')
}

function minutesFromStart(d: Date) {
  return d.getHours() * 60 + d.getMinutes()
}

function layoutAppointments(items: Agendamento[]) {
  const visible = items
    .map((appointment) => {
      const start = new Date(appointment.data_inicio)
      const startMin = minutesFromStart(start)
      const endMin = startMin + appointment.duracao_minutos
      const top = ((startMin - HOUR_START * 60) / 60) * HOUR_HEIGHT
      const heightPx = (appointment.duracao_minutos / 60) * HOUR_HEIGHT
      return { appointment, start, startMin, endMin, top, heightPx, lane: 0, laneCount: 1 }
    })
    .filter((item) => item.endMin > HOUR_START * 60 && item.startMin < DAY_END_MIN)
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin)

  const groups: typeof visible[] = []
  let current: typeof visible = []
  let currentEnd = -1

  for (const item of visible) {
    if (current.length === 0 || item.startMin < currentEnd) {
      current.push(item)
      currentEnd = Math.max(currentEnd, item.endMin)
    } else {
      groups.push(current)
      current = [item]
      currentEnd = item.endMin
    }
  }
  if (current.length > 0) groups.push(current)

  for (const group of groups) {
    const laneEnds: number[] = []
    for (const item of group) {
      const lane = laneEnds.findIndex((end) => end <= item.startMin)
      const nextLane = lane === -1 ? laneEnds.length : lane
      item.lane = nextLane
      laneEnds[nextLane] = item.endMin
    }
    const laneCount = Math.max(laneEnds.length, 1)
    for (const item of group) item.laneCount = laneCount
  }

  return visible
}

export function ScheduleGrid({
  weekDays,
  mobileDay,
  itemsForDay,
  onSlotClick,
  onItemClick,
  onPrevDay,
  onNextDay,
}: {
  weekDays: Date[]
  mobileDay: Date
  itemsForDay: (day: Date) => Agendamento[]
  onSlotClick: (day: Date, hour: number) => void
  onItemClick: (a: Agendamento) => void
  onPrevDay: () => void
  onNextDay: () => void
}) {
  return (
    <>
      <div className="agenda-week-grid bg-surface border border-line rounded-mk-lg overflow-hidden hidden md:grid">
        <div className="agenda-week-grid__corner" />
        {weekDays.map((d, i) => {
          const isToday = d.toDateString() === new Date().toDateString()
          return (
            <div
              key={i}
              className="agenda-week-grid__day-header"
              data-last={i === weekDays.length - 1 ? 'true' : undefined}
            >
              <div className="text-micro text-ink-7 font-semibold uppercase">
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

        <HourRail />

        {weekDays.map((d, di) => (
          <DayColumn
            key={di}
            day={d}
            items={itemsForDay(d)}
            onSlotClick={onSlotClick}
            onItemClick={onItemClick}
            isLast={di === weekDays.length - 1}
          />
        ))}
      </div>

      <div className="md:hidden bg-surface border border-line rounded-mk-lg overflow-hidden">
        <div className="flex items-center justify-between p-2 border-b border-line bg-surface-2">
          <button
            type="button"
            onClick={onPrevDay}
            className="icon-btn"
            aria-label="Dia anterior"
          >
            <Icon name="chevron-left" size={16} />
          </button>
          <div className="text-center">
            <div className="text-micro text-ink-7 font-semibold uppercase">
              {DIAS_PT[mobileDay.getDay()]}
            </div>
            <div className="num text-section font-bold text-ink-12">
              {fmtDateBR(mobileDay)}
            </div>
          </div>
          <button
            type="button"
            onClick={onNextDay}
            className="icon-btn"
            aria-label="Próximo dia"
          >
            <Icon name="chevron-right" size={16} />
          </button>
        </div>

        <div className="agenda-day-grid">
          <HourRail />
          <DayColumn
            day={mobileDay}
            items={itemsForDay(mobileDay)}
            onSlotClick={onSlotClick}
            onItemClick={onItemClick}
            isLast
            mobile
          />
        </div>
      </div>
    </>
  )
}

function HourRail() {
  return (
    <div className="agenda-hour-rail">
      {HOURS.map((h) => (
        <div
          key={h}
          className="num text-meta text-ink-7 text-right pr-1 pt-0.5 border-b border-line-soft"
        >
          {String(h).padStart(2, '0')}:00
        </div>
      ))}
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
}: {
  day: Date
  items: Agendamento[]
  onSlotClick: (day: Date, hour: number) => void
  onItemClick: (a: Agendamento) => void
  isLast: boolean
  mobile?: boolean
}) {
  const isToday = day.toDateString() === new Date().toDateString()
  const now = new Date()
  const nowMin = minutesFromStart(now)
  const nowTop = ((nowMin - HOUR_START * 60) / 60) * HOUR_HEIGHT
  const nowVisible = isToday && nowMin >= HOUR_START * 60 && nowMin < HOUR_END * 60
  const appointments = layoutAppointments(items)

  return (
    <div
      className="agenda-day-column"
      data-today={isToday ? 'true' : undefined}
      data-last={isLast ? 'true' : undefined}
    >
      {HOURS.map((h) => {
        const slotLabel = `Criar agendamento ${DIAS_PT[day.getDay()]} ${day.getDate()}/${String(day.getMonth() + 1).padStart(2, '0')} às ${String(h).padStart(2, '0')}:00`
        return (
          <button
            key={h}
            type="button"
            onClick={() => onSlotClick(day, h)}
            aria-label={slotLabel}
            className="agenda-slot"
            title={`Criar às ${String(h).padStart(2, '0')}:00`}
          />
        )
      })}
      {nowVisible && (
        <div className="agenda-now" style={{ top: nowTop }} aria-hidden />
      )}
      {appointments.map(({ appointment, start, top, heightPx, lane, laneCount }) => {
        const color = STATUS_COLOR[appointment.status as AgendamentoStatus] ?? 'var(--blue)'
        return (
          <AppointmentBlock
            key={appointment.id}
            appointment={appointment}
            start={start}
            top={Math.max(top, 0) + 1}
            height={Math.max(heightPx - 2, 22)}
            color={color}
            lane={lane}
            laneCount={laneCount}
            mobile={mobile}
            onClick={() => onItemClick(appointment)}
          />
        )
      })}
    </div>
  )
}

function AppointmentBlock({
  appointment,
  start,
  top,
  height,
  color,
  lane,
  laneCount,
  mobile,
  onClick,
}: {
  appointment: Agendamento
  start: Date
  top: number
  height: number
  color: string
  lane: number
  laneCount: number
  mobile?: boolean
  onClick: () => void
}) {
  const cancelled = appointment.status === 'cancelado'
  const left = laneCount > 1 ? `calc(${(lane / laneCount) * 100}% + 4px)` : 4
  const right = laneCount > 1 ? `calc(${((laneCount - lane - 1) / laneCount) * 100}% + 4px)` : 4
  const statusLabel = AGENDAMENTO_STATUS_LABEL[appointment.status as AgendamentoStatus] ?? appointment.status
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onClick() }}
      className={
        'agenda-appointment ' +
        (mobile ? 'agenda-appointment--mobile ' : '') +
        (cancelled ? 'is-cancelled' : '')
      }
      style={{
        top,
        height,
        left,
        right,
        background: color,
      }}
      title={`${fmtTime(start)} · ${appointment.titulo} · ${statusLabel}`}
      aria-label={`${fmtTime(start)} ${appointment.titulo}, ${statusLabel}, ${appointment.duracao_minutos} minutos`}
    >
      <span className="agenda-appointment__time">{fmtTime(start)}</span>
      <span className="agenda-appointment__title">{appointment.titulo}</span>
    </button>
  )
}
