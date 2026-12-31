import { test, expect } from '@playwright/test'
import { btn, current, create } from './helpers'
test.beforeEach(async ({ page }) => {
  await page.goto('/')
})
test('AC-02 全天、任意合法整点、非法拦截、裁切与展开均不改记录', async ({ page: p }) => {
  const initial = await current(p)
  await btn(p, '全天').click()
  await expect(p.locator('.board .axis span')).toHaveCount(25)
  await expect(p.locator('.board .axis span').last()).toHaveText('24:00')
  const from = p.getByLabel('起始小时'),
    to = p.getByLabel('结束小时')
  await from.selectOption('6')
  await to.selectOption('23')
  expect((await current(p)).settings).toMatchObject({ startHour: 6, endHour: 23 })
  await from.selectOption('10')
  await to.selectOption('15')
  await from.selectOption('16')
  await expect(p.getByRole('alert')).toContainText('早于')
  await expect(from).toHaveValue('10')
  await expect(p.locator('.notice')).toContainText('超出显示时段')
  await expect(p.locator('.board .event').filter({ hasText: '户外骑行' })).toContainText('▲')
  expect((await current(p)).events).toEqual(initial.events)
  await btn(p, '一键展开时段').click()
  await expect(p.locator('.notice')).toHaveCount(0)
  await expect(p.locator('.board .event')).toHaveCount(initial.events.length)
})
test('AC-03 星期排序、禁止取消最后一天、制式、密度及粒度独立持久化', async ({ page: p }) => {
  await p.getByText('显示星期', { exact: true }).first().click()
  await p.getByLabel('周首日').selectOption('0')
  await expect(p.locator('.board .weekday').first()).toHaveText('周日')
  for (const d of '一二三四五六') await p.getByRole('checkbox', { name: '周' + d }).uncheck()
  await expect(p.getByRole('checkbox', { name: '周日' })).toBeDisabled()
  await p.getByText('视图设置').click()
  await p.getByLabel('时间制式').selectOption('12h')
  await p.getByLabel('吸附间隔').selectOption('30')
  await p.getByLabel('网格密度').selectOption('compact')
  await p.reload()
  await expect(p.locator('.board .weekday')).toHaveCount(1)
  await expect(p.locator('.board .axis')).toContainText('下午1:00')
  expect((await current(p)).settings).toMatchObject({
    weekStartsOn: 0,
    snapMinutes: 30,
    density: 'compact',
  })
  await create(p)
  expect((await current(p)).settings).toMatchObject({
    weekStartsOn: 1,
    snapMinutes: 15,
    density: 'comfortable',
  })
})
