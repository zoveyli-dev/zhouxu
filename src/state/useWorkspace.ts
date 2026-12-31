import { useEffect, useReducer, useState } from 'react'
import type { WeeklySchedule, WorkspaceData } from '../types/schedule'
import { empty, push, step, type History } from '../domain/history'
import { load, save } from '../storage/localStore'

export type Update = (patch: Partial<WeeklySchedule>) => void
type State = { data: WorkspaceData; notice: string; histories: Map<string, History> }
type Change =
  | { type: 'replace'; data: WorkspaceData; reset: boolean }
  | { type: 'edit'; patch: Partial<WeeklySchedule> }
  | { type: 'undo' | 'redo' }
const active = (data: WorkspaceData) => data.schedules.find((s) => s.id === data.activeScheduleId)!
export function reducer(state: State, change: Change & { now: string }): State {
  const histories = new Map(state.histories)
  if (change.type === 'replace') {
    if (change.reset) histories.clear()
    for (const id of histories.keys())
      if (!change.data.schedules.some((s) => s.id === id)) histories.delete(id)
    return { ...state, data: change.data, histories }
  }
  const current = active(state.data)
  const h = histories.get(current.id) ?? empty
  let patch: Partial<WeeklySchedule>
  if (change.type === 'edit') {
    patch = change.patch
    if (patch.events && patch.events !== current.events)
      histories.set(current.id, push(h, current.events))
  } else {
    const moved = step(h, current.events, change.type)
    if (!moved) return state
    patch = { events: moved.events }
    histories.set(current.id, moved.history)
  }
  const schedules = state.data.schedules.map((s) =>
    s === current ? { ...s, ...patch, updatedAt: change.now } : s,
  )
  return { ...state, data: { ...state.data, schedules }, histories }
}
export function useWorkspace() {
  const [state, dispatch] = useReducer(reducer, null, () => ({
    ...load(),
    histories: new Map<string, History>(),
  }))
  const { data, notice, histories } = state
  const [saved, setSaved] = useState(true)
  useEffect(() => {
    setSaved(save(data))
  }, [data])
  const change = (action: Change) => dispatch({ ...action, now: new Date().toISOString() })
  const current = active(data)
  return {
    data,
    notice,
    saved,
    current,
    history: histories.get(current.id) ?? empty,
    edit: (patch: Partial<WeeklySchedule>) => change({ type: 'edit', patch }),
    replace: (data: WorkspaceData, reset = false) => change({ type: 'replace', data, reset }),
    travel: (type: 'undo' | 'redo') => change({ type }),
  }
}
