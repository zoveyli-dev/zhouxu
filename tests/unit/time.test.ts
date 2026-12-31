import { it, expect } from 'vitest'
import { initial } from '../../src/domain/constants'
import {
  validHours,
  parseTime,
  format,
  validSlot,
  snap,
  move,
  resize,
  outside,
  expand,
} from '../../src/domain/time'
const s = initial().schedules[0]
it('AC-02 枚举所有整点区间并拒绝小数、反序和越界', () => {
  for (let a = -1; a <= 25; a++)
    for (let b = -1; b <= 25; b++) expect(validHours(a, b)).toBe(a >= 0 && b <= 24 && a < b)
  expect(validHours(1.5, 2)).toBe(false)
  for (let m = 0; m <= 1440; m++) expect(parseTime(format(m))).toBe(m)
  expect(parseTime('24:01')).toBeNaN()
  expect(format(0, '12h')).toBe('凌晨12:00')
  expect(format(1440, '12h')).toBe('次日凌晨12:00')
})
it('AC-02 完全隐藏与上下边界裁切的计数和展开', () => {
  const events = [
    [480, 540],
    [540, 620],
    [600, 660],
    [630, 720],
    [660, 750],
  ].map(([startMin, endMin]) => ({ ...s.events[0], startMin, endMin }))
  expect(outside(events, { ...s.settings, startHour: 10, endHour: 11 })).toMatchObject({
    hidden: 2,
    clipped: 2,
    count: 4,
  })
  expect(expand(events)).toEqual({ startHour: 8, endHour: 13 })
})
it('AC-05 吸附、跨日移动、双端拉伸边界及最短时长', () => {
  const item = s.events[0]
  expect(snap(549, 15)).toBe(555)
  expect(snap(549, 30)).toBe(540)
  expect(move(item, 0, -60)).toMatchObject({ day: 0, startMin: 0, endMin: 60 })
  expect(move(item, 3, 1430)).toMatchObject({ day: 3, startMin: 1380, endMin: 1440 })
  expect(resize(item, 'top', -1).startMin).toBe(0)
  expect(resize(item, 'bottom', 1800).endMin).toBe(1440)
  expect(resize(item, 'top', 700).startMin).toBe(585)
  expect(resize(item, 'bottom', 340).endMin).toBe(555)
  expect(validSlot(1426, 1440)).toBe(false)
})
