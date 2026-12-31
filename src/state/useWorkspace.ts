import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import type { WeeklySchedule, WorkspaceData } from '../types/schedule'
import { empty, push, step, type History } from '../domain/history'
import { load, persist, key, type SaveStatus } from '../storage/localStore'

export type Update = (patch: Partial<WeeklySchedule>) => void
type State = {
  data: WorkspaceData
  notice: string
  histories: Map<string, History<WeeklySchedule>>
  lastNote?: number
  checkpoint?: boolean
}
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
    return {
      ...state,
      data: change.data,
      histories,
      lastNote: undefined,
      checkpoint:
        change.reset || !change.data.schedules.some((s) => s.id === state.data.activeScheduleId),
    }
  }
  const current = active(state.data)
  const h = histories.get(current.id) ?? empty
  let patch: Partial<WeeklySchedule>
  let lastNote: number | undefined
  let checkpoint = false
  if (change.type === 'edit') {
    patch = change.patch
    checkpoint = !!patch.events && (patch.events.length < current.events.length || !!patch.todos)
    if (Object.keys(patch).length === 1 && patch.notes !== undefined)
      lastNote = Date.parse(change.now)
    if (!lastNote || !state.lastNote || lastNote - state.lastNote > 1000)
      histories.set(current.id, push(h, current))
  } else {
    const moved = step(h, current, change.type)
    if (!moved) return state
    patch = moved.events
    histories.set(current.id, moved.history)
  }
  const schedules = state.data.schedules.map((s) =>
    s === current ? { ...s, ...patch, updatedAt: change.now } : s,
  )
  return { ...state, data: { ...state.data, schedules }, histories, lastNote, checkpoint }
}
export function useWorkspace() {
  const [initial] = useState(load)
  const base = useRef({ raw: initial.raw })
  const [state, dispatch] = useReducer(reducer, {
    data: initial.data,
    notice: initial.notice,
    histories: new Map(),
  })
  const { data, notice, histories } = state
  const pending = useRef(0)
  const synced = useRef<WorkspaceData | undefined>(undefined)
  const [status, setStatus] = useState<SaveStatus>('saved')
  useEffect(() => {
    function check(e: StorageEvent) {
      if (e.key !== key && e.key !== null) return
      const update = load()
      if (update.raw === base.current.raw) return
      if (
        !update.raw ||
        update.notice ||
        pending.current ||
        status === 'conflict' ||
        status === 'failed' ||
        document.querySelector(
          'dialog[open],.preview,.batch,.task-form input:not(:placeholder-shown)',
        )
      ) {
        setStatus('conflict')
        return
      }
      base.current.raw = update.raw
      synced.current = update.data
      dispatch({ type: 'replace', reset: true, data: update.data, now: new Date().toISOString() })
    }
    function beforeLeave(e: BeforeUnloadEvent) {
      if (pending.current || status === 'conflict' || status === 'failed') {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('storage', check)
    window.addEventListener('beforeunload', beforeLeave)
    return () => {
      window.removeEventListener('storage', check)
      window.removeEventListener('beforeunload', beforeLeave)
    }
  }, [status])
  useLayoutEffect(() => {
    if (
      data === synced.current ||
      (data === initial.data && !initial.notice && initial.raw !== null)
    )
      return
    pending.current++
    setStatus('pending')
    function finish(result: SaveStatus) {
      pending.current--
      if (!pending.current) setStatus(result)
    }
    const write = () => finish(persist(data, base.current, !!state.checkpoint))
    if (navigator.locks) void navigator.locks.request(key, write).catch(() => finish('failed'))
    else write()
  }, [data, initial, state.checkpoint])
  const change = (action: Change) => dispatch({ ...action, now: new Date().toISOString() })
  const current = active(data)
  return {
    data,
    notice,
    saved: status === 'saved' || status === 'limited',
    status,
    current,
    history: histories.get(current.id) ?? empty,
    edit: (patch: Partial<WeeklySchedule>) => change({ type: 'edit', patch }),
    replace: (data: WorkspaceData, reset = false) => change({ type: 'replace', data, reset }),
    travel: (type: 'undo' | 'redo') => change({ type }),
  }
}
