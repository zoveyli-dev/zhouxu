import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Clock3 } from 'lucide-react'
import type { WeeklySchedule, ScheduleEvent } from '../types/schedule'
import { heights, weekdays, uid } from '../domain/constants'
import { layout } from '../domain/overlap'
import { format, visible, move, resize, clamp, snap, fitClickSlot } from '../domain/time'
import { EventBlock, type Begin } from './EventBlock'
interface Props {
  s: WeeklySchedule
  open?: (e: ScheduleEvent) => void
  commit?: (e: ScheduleEvent) => void
  print?: boolean
  selection?: string[]
  select?: (id: string) => void
  duplicate?: (item: ScheduleEvent) => void
  selecting?: boolean
  gridHeight?: number
}
export function WeeklyGrid({
  s,
  open,
  commit,
  print,
  selection,
  select,
  duplicate,
  selecting,
  gridHeight,
}: Props) {
  const { startHour, endHour, timeFormat, density, snapMinutes } = s.settings
  const live = !!open && s.settings.showNow !== false
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    if (!live) return
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 15000)
    return () => clearInterval(timer)
  }, [live])
  const minuteNow = now.getHours() * 60 + now.getMinutes()
  const hour = gridHeight
    ? gridHeight / (endHour - startHour)
    : print
      ? Math.min(heights[density], 500 / (endHour - startHour))
      : heights[density]
  const days = useMemo(() => visible(s.settings), [s.settings])
  const [preview, setPreview] = useState<ScheduleEvent>()
  const cancel = useRef<(() => void) | null>(null)
  const eventsRef = useRef(s.events)
  eventsRef.current = s.events
  useEffect(() => () => cancel.current?.(), [s])
  const start = startHour * 60,
    end = endHour * 60
  const begin: Begin = useCallback(
    (p, kind, item) => {
      if (p.button !== 0 || !p.isPrimary || !open || !commit) return
      const modifier = p.ctrlKey || p.metaKey || p.altKey
      if (kind !== 'create' && selecting && !modifier) {
        p.stopPropagation()
        select?.(item.id)
        return
      }
      p.stopPropagation()
      p.preventDefault()
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      const column = p.currentTarget.closest<HTMLElement>('[data-day]')!
      const columns = Array.from(column.parentElement!.querySelectorAll<HTMLElement>('[data-day]'))
      const x = p.clientX,
        y = p.clientY,
        pointer = p.pointerId
      const minute = (cy: number) => start + ((cy - column.getBoundingClientRect().top) * 60) / hour
      const anchor = clamp(snap(minute(y), snapMinutes), start, end)
      const clickStart = Math.min(anchor, end - snapMinutes)
      const grab = minute(y) - item.startMin
      let dragging = false
      let next = item
      function update(e: PointerEvent) {
        if (pointer !== e.pointerId) return
        if (!dragging && Math.hypot(e.clientX - x, e.clientY - y) < 5) return
        dragging = true
        const m = minute(e.clientY)
        const rounded = snap(m, snapMinutes)
        if (kind === 'create') {
          const finish = clamp(rounded, start, end)
          next =
            finish === anchor
              ? { ...item, startMin: clickStart, endMin: clickStart + snapMinutes }
              : { ...item, startMin: Math.min(anchor, finish), endMin: Math.max(anchor, finish) }
        } else if (kind === 'move') {
          const index = clamp(
            Math.floor(
              (e.clientX - columns[0].getBoundingClientRect().left) /
                columns[0].getBoundingClientRect().width,
            ),
            0,
            days.length - 1,
          )
          next = move(item, days[index], snap(m - grab, snapMinutes))
        } else next = resize(item, kind, rounded)
        setPreview(next)
      }
      function stop() {
        cancel.current = null
        setPreview(undefined)
        window.removeEventListener('pointermove', update)
        window.removeEventListener('pointerup', finish)
        window.removeEventListener('pointercancel', stop)
        window.removeEventListener('keydown', escape)
        window.removeEventListener('blur', stop)
        document.removeEventListener('pointerleave', stop)
      }
      function escape(e: KeyboardEvent) {
        if (e.key === 'Escape') stop()
      }
      function finish(e: PointerEvent) {
        if (e.pointerId !== pointer) return
        update(e)
        stop()
        if (!dragging) {
          if (modifier && kind !== 'create' && select) return select(item.id)
          open!(
            kind === 'create'
              ? {
                  ...item,
                  startMin: clickStart,
                  endMin: fitClickSlot(eventsRef.current, item.day, clickStart, end),
                }
              : item,
          )
        } else if (kind === 'create') open!(next)
        else if (modifier && kind === 'move' && duplicate)
          duplicate({ ...next, id: uid(), seriesId: undefined })
        else if (
          next.day !== item.day ||
          next.startMin !== item.startMin ||
          next.endMin !== item.endMin
        )
          commit!(next)
      }
      cancel.current?.()
      cancel.current = stop
      window.addEventListener('pointermove', update)
      window.addEventListener('pointerup', finish)
      window.addEventListener('pointercancel', stop)
      window.addEventListener('keydown', escape)
      window.addEventListener('blur', stop)
      document.addEventListener('pointerleave', stop)
    },
    [commit, days, end, hour, open, snapMinutes, start, select, selecting, duplicate],
  )
  const columns = useMemo(
    () =>
      days.map((day) =>
        layout(
          s.events.filter((e) => e.day === day),
          start,
          end,
        ),
      ),
    [s.events, days, start, end],
  )
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i)
  return (
    <div
      className="week"
      style={
        {
          '--hour': hour + 'px',
          '--axis': timeFormat === '24h' ? '68px' : '89px',
          '--days': days.length,
        } as CSSProperties
      }
    >
      <div className="corner">
        <Clock3 />
      </div>
      {days.map((d) => (
        <div
          key={d}
          data-today={(live && d === now.getDay()) || undefined}
          className={'weekday ' + (d === 6 || !d ? 'weekend' : '')}
        >
          {weekdays[d]}
        </div>
      ))}
      <div className="axis" style={{ height: (endHour - startHour) * hour }}>
        {hours.map((h, i) => (
          <span key={h} style={{ top: i * hour }}>
            {format(h * 60, timeFormat)}
          </span>
        ))}
      </div>
      {days.map((day, index) => {
        const items = columns[index]
        return (
          <div
            className="day"
            key={day}
            data-day={day}
            data-today={(live && day === now.getDay()) || undefined}
            aria-label={weekdays[day] + '日程'}
            onPointerDown={(p) =>
              begin(p, 'create', {
                id: '',
                day,
                startMin: start,
                endMin: start + 60,
                title: '',
                colorId: s.categories[0].id,
              })
            }
          >
            {live && day === now.getDay() && minuteNow >= start && minuteNow < end && (
              <div className="now-line" style={{ top: ((minuteNow - start) * hour) / 60 }} />
            )}
            {items.map(({ event, colIndex, totalColumns }) => (
              <EventBlock
                key={event.id}
                selected={selection?.includes(event.id)}
                s={s}
                event={event}
                column={colIndex}
                total={totalColumns}
                hour={hour}
                open={open}
                begin={open ? begin : undefined}
              />
            ))}
            {preview && preview.day === day && preview.endMin > start && preview.startMin < end && (
              <EventBlock
                preview
                s={s}
                hour={hour}
                column={0}
                total={1}
                event={{ ...preview, title: preview.title || '新建日程' }}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
