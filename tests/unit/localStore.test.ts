import { afterEach, it, expect, vi } from 'vitest'
import { load, save } from '../../src/storage/localStore'
import { initial } from '../../src/domain/constants'
afterEach(() => {
  vi.unstubAllGlobals()
})
it('AC-12 首次启动、合法数据加载、损坏与错误版本降级', () => {
  const w = initial()
  for (const raw of [null, JSON.stringify(w), '{', '{"schemaVersion":2}']) {
    vi.stubGlobal('localStorage', { getItem: () => raw })
    const result = load()
    expect(result.data.schedules.length).toBeGreaterThan(0)
    if (raw === null) expect(result.notice).toBe('')
    else if (raw === JSON.stringify(w)) expect(result.data).toEqual(JSON.parse(raw))
    else expect(result.notice).toContain('已恢复')
  }
})
it('AC-12 存储超限返回失败并保留内存数据', () => {
  vi.stubGlobal('localStorage', {
    setItem() {
      throw new DOMException('存储空间不足', 'QuotaExceededError')
    },
  })
  const w = initial()
  expect(save(w)).toBe(false)
  expect(w.schedules).toHaveLength(1)
})
