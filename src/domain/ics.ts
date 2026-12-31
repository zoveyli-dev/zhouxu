import type { DayOfWeek, ScheduleEvent, WeeklySchedule } from '../types/schedule'
import { uid } from './constants'
import { clamp, pad } from './time'
const codes = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const escapeText = (v: string) =>
  v
    .replace(/\\/g, '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, '\\$&')
const unescapeText = (v: string) =>
  v.replace(/\\([\\,;nN])/g, (_, c: string) => (/[nN]/.test(c) ? '\n' : c))
function fold(line: string) {
  const encoder = new TextEncoder()
  let result = '',
    bytes = 0
  for (const char of line) {
    const size = encoder.encode(char).length
    if (bytes + size > 75) {
      result += '\r\n '
      bytes = 1
    }
    result += char
    bytes += size
  }
  return result
}
function stamp(date: Date, minute: number) {
  const d = new Date(date)
  if (minute === 1440) d.setDate(d.getDate() + 1)
  return (
    d.getFullYear() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    'T' +
    pad(Math.floor(minute / 60) % 24) +
    pad(minute % 60) +
    '00'
  )
}
export function calendar(s: WeeklySchedule, now = new Date()) {
  const first = s.settings.weekStartsOn
  const mondayOffset = (now.getDay() - first + 7) % 7
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ZhouXu//WeeklySchedule//ZH',
    'CALSCALE:GREGORIAN',
  ]
  for (const e of s.events) {
    const d = new Date(now)
    d.setDate(d.getDate() - mondayOffset + ((e.day - first + 7) % 7))
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + escapeText(e.id) + '@zhouxu.local',
      'DTSTAMP:' + now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART:' + stamp(d, e.startMin),
      'DTEND:' + stamp(d, e.endMin),
      'RRULE:FREQ=WEEKLY;BYDAY=' + codes[e.day],
      'SUMMARY:' + escapeText(e.title),
    )
    if (e.location) lines.push('LOCATION:' + escapeText(e.location))
    if (e.notes) lines.push('DESCRIPTION:' + escapeText(e.notes))
    lines.push('END:VEVENT')
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n')
}
function invalid(): never {
  throw Error('日历文件无效，请检查事件标题、日期、起止时间和重复规则。')
}
function parseStamp(value: string) {
  const m = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(Z?)$/.exec(value)
  if (!m) invalid()
  const [y, month, d, h, min, sec] = m.slice(1, 7).map(Number)
  const utc = new Date(Date.UTC(y, month - 1, d, h, min, sec))
  if (
    utc.getUTCFullYear() !== y ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== d ||
    h > 23 ||
    min > 59 ||
    sec > 59
  )
    invalid()
  const date = m[7] ? utc : new Date(y, month - 1, d, h, min, sec)
  return {
    date,
    minute: date.getHours() * 60 + date.getMinutes(),
    day: date.getDay(),
    ordinal: Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
    shift: m[7]
      ? Math.round(
          Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000 -
            Math.floor(+utc / 86400000),
        )
      : 0,
  }
}
function recurrence(value: string | undefined, day: number, shift: number) {
  if (value === undefined) return [day as DayOfWeek]
  const fields = new Map<string, string>()
  for (const part of value.toUpperCase().split(';')) {
    const match = /^([A-Z]+)=([^=;]+)$/.exec(part)
    if (!match || fields.has(match[1])) invalid()
    fields.set(match[1], match[2])
  }
  if (!/^(SECONDLY|MINUTELY|HOURLY|DAILY|WEEKLY|MONTHLY|YEARLY)$/.test(fields.get('FREQ') ?? ''))
    invalid()
  for (const k of ['COUNT', 'INTERVAL'])
    if (fields.has(k) && !/^[1-9]\d*$/.test(fields.get(k)!)) invalid()
  const byday = fields.get('BYDAY')
  if (!byday) return [day as DayOfWeek]
  return [
    ...new Set(
      byday.split(',').map((code) => {
        const i = codes.indexOf(code)
        if (i < 0) invalid()
        return ((i + shift + 7) % 7) as DayOfWeek
      }),
    ),
  ]
}
export function parseCalendar(text: string, colorId: string) {
  const lines = text
    .replace(/^\uFEFF/, '')
    .replace(/\r?\n[ \t]/g, '')
    .split(/\r?\n/)
    .filter((l) => l.trim())
  if (
    lines.shift()?.toUpperCase() !== 'BEGIN:VCALENDAR' ||
    lines.pop()?.toUpperCase() !== 'END:VCALENDAR'
  )
    invalid()
  const stack: string[] = []
  const events: ScheduleEvent[] = []
  let fields = new Map<string, string>(),
    adjusted = 0
  for (const line of lines) {
    const pos = line.indexOf(':')
    if (pos < 1) invalid()
    const key = line.slice(0, pos).split(';')[0].toUpperCase()
    const value = line.slice(pos + 1)
    if (!/^[A-Z0-9-]+$/.test(key)) invalid()
    if (key === 'BEGIN') {
      const kind = value.toUpperCase()
      if (!kind || kind === 'VCALENDAR' || (kind === 'VEVENT' && stack.length)) invalid()
      if (kind === 'VEVENT') fields = new Map()
      stack.push(kind)
    } else if (key === 'END') {
      if (stack.pop() !== value.toUpperCase()) invalid()
      if (value.toUpperCase() !== 'VEVENT') continue
      const title = unescapeText(fields.get('SUMMARY') ?? '').trim()
      const a = parseStamp(fields.get('DTSTART') ?? ''),
        b = parseStamp(fields.get('DTEND') ?? '')
      if (!title || b.date <= a.date) invalid()
      const startMin = Math.min(1425, a.minute)
      const rawEnd = (b.ordinal - a.ordinal) * 1440 + b.minute
      const endMin = clamp(rawEnd, startMin + 15, 1440)
      for (const day of recurrence(fields.get('RRULE'), a.day, a.shift)) {
        if (startMin !== a.minute || endMin !== rawEnd) adjusted++
        events.push({
          id: uid(),
          title,
          day,
          startMin,
          endMin,
          colorId,
          location: unescapeText(fields.get('LOCATION') ?? ''),
          notes: unescapeText(fields.get('DESCRIPTION') ?? ''),
        })
      }
    } else if (
      stack.at(-1) === 'VEVENT' &&
      ['SUMMARY', 'DTSTART', 'DTEND', 'LOCATION', 'DESCRIPTION', 'RRULE'].includes(key)
    ) {
      if (fields.has(key)) invalid()
      fields.set(key, value)
    } else if (!stack.length && key === 'VERSION' && value !== '2.0') invalid()
  }
  if (stack.length) invalid()
  if (!events.length) throw Error('日历中没有可导入的事件。')
  return { events, adjusted }
}
