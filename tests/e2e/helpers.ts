import { expect, type Page, type Locator } from '@playwright/test'
import type { WorkspaceData } from '../../src/types/schedule'
import { key } from '../../src/storage/localStore'
export const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
export async function raw(p: Page) {
  await p.locator('.app:not([data-save="pending"])').waitFor()
  return p.evaluate((key) => localStorage.getItem(key), key)
}
export const data = async (p: Page): Promise<WorkspaceData> => JSON.parse((await raw(p))!)
export async function current(p: Page) {
  const w = await data(p)
  return w.schedules.find((s) => s.id === w.activeScheduleId)!
}
export async function create(p: Page, name = '测试周', template = '空白日程') {
  await btn(p, '新建周日程').click()
  await p.getByLabel('日程名称').fill(name)
  await btn(p, template).click()
  await btn(p, '创建').click()
  await expect(p.getByRole('dialog')).toHaveCount(0)
}
export async function menu(p: Page, name: string) {
  await p.getByLabel('管理周日程').click()
  await btn(p, name).click()
}
export const day = (p: Page, d: number) => p.locator('.board [data-day="' + d + '"]')
export async function box(locator: Locator) {
  const rect = await locator.boundingBox()
  if (!rect) throw Error('元素不可见')
  return rect
}
export async function drag(p: Page, x: number, y: number, dx: number, dy: number, cancel = false) {
  await p.mouse.move(x, y)
  await p.mouse.down()
  await p.mouse.move(x + dx, y + dy, { steps: 8 })
  if (cancel) await p.keyboard.press('Escape')
  await p.mouse.up()
}
