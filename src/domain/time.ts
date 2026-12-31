import type { DayOfWeek, ScheduleEvent, ScheduleSettings, TimeFormat } from '../types/schedule'
import { days } from './constants'
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export const snap = (minute: number, step: number) => Math.round(minute / step) * step
export const pad = (n: number) => String(n).padStart(2, '0')
export function format(minute: number, mode: TimeFormat = '24h') {
  const h = Math.floor(minute / 60),
    m = pad(minute % 60)
  if (mode === '24h') return pad(h) + ':' + m
  return (
    (h === 24
      ? '次日凌晨'
      : h < 6
        ? '凌晨'
        : h < 12
          ? '上午'
          : h === 12
            ? '中午'
            : h < 18
              ? '下午'
              : '晚上') +
    (h % 12 || 12) +
    ':' +
    m
  )
}
export function parseTime(text: string) {
  if (!/^(?:[01]?\d|2[0-3]):[0-5]\d$|^24:00$/.test(text)) return NaN
  const [h, m] = text.split(':').map(Number)
  return h * 60 + m
}
export const validHours = (a: number, b: number) =>
  Number.isInteger(a) && Number.isInteger(b) && a >= 0 && a < b && b <= 24
export const validSlot = (a: number, b: number) =>
  Number.isInteger(a) && Number.isInteger(b) && a >= 0 && a + 15 <= b && b <= 1440
export function visible(s: ScheduleSettings) {
  const order: DayOfWeek[] = s.weekStartsOn === 1 ? days : [0, 1, 2, 3, 4, 5, 6]
  return order.filter((d) => s.visibleDays.includes(d))
}
export function outside(events: ScheduleEvent[], s: ScheduleSettings) {
  const hidden = events.filter((e) => e.endMin <= s.startHour * 60 || e.startMin >= s.endHour * 60)
  const count = events.filter(
    (e) => e.startMin < s.startHour * 60 || e.endMin > s.endHour * 60,
  ).length
  return {
    count,
    hidden: hidden.length,
    clipped: count - hidden.length,
    hiddenByDay: events.filter((e) => !s.visibleDays.includes(e.day)).length,
  }
}
export function expand(
  events: ScheduleEvent[],
  range?: Pick<ScheduleSettings, 'startHour' | 'endHour'>,
) {
  if (!events.length) return { startHour: range?.startHour ?? 8, endHour: range?.endHour ?? 22 }
  return {
    startHour: Math.floor(
      events.reduce((m, e) => Math.min(m, e.startMin), (range?.startHour ?? 24) * 60) / 60,
    ),
    endHour: Math.ceil(
      events.reduce((m, e) => Math.max(m, e.endMin), (range?.endHour ?? 0) * 60) / 60,
    ),
  }
}
export function move(event: ScheduleEvent, day: DayOfWeek, minute: number) {
  const duration = event.endMin - event.startMin
  const startMin = clamp(minute, 0, 1440 - duration)
  return { ...event, day, startMin, endMin: startMin + duration }
}
export function resize(event: ScheduleEvent, edge: 'top' | 'bottom', minute: number) {
  return edge === 'top'
    ? { ...event, startMin: clamp(minute, 0, event.endMin - 15) }
    : { ...event, endMin: clamp(minute, event.startMin + 15, 1440) }
}
