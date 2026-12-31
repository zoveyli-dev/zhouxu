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
  selected?: boolean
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
  selected,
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
  const rgb = [1, 3, 5]
    .map((i) => parseInt(c.border.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const styles = {
    '--contrast': rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722 > 0.179 ? '#000' : '#fff',
    top: ((from - startHour * 60) * hour) / 60 + Math.min(1, height / 5),
    height: height - Math.min(2, height * 0.4),
    left: 'calc(' + (100 * column) / total + '% + 1px)',
    width: 'calc(' + 100 / total + '% - 2px)',
    borderRadius: s.settings.radius,
    '--title-size': s.settings.fontSize ? s.settings.fontSize + 'px' : undefined,
    '--tint': c.bg,
    '--card-ink': c.text,
    '--stripe': c.border,
  } as CSSProperties
  return (
    <button
      type="button"
      style={styles}
      className={'event ' + (height <= 34 ? 'short ' : '') + (preview ? 'preview' : '')}
      data-compact={(height > 34 && height < 47) || undefined}
      data-id={e.id}
      data-style={s.settings.cardStyle}
      data-selected={selected || undefined}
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
      {s.settings.showTime !== false && <small>{time}</small>}
      {s.settings.showLocation !== false &&
        e.location &&
        height >= (s.settings.showTime === false ? 47 : 61) && (
          <span style={s.settings.showTime === false ? { top: 26 } : undefined}>
            <MapPin />
            {e.location}
          </span>
        )}
      {begin && !top && <i data-edge="top" aria-label="调整开始时间" />}
      {begin && !bottom && <i data-edge="bottom" aria-label="调整结束时间" />}
    </button>
  )
})
