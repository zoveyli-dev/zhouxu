import type { ScheduleEvent } from '../types/schedule'
export type History<T = ScheduleEvent[]> = { past: T[]; future: T[] }
export const empty: History<never> = { past: [], future: [] }
export function push<T>(h: History<T>, current: T): History<T> {
  return { past: [...h.past.slice(-49), current], future: [] }
}
export function step<T>(h: History<T>, current: T, action: 'undo' | 'redo') {
  const from = action === 'undo' ? 'past' : 'future'
  const to = action === 'undo' ? 'future' : 'past'
  const events = h[from].at(-1)
  if (!events) return
  return { events, history: { ...h, [from]: h[from].slice(0, -1), [to]: [...h[to], current] } }
}
