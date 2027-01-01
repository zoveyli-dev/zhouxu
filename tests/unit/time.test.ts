import { it, expect } from 'vitest'
import { initial, makeSchedule } from '../../src/domain/constants'
import {
  validHours,
  parseTime,
  format,
  formatDuration,
  normalizeTimeInput,
  validSlot,
  snap,
  move,
  resize,
  outside,
  expand,
  suggestSlot,
  fitClickSlot,
  buildStartOptions,
  buildEndOptions,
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
it('智能推荐空闲时段、点击空隙贴合与时间候选列表', () => {
  const blank = makeSchedule('空白', 'blank')
  expect(suggestSlot(blank, new Date(2027, 0, 4, 15, 10))).toEqual({
    day: 1,
    startMin: 480,
    endMin: 540,
  })
  // 在空白表刚排了周一 08:00-09:00（即使今天是周六），下一次仍留在周一并顺延到 09:00-10:00
  blank.events = [{ ...initial().schedules[0].events[0], day: 1, startMin: 480, endMin: 540 }]
  expect(suggestSlot(blank, new Date(2027, 0, 2, 15, 10))).toEqual({
    day: 1,
    startMin: 540,
    endMin: 600,
  })
  const sample = initial().schedules[0]
  // 周一 09:10：09:00-10:00、10:30-12:00 占用，首个 60 分钟空闲在 12:00-13:00
  expect(suggestSlot(sample, new Date(2027, 0, 4, 9, 10))).toEqual({
    day: 1,
    startMin: 720,
    endMin: 780,
  })
  expect(fitClickSlot(sample.events, 1, 600, 1320)).toBe(630)
  expect(fitClickSlot(sample.events, 1, 720, 1320)).toBe(780)
  expect(formatDuration(30)).toBe('30分钟')
  expect(formatDuration(90)).toBe('1.5小时')
  expect(formatDuration(75)).toBe('1小时15分')
  expect(normalizeTimeInput('9:00')).toBe('09:00')
  expect(normalizeTimeInput('0930')).toBe('09:30')
  expect(normalizeTimeInput('9：30')).toBe('09:30')
  const visibleStarts = buildStartOptions(8, 22, 15, false, 540)
  expect(visibleStarts[0]).toBe(480)
  expect(visibleStarts.at(-1)).toBe(1305)
  const allStarts = buildStartOptions(8, 22, 15, true, 540)
  expect(allStarts[0]).toBe(0)
  expect(allStarts.at(-1)).toBe(1425)
  const ends = buildEndOptions(540, 22, 30, false, 600, 615)
  expect(ends[0]).toBe(555)
  expect(ends).toContain(615)
  expect(ends.every((m) => m > 540 && m <= 1440)).toBe(true)
})
