import { expect, it } from 'vitest'
import { backup, importBackup, append } from '../../src/domain/backup'
import { initial, makeSchedule } from '../../src/domain/constants'
it('AC-10 工作区全量往返和单套合并避开标识冲突', () => {
  const w = append(initial(), makeSchedule('新课表', 'college'))
  expect(importBackup(initial(), backup(w, false), true)).toEqual(w)
  const merged = importBackup(w, backup(w, true), false)
  expect(merged.schedules).toHaveLength(3)
  expect(merged.activeScheduleId).not.toBe(w.activeScheduleId)
  expect(merged.schedules[2].events).toEqual(w.schedules[1].events)
})
it('AC-10 格式、版本、重复标识、字段损坏拒绝且原件不变', () => {
  const w = initial(),
    before = backup(w, false),
    s = w.schedules[0]
  for (const patch of [
    { schemaVersion: 2 },
    { activeScheduleId: 'x' },
    { schedules: [s, s] },
    { schedules: [null] },
    ...['categories', 'notes', 'events', 'todos', 'settings'].map((k) => ({
      schedules: [{ ...s, [k]: undefined }],
    })),
  ]) {
    expect(() => importBackup(w, JSON.stringify({ ...w, ...patch }), true)).toThrow()
  }
  expect(() => importBackup(w, 'broken', false)).toThrow()
  expect(backup(w, false)).toBe(before)
})
