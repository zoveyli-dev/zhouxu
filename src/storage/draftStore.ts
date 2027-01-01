import type { DayOfWeek } from '../types/schedule'

export const draftPrefKey = 'zhouxu.pref.keepDraft.v1'
export const draftDataKey = 'zhouxu.newEventDraft.v1'

export interface EventDraft {
  title: string
  selected: DayOfWeek[]
  start: string
  end: string
  colorId: string
  location: string
  notes: string
  linked: boolean
}

const isDay = (v: unknown): v is DayOfWeek =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6

export function getKeepDraft(): boolean {
  try {
    const raw = localStorage.getItem(draftPrefKey)
    if (raw === '0') return false
    return true
  } catch {
    return true
  }
}

export function setKeepDraft(enabled: boolean): void {
  try {
    localStorage.setItem(draftPrefKey, enabled ? '1' : '0')
    if (!enabled) localStorage.removeItem(draftDataKey)
  } catch {
    /* 忽略存储受限异常，保持界面可用 */
  }
}

export function loadEventDraft(): EventDraft | null {
  try {
    const raw = localStorage.getItem(draftDataKey)
    if (!raw) return null
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null
    const d = data as Record<string, unknown>
    if (
      typeof d.title !== 'string' ||
      !Array.isArray(d.selected) ||
      !d.selected.every(isDay) ||
      typeof d.start !== 'string' ||
      typeof d.end !== 'string' ||
      typeof d.colorId !== 'string' ||
      typeof d.location !== 'string' ||
      typeof d.notes !== 'string' ||
      typeof d.linked !== 'boolean'
    )
      return null
    return {
      title: d.title,
      selected: Array.from(new Set(d.selected)),
      start: d.start,
      end: d.end,
      colorId: d.colorId,
      location: d.location,
      notes: d.notes,
      linked: d.linked,
    }
  } catch {
    return null
  }
}

export function saveEventDraft(draft: EventDraft): void {
  try {
    localStorage.setItem(draftDataKey, JSON.stringify(draft))
  } catch {
    /* 忽略存储配额异常 */
  }
}

export function clearEventDraft(): void {
  try {
    localStorage.removeItem(draftDataKey)
  } catch {
    /* 忽略存储受限异常 */
  }
}

export function hasDraftContent(
  draft: EventDraft,
  initial: { day: DayOfWeek; start: string; end: string; colorId: string },
): boolean {
  if (draft.title.trim() || draft.location.trim() || draft.notes.trim()) return true
  if (draft.start !== initial.start || draft.end !== initial.end) return true
  if (draft.colorId !== initial.colorId) return true
  if (draft.selected.length !== 1 || draft.selected[0] !== initial.day) return true
  return false
}
