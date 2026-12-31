import { MapPin } from 'lucide-react'
import { memo, type CSSProperties, type PointerEvent } from 'react'
import { format } from '../domain/time'
import type { ScheduleEvent, WeeklySchedule } from '../types/schedule'
export type Gesture = 'move' | 'top' | 'bottom' | 'create'
export type Begin = (e: PointerEvent, kind: Gesture, event: ScheduleEvent) => void
interface Props {
  s: WeeklySchedule
  event: ScheduleEvent
  column: number
  total: number
  hour: number
  begin?: Begin
  open?: (e: ScheduleEvent) => void
  preview?: boolean
}
export const EventBlock = memo(function EventBlock({
  s,
  event: e,
  column,
  total,
  hour,
  begin,
  open,
  preview,
}: Props) {
  const { startHour, endHour, timeFormat } = s.settings
  const top = e.startMin < startHour * 60,
    bottom = e.endMin > endHour * 60
  const from = Math.max(e.startMin, startHour * 60),
    to = Math.min(e.endMin, endHour * 60)
  const height = ((to - from) * hour) / 60
  const c = s.categories.find((c) => c.id === e.colorId)!
  const time = format(e.startMin, timeFormat) + '–' + format(e.endMin, timeFormat)
  const title = [e.title, time, e.location, e.notes].filter(Boolean).join(' · ')
  const styles = {
    top: ((from - startHour * 60) * hour) / 60 + Math.min(1, height / 5),
    height: height - Math.min(2, height * 0.4),
    left: 'calc(' + (100 * column) / total + '% + 1px)',
    width: 'calc(' + 100 / total + '% - 2px)',
    '--tint': c.bg,
    '--ink': c.text,
    '--stripe': c.border,
  } as CSSProperties
  return (
    <button
      type="button"
      style={styles}
      className={'event ' + (height <= 34 ? 'short ' : '') + (preview ? 'preview' : '')}
      title={title}
      aria-label={title}
      onPointerDown={(p) =>
        begin?.(p, ((p.target as HTMLElement).dataset.edge as Gesture) || 'move', e)
      }
      onClick={(p) => {
        if (p.detail === 0) open?.(e)
      }}
      tabIndex={begin ? 0 : -1}
    >
      <strong>
        {top ? '▲ ' : ''}
        {bottom ? '▼ ' : ''}
        {e.title}
      </strong>
      <small>{time}</small>
      {e.location && height >= 61 && (
        <span>
          <MapPin />
          {e.location}
        </span>
      )}
      {begin && !top && <i data-edge="top" aria-label="调整开始时间" />}
      {begin && !bottom && <i data-edge="bottom" aria-label="调整结束时间" />}
    </button>
  )
})
