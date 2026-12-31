import { readFile } from 'node:fs/promises'
import { test, expect, type Page } from '@playwright/test'
import { btn, create, current, data, raw } from './helpers'
import { key } from '../../src/storage/localStore'
async function download(p: Page, label: string) {
  const downloading = p.waitForEvent('download')
  await btn(p, label).click()
  const file = await downloading
  return readFile(await file.path())
}
async function upload(p: Page, kind: 'json' | 'ics', buffer: Buffer) {
  const json = kind === 'json'
  await p.getByLabel(json ? '选择备份文件' : '选择日历文件').setInputFiles({
    name: '还原.' + kind,
    mimeType: json ? 'application/json' : 'text/calendar',
    buffer,
  })
}
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.locator('.board').waitFor()
})
test('AC-12 写入超限提示导出且内存中仍可编辑', async ({ page: p }) => {
  const before = await raw(p)
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('空间不足', 'QuotaExceededError')
    }
  })
  await p.getByLabel('周备注').fill('还在内存中')
  await expect(p.getByRole('alert')).toContainText('导出备份')
  expect(await raw(p)).toEqual(before)
  await btn(p, '导出').click()
  const file = await download(p, '当前周日程备份（JSON）')
  expect(JSON.parse(file.toString()).schedules[0].notes).toBe('还在内存中')
})
test('AC-09 高清完整 PNG、单页横向 PDF、打印隐藏工具栏并保留色块', async ({ page: p }) => {
  await btn(p, '全天').click()
  await btn(p, '导出').click()
  await expect(p.getByLabel('包含备注')).not.toBeChecked()
  await p.getByLabel('包含备注').check()
  await p.getByLabel('包含待办').check()
  const png = await download(p, '高清图片 PNG')
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  expect(png.readUInt32BE(16)).toBe(2560)
  expect(png.readUInt32BE(20)).toBeGreaterThan(24 * 68 * 2)
  expect(png.byteLength).toBeGreaterThan(100000)
  // 通过浏览器原生解码，并在可滚动视口下方的晚间事件中取样。
  const sample = await p.evaluate(
    async (url) => {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const first = document.querySelector<HTMLElement>('.offscreen .stage')!
      const last = first.querySelector<HTMLElement>('[data-day="0"] .event:last-child')!
      const bounds = last.getBoundingClientRect(),
        origin = first.getBoundingClientRect()
      return Array.from(
        ctx.getImageData(
          (bounds.left - origin.left + 15) * 2,
          (bounds.bottom - origin.top - 8) * 2,
          1,
          1,
        ).data,
      )
    },
    'data:image/png;base64,' + png.toString('base64'),
  )
  expect(sample).toEqual([233, 237, 244, 255])
  await p.getByLabel('包含备注').uncheck()
  await p.getByLabel('包含待办').uncheck()
  const short = await download(p, '高清图片 PNG')
  expect(short.readUInt32BE(20)).toBeLessThan(png.readUInt32BE(20))
  const pdf = await download(p, '文档 PDF')
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  expect(pdf.byteLength).toBeGreaterThan(50000)
  const body = pdf.toString('latin1')
  expect(body.match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
  expect(body).toMatch(/\/MediaBox\s*\[0 0 841\.\d+ 595\.\d+/)
  await btn(p, '关闭').click()
  await p.emulateMedia({ media: 'print' })
  await expect(p.locator('.top')).toBeHidden()
  await expect(p.locator('.toolbar')).toBeHidden()
  await expect(p.locator('.print-only .week')).toBeVisible()
  await expect(p.locator('.print-only .event').first()).toHaveCSS('print-color-adjust', 'exact')
  const printed = await p.pdf({ preferCSSPageSize: true, printBackground: true })
  expect(printed.toString('latin1').match(/\/Type\s*\/Page\b/g)).toHaveLength(1)
})
test('AC-10 全量和单套备份、非法原子拒绝、合并与覆盖', async ({ page: p }) => {
  await create(p, '导出测试', '大学生课表')
  const base = await data(p)
  await btn(p, '导出').click()
  const all = await download(p, '全部周日程备份（JSON）')
  const one = await download(p, '当前周日程备份（JSON）')
  expect(JSON.parse(all.toString())).toEqual(base)
  expect(JSON.parse(one.toString()).schedules).toEqual([await current(p)])
  await btn(p, '关闭').click()
  await btn(p, '导入').click()
  const before = await raw(p)
  for (const [input, msg] of [
    ['{', '有效的 JSON'],
    ['{"schemaVersion":1}', '字段'],
  ]) {
    await upload(p, 'json', Buffer.from(input))
    await expect(p.getByRole('alert')).toContainText(msg)
    expect(await raw(p)).toBe(before)
  }
  await upload(p, 'json', one)
  await expect(p.getByRole('dialog')).toHaveCount(0)
  expect((await data(p)).schedules).toHaveLength(3)
  await btn(p, '导入').click()
  await p.getByLabel('导入方式').selectOption('replace')
  p.once('dialog', (d) => d.accept())
  await upload(p, 'json', all)
  await expect(p.getByRole('dialog')).toHaveCount(0)
  expect(await data(p)).toEqual(base)
})
test('AC-11 日历往返、新建和追加、普通日期、非法与空文件拒绝', async ({ page: p }) => {
  const original = await current(p)
  await btn(p, '导出').click()
  const calendar = await download(p, '每周重复日历（ICS）')
  expect(calendar.toString()).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO\r\nSUMMARY:团队周会')
  await btn(p, '关闭').click()
  await btn(p, '导入').click()
  const before = await raw(p)
  await p.getByLabel('导入到').selectOption('new')
  for (const [bad, msg] of [
    ['无效', '无效'],
    ['BEGIN:VCALENDAR\nEND:VCALENDAR', '没有可导入'],
  ]) {
    await upload(p, 'ics', Buffer.from(bad))
    await expect(p.getByRole('alert')).toContainText(msg)
    expect(await raw(p)).toBe(before)
  }
  await upload(p, 'ics', calendar)
  await expect(p.getByRole('dialog')).toHaveCount(0)
  expect((await data(p)).schedules).toHaveLength(2)
  const next = await current(p)
  expect(next.events).toHaveLength(original.events.length)
  original.events.forEach(({ day, startMin, endMin, title }, i) =>
    expect(next.events[i]).toMatchObject({ day, startMin, endMin, title }),
  )
  await btn(p, '导入').click()
  await upload(
    p,
    'ics',
    Buffer.from(
      'BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:阅读\nDTSTART:20270101T093000\nDTEND:20270101T103000\nEND:VEVENT\nEND:VCALENDAR',
    ),
  )
  await expect(p.getByRole('dialog')).toHaveCount(0)
  expect((await current(p)).events.at(-1)).toMatchObject({
    day: 5,
    title: '阅读',
    startMin: 570,
    endMin: 630,
  })
})
test('AC-12 损坏存储回退、一次提示、刷新恢复可编辑', async ({ page: p }) => {
  await p.evaluate((key) => localStorage.setItem(key, '{bad'), key)
  await p.reload()
  await expect(p.getByRole('status')).toContainText('已恢复')
  await expect(p.locator('.board .event').first()).toBeVisible()
  expect((await data(p)).schemaVersion).toBe(1)
  await p.reload()
  await expect(p.locator('.board')).toBeVisible()
  await expect(p.getByText(/已恢复示例/)).toHaveCount(0)
  await create(p)
})
