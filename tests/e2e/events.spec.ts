import { test, expect } from '@playwright/test'
import { btn, box, create, current, day, drag, raw } from './helpers'
import { initial } from '../../src/domain/constants'
import { append } from '../../src/domain/backup'
import { key } from '../../src/storage/localStore'
import type { DayOfWeek } from '../../src/types/schedule'
test.beforeEach(async ({ page: p }) => {
  await p.goto('/')
  await create(p)
})
test('AC-05 取消指针和无位移拖动不产生历史，30 分钟吸附和最短时长有效', async ({ page: p }) => {
  await p.getByText('视图设置').click()
  await p.getByLabel('吸附间隔').selectOption('30')
  await p.getByText('视图设置').click()
  const a = await box(day(p, 1))
  await drag(p, a.x + 30, a.y + 135, 0, -95)
  await expect(p.getByLabel('开始时间', { exact: true })).toHaveValue('08:30')
  await p.getByLabel('日程标题').fill('实验')
  await btn(p, '保存').click()
  const block = day(p, 1).locator('.event'),
    b = await box(block)
  const before = await raw(p)
  await p.mouse.move(b.x + 20, b.y + 15)
  await p.mouse.down()
  await p.mouse.move(b.x + 30, b.y + 65)
  await expect(p.locator('.preview')).toHaveCount(1)
  await p.evaluate(() => window.dispatchEvent(new PointerEvent('pointercancel')))
  await p.mouse.up()
  await expect(p.locator('.preview')).toHaveCount(0)
  await drag(p, b.x + 20, b.y + 15, 8, 0)
  expect(await raw(p)).toBe(before)
  await btn(p, '撤销').click()
  await expect(block).toHaveCount(0)
  await btn(p, '重做').click()
  await drag(p, b.x + 20, b.y + b.height - 3, 0, -110)
  await expect(block).toContainText('08:30–08:45')
})
test('百项日程切换与拖动预览，提交前存储不变', async ({ page: p }) => {
  const w = initial(),
    large = initial().schedules[0]
  large.name = '满课周'
  large.events = Array.from({ length: 100 }, (_, i) => {
    const startMin = 480 + Math.floor(i / 7) * 45
    return {
      ...large.events[0],
      id: String(i),
      day: (i % 7) as DayOfWeek,
      startMin,
      endMin: startMin + 45,
      title: '课次' + i,
    }
  })
  const data = { ...append(w, large), activeScheduleId: w.activeScheduleId }
  await p.evaluate(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)), {
    key,
    data,
  })
  await p.reload()
  const elapsed = await p.getByLabel('切换周日程').evaluate((select, id) => {
    const start = performance.now()
    ;(select as HTMLSelectElement).value = id
    select.dispatchEvent(new Event('change', { bubbles: true }))
    return new Promise<number>((resolve) => {
      const check = () => {
        if (document.querySelectorAll('.board .event').length === 100)
          resolve(performance.now() - start)
        else requestAnimationFrame(check)
      }
      check()
    })
  }, large.id)
  expect(elapsed).toBeLessThan(100)
  const before = await raw(p),
    b = await box(day(p, 1).locator('.event').first())
  await p.mouse.move(b.x + 30, b.y + 18)
  await p.mouse.down()
  await p.mouse.move(b.x + 50, b.y + 90, { steps: 12 })
  await expect(p.locator('.event.preview')).toContainText('09:00')
  expect(await raw(p)).toBe(before)
  await p.mouse.up()
  expect((await current(p)).events).toHaveLength(100)
  expect(await raw(p)).not.toBe(before)
})
test('AC-04 单击预填、校验、多日、编辑、复制、删除', async ({ page: p }) => {
  await day(p, 1).click({ position: { x: 25, y: 68 } })
  const title = p.getByLabel('日程标题')
  await expect(p.getByLabel('开始时间', { exact: true })).toHaveValue('09:00')
  await btn(p, '保存').click()
  await expect(p.getByRole('alert')).toContainText('标题')
  await title.fill('读书')
  await p.getByLabel('结束时间', { exact: true }).fill('08:30')
  await btn(p, '保存').click()
  await expect(p.getByRole('alert')).toContainText('晚于')
  await p.getByLabel('结束时间', { exact: true }).fill('10:00')
  await btn(p, '周三').click()
  await btn(p, '周五').click()
  await btn(p, '学习').click()
  await p.getByLabel('地点', { exact: true }).fill('书房')
  await btn(p, '保存').click()
  await expect(p.locator('.board .event')).toHaveCount(3)
  const first = day(p, 1).locator('.event')
  await first.click()
  await title.fill('精读')
  await btn(p, '保存').click()
  await expect(first).toContainText('精读')
  await first.click()
  await btn(p, '复制').click()
  await btn(p, '周一').click()
  await btn(p, '周二').click()
  await btn(p, '保存').click()
  await expect(day(p, 2)).toContainText('精读')
  await first.click()
  await btn(p, '删除').click()
  expect((await current(p)).events.map((e) => e.day).sort()).toEqual([2, 3, 5])
})
test('AC-05 拉框、跨列、双向拉伸、取消、撤销与重做', async ({ page: p }) => {
  const a = await box(day(p, 1)),
    b = await box(day(p, 2))
  await drag(p, a.x + 36, a.y + 68, 0, 136)
  await expect(p.getByLabel('开始时间', { exact: true })).toHaveValue('09:00')
  await expect(p.getByLabel('结束时间', { exact: true })).toHaveValue('11:00')
  await p.getByLabel('日程标题').fill('实践')
  await btn(p, '保存').click()
  const block = p.locator('.board .event')
  await p.keyboard.press('Control+z')
  await expect(block).toHaveCount(0)
  await p.keyboard.press('Control+y')
  await expect(block).toHaveCount(1)
  await drag(p, a.x + 36, a.y + 90, b.x - a.x, 65)
  await expect(day(p, 2)).toContainText('10:00–12:00')
  const moved = await box(block)
  await drag(p, moved.x + 16, moved.y + 2, 0, -34)
  await expect(block).toContainText('09:30–12:00')
  const top = await box(block)
  await drag(p, top.x + 16, top.y + top.height - 3, 0, 68)
  await expect(block).toContainText('09:30–13:00')
  const before = await raw(p)
  await drag(p, top.x + 20, top.y + 35, 90, 40, true)
  expect(await raw(p)).toEqual(before)
  await p.keyboard.press('Control+z')
  await expect(block).toContainText('09:30–12:00')
  await p.keyboard.press('Control+Shift+z')
  await expect(block).toContainText('09:30–13:00')
  await p.keyboard.press('Control+z')
  await p.keyboard.press('Control+z')
  await p.keyboard.press('Control+z')
  await expect(day(p, 1)).toContainText('09:00–11:00')
  await p.keyboard.press('Control+y')
  await expect(day(p, 2)).toContainText('10:00–12:00')
})
test('AC-06 双重、三重、交错链式重叠与紧邻日程实测位置', async ({ page: p }) => {
  const col = day(p, 1)
  async function add(title: string, start: string, end: string) {
    await btn(p, '添加日程').click()
    await p.getByLabel('日程标题').fill(title)
    await p.getByLabel('开始时间', { exact: true }).fill(start)
    await p.getByLabel('结束时间', { exact: true }).fill(end)
    await btn(p, '保存').click()
  }
  async function position(title: string) {
    return box(col.locator('.event').filter({ hasText: title }))
  }
  const width = (await box(col)).width
  await add('甲', '08:00', '09:00')
  await add('乙', '09:00', '10:00')
  expect((await position('甲')).width).toBeGreaterThan(width - 5)
  expect((await position('乙')).width).toBeGreaterThan(width - 5)
  await add('丙', '10:00', '12:00')
  await add('丁', '10:30', '11:30')
  const l = await position('丙'),
    r = await position('丁')
  expect(l.x + l.width).toBeLessThan(r.x)
  await add('戊', '11:00', '13:00')
  await add('己', '12:00', '14:00')
  const [c, d, e, f] = await Promise.all(['丙', '丁', '戊', '己'].map(position))
  expect(c.x + c.width).toBeLessThan(d.x)
  expect(d.x + d.width).toBeLessThan(e.x)
  expect(f.x + f.width).toBeLessThan(e.x)
  expect(f.width).toBeCloseTo(c.width, 0)
  expect(c.width).toBeGreaterThan(width / 3 - 4)
})
