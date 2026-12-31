import type {
  ScheduleSettings,
  ScheduleEvent,
  WorkspaceData,
  WeeklySchedule,
} from '../types/schedule'
import { validHours, validSlot } from './time'
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)
const named = (v: unknown) => typeof v === 'string' && v.trim().length > 0
const optional = (v: unknown) => v === undefined || typeof v === 'string'
const date = (v: unknown) => typeof v === 'string' && Number.isFinite(Date.parse(v))
const day = (v: number) => Number.isInteger(v) && v >= 0 && v <= 6
const color = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
function unique(items: { id: string }[]) {
  return (
    items.every((i) => i && named(i.id)) && new Set(items.map((i) => i.id)).size === items.length
  )
}
export function validSettings(s: ScheduleSettings) {
  return (
    !!s &&
    validHours(s.startHour, s.endHour) &&
    [0, 1].includes(s.weekStartsOn) &&
    Array.isArray(s.visibleDays) &&
    s.visibleDays.length > 0 &&
    s.visibleDays.every(day) &&
    new Set(s.visibleDays).size === s.visibleDays.length &&
    ['12h', '24h'].includes(s.timeFormat) &&
    [15, 30].includes(s.snapMinutes) &&
    ['compact', 'comfortable', 'spacious'].includes(s.density) &&
    ['clear', 'warm', 'night', 'mint'].includes(s.theme) &&
    [s.fit, s.showNow, s.showTime, s.showLocation].every(
      (v) => v === undefined || typeof v === 'boolean',
    ) &&
    (s.cardStyle === undefined || ['soft', 'outline', 'solid'].includes(s.cardStyle)) &&
    (s.fontSize === undefined || [12, 13, 14, 15, 16].includes(s.fontSize)) &&
    (s.radius === undefined || [0, 4, 8, 12].includes(s.radius)) &&
    typeof s.showLegend === 'boolean'
  )
}
export function validEvent(e: ScheduleEvent) {
  return (
    !!e &&
    named(e.id) &&
    (e.seriesId === undefined || named(e.seriesId)) &&
    day(e.day) &&
    validSlot(e.startMin, e.endMin) &&
    named(e.title) &&
    optional(e.location) &&
    optional(e.notes) &&
    named(e.colorId)
  )
}
function validSchedule(s: WeeklySchedule) {
  return (
    named(s.name) &&
    optional(s.subtitle) &&
    date(s.createdAt) &&
    date(s.updatedAt) &&
    validSettings(s.settings) &&
    Array.isArray(s.categories) &&
    s.categories.length >= 1 &&
    unique(s.categories) &&
    s.categories.every((c) => named(c.name) && color(c.bg) && color(c.border) && color(c.text)) &&
    Array.isArray(s.events) &&
    unique(s.events) &&
    s.events.every((e) => validEvent(e) && s.categories.some((c) => c.id === e.colorId)) &&
    Array.isArray(s.todos) &&
    unique(s.todos) &&
    s.todos.every((t) => named(t.text) && typeof t.completed === 'boolean' && date(t.createdAt)) &&
    typeof s.notes === 'string'
  )
}
export function validWorkspace(v: unknown): v is WorkspaceData {
  return (
    object(v) &&
    v.schemaVersion === 1 &&
    Array.isArray(v.schedules) &&
    v.schedules.length > 0 &&
    unique(v.schedules) &&
    v.schedules.every(validSchedule) &&
    v.schedules.some((s) => s.id === v.activeScheduleId)
  )
}
