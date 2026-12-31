// @vitest-environment jsdom
import { it, expect, afterEach, vi } from 'vitest'
import { stats } from '../../src/domain/stats'
import { expand } from '../../src/domain/time'
import { initial } from '../../src/domain/constants'
import { key, versions, persist, overwriteLatest } from '../../src/storage/localStore'
import { validWorkspace } from '../../src/domain/validation'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})
it('可见时段的嵌套、相邻、链式与越界统计', () => {
  const s = initial().schedules[0]
  s.settings = { ...s.settings, startHour: 9, endHour: 14, visibleDays: [1] }
  s.events = [
    [510, 630],
    [555, 585],
    [600, 660],
    [660, 690],
    [720, 870],
  ].map(([startMin, endMin], i) => ({ ...s.events[0], id: String(i), startMin, endMin }))
  s.events.push({ ...s.events[0], day: 2, id: 'hidden' })
  const result = stats(s)
  expect(result).toMatchObject({ total: 330, occupied: 270, count: 2, free: 30 })
  expect(result.daily[0].gaps).toEqual([[690, 720]])
  expect(stats({ ...s, events: [] })).toMatchObject({ total: 0, free: 300, occupied: 0, count: 0 })
  expect(expand([], { startHour: 5, endHour: 20 })).toEqual({ startHour: 5, endHour: 20 })
  expect(expand(s.events, { startHour: 6, endHour: 12 })).toEqual({ startHour: 6, endHour: 15 })
})
it('v1 备份与新增可选字段校验', () => {
  const w = initial()
  expect(validWorkspace(JSON.parse(JSON.stringify(w)))).toBe(true)
  for (const patch of [
    { showNow: 1 },
    { fontSize: 100 },
    { radius: -1 },
    { fit: 0 },
    { cardStyle: 'none' },
  ]) {
    const s = w.schedules[0]
    expect(
      validWorkspace({ ...w, schedules: [{ ...s, settings: { ...s.settings, ...patch } }] }),
    ).toBe(false)
  }
  w.schedules[0].events[0].seriesId = ''
  expect(validWorkspace(w)).toBe(false)
})
it('版本上限、并发写保护和配额回退', () => {
  const w = initial(),
    base: { raw: string | null } = { raw: null }
  for (let i = 0; i < 13; i++) {
    w.schedules[0].notes = String(i)
    expect(persist(w, base, true)).toBe('saved')
  }
  expect(versions()).toHaveLength(10)
  expect(JSON.parse(localStorage.getItem(versions()[0].id)!).schedules[0].notes).toBe('11')
  const stale = { raw: 'old' }
  expect(persist(initial(), stale, true)).toBe('conflict')
  expect(localStorage.getItem(key)).toBe(base.raw)
  const old = Storage.prototype.setItem
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
    if (k === key && versions().length >= 10) throw new DOMException('full', 'QuotaExceededError')
    old.call(this, k, v)
  })
  expect(persist(initial(), base, true)).toBe('limited')
  expect(versions()).toHaveLength(9)
})
it('无法保存损坏原文时保留主键', () => {
  const raw = '原文'
  localStorage.setItem(key, raw)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw Error('denied')
  })
  expect(persist(initial(), { raw }, false)).toBe('failed')
  expect(localStorage.getItem(key)).toBe(raw)
})
it('冲突确认后再次变化或快照失败时不覆盖主键', () => {
  const before = JSON.stringify(initial())
  localStorage.setItem(key, before)
  expect(overwriteLatest(initial(), 'stale')).toBe('conflict')
  expect(versions()).toHaveLength(0)
  const set = Storage.prototype.setItem
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
    if (k !== key) throw new DOMException('full', 'QuotaExceededError')
    set.call(this, k, v)
  })
  expect(() => overwriteLatest(initial(), before)).toThrow()
  expect(localStorage.getItem(key)).toBe(before)
})
it('最少一个有效分类，迁移后不允许悬空引用', () => {
  const w = initial()
  const s = w.schedules[0]
  s.categories = s.categories.slice(0, 1)
  expect(validWorkspace(w)).toBe(false)
  s.events = s.events.map((e) => ({ ...e, colorId: s.categories[0].id }))
  expect(validWorkspace(w)).toBe(true)
  s.events = []
  s.categories = []
  expect(validWorkspace(w)).toBe(false)
})
