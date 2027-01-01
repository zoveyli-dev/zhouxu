import type {
  DayOfWeek,
  ScheduleEvent,
  ScheduleSettings,
  TimeFormat,
  WeeklySchedule,
} from '../types/schedule'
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
export function formatDuration(minutes: number) {
  if (minutes < 60) return minutes + '分钟'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!m) return h + '小时'
  if (m === 30) return h + '.5小时'
  return h + '小时' + m + '分'
}
export function parseTime(text: string) {
  if (!/^(?:[01]?\d|2[0-3]):[0-5]\d$|^24:00$/.test(text)) return NaN
  const [h, m] = text.split(':').map(Number)
  return h * 60 + m
}
export function normalizeTimeInput(text: string) {
  const clean = text.trim().replace('：', ':')
  if (/^\d{3,4}$/.test(clean)) {
    const padded = clean.padStart(4, '0')
    const candidate = padded.slice(0, 2) + ':' + padded.slice(2)
    const m = parseTime(candidate)
    if (Number.isFinite(m)) return format(m)
  }
  const m = parseTime(clean)
  return Number.isFinite(m) ? format(m) : text.trim()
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
export function isOccupied(
  events: ScheduleEvent[],
  day: DayOfWeek,
  minute: number,
  excludeId?: string,
) {
  return events.some(
    (e) => e.day === day && e.id !== excludeId && e.startMin <= minute && minute < e.endMin,
  )
}
export function nextEventAfter(
  events: ScheduleEvent[],
  day: DayOfWeek,
  startMin: number,
  excludeId?: string,
) {
  return events
    .filter((e) => e.day === day && e.id !== excludeId && e.startMin > startMin)
    .sort((a, b) => a.startMin - b.startMin)[0]
}
export function fitClickSlot(
  events: ScheduleEvent[],
  day: DayOfWeek,
  clickStart: number,
  viewEnd: number,
) {
  const defaultEnd = Math.min(viewEnd, clickStart + 60)
  if (isOccupied(events, day, clickStart)) return Math.max(clickStart + 15, defaultEnd)
  const next = nextEventAfter(events, day, clickStart)
  if (next && next.startMin < defaultEnd && next.startMin - clickStart >= 15) return next.startMin
  return Math.max(clickStart + 15, defaultEnd)
}
function findFreeSlot(
  events: ScheduleEvent[],
  day: DayOfWeek,
  from: number,
  to: number,
  duration: number,
  step: number,
) {
  const dayEvents = events.filter((e) => e.day === day)
  for (let startMin = from; startMin + duration <= to; startMin += step) {
    const endMin = startMin + duration
    if (!dayEvents.some((e) => e.startMin < endMin && startMin < e.endMin))
      return { day, startMin, endMin }
  }
  return null
}
export function suggestSlot(s: WeeklySchedule, now = new Date()) {
  const { startHour, endHour, snapMinutes: step } = s.settings
  const visibleDays = visible(s.settings)
  const viewStart = startHour * 60
  const viewEnd = endHour * 60
  const defaultDuration = Math.min(60, Math.max(15, viewEnd - viewStart))
  if (!s.events.length) {
    return {
      day: visibleDays[0],
      startMin: viewStart,
      endMin: Math.min(viewEnd, viewStart + defaultDuration),
    }
  }
  const today = now.getDay() as DayOfWeek
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const nextStep = Math.ceil(nowMin / step) * step
  const todayHasEvents = s.events.some((e) => e.day === today)
  const lastDay = s.events.at(-1)?.day
  const primaryDay =
    visibleDays.includes(today) && todayHasEvents
      ? today
      : lastDay !== undefined && visibleDays.includes(lastDay)
        ? lastDay
        : visibleDays[0]
  const orderedDays = [primaryDay, ...visibleDays.filter((d) => d !== primaryDay)]
  for (const duration of [defaultDuration, Math.min(30, defaultDuration), 15]) {
    if (duration < 15) continue
    for (const day of orderedDays) {
      if (day === today && todayHasEvents) {
        const afterNow = clamp(nextStep, viewStart, Math.max(viewStart, viewEnd - duration))
        const hitNow = findFreeSlot(s.events, day, afterNow, viewEnd, duration, step)
        if (hitNow) return hitNow
      }
      const hitDay = findFreeSlot(s.events, day, viewStart, viewEnd, duration, step)
      if (hitDay) return hitDay
    }
  }
  const fallbackStart =
    primaryDay === today && todayHasEvents ? clamp(nextStep, viewStart, viewEnd - 15) : viewStart
  return {
    day: primaryDay,
    startMin: fallbackStart,
    endMin: Math.min(viewEnd, Math.max(fallbackStart + 15, fallbackStart + defaultDuration)),
  }
}
export function buildStartOptions(
  startHour: number,
  endHour: number,
  step: number,
  showAll: boolean,
  currentMin: number,
) {
  const from = showAll ? 0 : startHour * 60
  const to = showAll ? 1425 : Math.min(1425, Math.max(from, endHour * 60 - step))
  const list = new Set<number>()
  for (let m = from; m <= to; m += step) list.add(m)
  if (Number.isFinite(currentMin) && currentMin >= 0 && currentMin <= 1425) list.add(currentMin)
  return Array.from(list).sort((a, b) => a - b)
}
export function buildEndOptions(
  startMin: number,
  endHour: number,
  step: number,
  showAll: boolean,
  currentEndMin: number,
  nextStart?: number,
) {
  const base = Number.isFinite(startMin) && startMin >= 0 && startMin < 1440 ? startMin : 0
  const list = new Set<number>()
  for (const delta of [15, 30, 45, 60, 90, 120]) {
    if (base + delta <= 1440) list.add(base + delta)
  }
  const limit = showAll ? 1440 : Math.min(1440, Math.max(endHour * 60, base + 120))
  const firstStep = Math.ceil((base + 15) / step) * step
  for (let m = firstStep; m <= limit; m += step) {
    if (m > base && m <= 1440) list.add(m)
  }
  if (nextStart && nextStart >= base + 15 && nextStart <= 1440) list.add(nextStart)
  if (Number.isFinite(currentEndMin) && currentEndMin > base && currentEndMin <= 1440)
    list.add(currentEndMin)
  if (limit === 1440 || base >= 1425) list.add(1440)
  return Array.from(list).sort((a, b) => a - b)
}
