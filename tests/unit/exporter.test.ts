import { expect, it } from 'vitest'
import { fit } from '../../src/services/exporter'
it('AC-09 长短画布在横向 A4 上完整、等比、居中', () => {
  for (const height of [180, 840, 2016]) {
    const r = fit(1280, height, 297, 210)
    expect(r.width / r.height).toBeCloseTo(1280 / height)
    expect(r.x * 2 + r.width).toBeCloseTo(297)
    expect(r.y * 2 + r.height).toBeCloseTo(210)
    expect(Math.abs(r.x * r.y)).toBeLessThan(0.0001)
    expect(r.width).toBeLessThanOrEqual(297.001)
    expect(r.height).toBeLessThanOrEqual(210.001)
  }
})
