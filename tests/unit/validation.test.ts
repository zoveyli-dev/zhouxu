import { expect, it } from 'vitest'
import { initial } from '../../src/domain/constants'
import { validEvent, validWorkspace, validSettings } from '../../src/domain/validation'
it('AC-03 拦截无效星期与显示选项', () => {
  const s = initial().schedules[0].settings
  for (const patch of [
    { visibleDays: [] },
    { visibleDays: [1, 1] },
    { visibleDays: [7] },
    { density: 'other' },
    { theme: 'toString' },
    { snapMinutes: 10 },
    { timeFormat: '1h' },
  ])
    expect(validSettings(Object.assign({}, s, patch))).toBe(false)
})
it('AC-04 校验标题、时间、星期和分类引用', () => {
  const w = initial(),
    e = w.schedules[0].events[0]
  for (const patch of [
    { title: ' ' },
    { startMin: 599 },
    { endMin: 1441 },
    { day: 3.5 },
    { notes: null },
    { location: 9 },
  ])
    expect(validEvent(Object.assign({}, e, patch))).toBe(false)
  e.colorId = '未知'
  expect(validWorkspace(w)).toBe(false)
})
