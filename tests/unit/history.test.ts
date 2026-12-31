import { it, expect } from 'vitest'
import { push, empty, step, type History } from '../../src/domain/history'
import { initial, makeSchedule } from '../../src/domain/constants'
import { append } from '../../src/domain/backup'
import { reducer } from '../../src/state/useWorkspace'
it('AC-05 仅保留最近 50 步，撤销后编辑清空重做栈', () => {
  const e = initial().schedules[0].events[0]
  let h: History = empty
  for (let i = 0; i < 60; i++) h = push(h, [{ ...e, title: String(i) }])
  expect(h.past).toHaveLength(50)
  expect(h.past[0][0].title).toBe('10')
  const prev = step(h, [], 'undo')!
  expect(prev.events[0].title).toBe('59')
  expect(step(prev.history, prev.events, 'redo')?.events).toEqual([])
  expect(push(prev.history, []).future).toEqual([])
  expect(empty.past).toHaveLength(0)
})
it('AC-05 切换后只撤销当前周的日程', () => {
  const now = new Date().toISOString()
  const a = reducer(
    { data: initial(), histories: new Map(), notice: '' },
    { type: 'edit', patch: { events: [] }, now },
  )
  const b = reducer(a, {
    type: 'replace',
    data: append(a.data, makeSchedule('新周')),
    reset: false,
    now,
  })
  expect(reducer(b, { type: 'undo', now })).toBe(b)
  const back = reducer(b, { type: 'replace', data: a.data, reset: false, now })
  expect(reducer(back, { type: 'undo', now }).data.schedules[0].events.length).toBeGreaterThan(0)
})
