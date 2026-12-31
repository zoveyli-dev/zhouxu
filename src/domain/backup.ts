import type { WorkspaceData, WeeklySchedule } from '../types/schedule'
import { makeSchedule, uid } from './constants'
import { validWorkspace } from './validation'

export function cloneSchedule(s: WeeklySchedule, name = s.name): WeeklySchedule {
  const copy = structuredClone(s)
  const now = new Date().toISOString()
  return {
    ...copy,
    id: uid(),
    name,
    createdAt: now,
    updatedAt: now,
    events: copy.events.map((e) => ({ ...e, id: uid() })),
    todos: copy.todos.map((t) => ({ ...t, id: uid() })),
  }
}
export function append(w: WorkspaceData, s: WeeklySchedule): WorkspaceData {
  return { ...w, schedules: [...w.schedules, s], activeScheduleId: s.id }
}
export function removeCurrent(w: WorkspaceData): WorkspaceData {
  const schedules = w.schedules.filter((s) => s.id !== w.activeScheduleId)
  if (!schedules.length) schedules.push(makeSchedule('我的一周'))
  return { ...w, schedules, activeScheduleId: schedules[0].id }
}
export function backup(w: WorkspaceData, single: boolean) {
  return JSON.stringify(
    single ? { ...w, schedules: w.schedules.filter((s) => s.id === w.activeScheduleId) } : w,
    null,
    2,
  )
}
export function importBackup(w: WorkspaceData, text: string, overwrite: boolean): WorkspaceData {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw Error('备份文件不是有效的 JSON，请检查文件内容。')
  }
  if (!validWorkspace(data)) throw Error('备份版本、字段或日程数据无效，未导入任何内容。')
  if (overwrite) return data
  const additions = data.schedules.map((s) => ({ ...s, id: uid() }))
  const selected = data.schedules.findIndex((s) => s.id === data.activeScheduleId)
  return {
    ...w,
    schedules: [...w.schedules, ...additions],
    activeScheduleId: additions[selected].id,
  }
}
