import type { ScheduleEvent } from '../types/schedule'
type Snapshot = ScheduleEvent[]
export type History = { past: Snapshot[]; future: Snapshot[] }
export const empty: History = { past: [], future: [] }
export function push(h: History, current: Snapshot): History {
  return { past: [...h.past.slice(-49), current], future: [] }
}
export function step(h: History, current: Snapshot, action: 'undo' | 'redo') {
  const from = action === 'undo' ? 'past' : 'future'
  const to = action === 'undo' ? 'future' : 'past'
  const events = h[from].at(-1)
  if (!events) return
  return { events, history: { ...h, [from]: h[from].slice(0, -1), [to]: [...h[to], current] } }
}
