import { test, expect } from '@playwright/test'
import { btn, create, menu, data, current } from './helpers'
test('AC-01 示例、模板、深拷贝、重命名、切换、刷新与删除保底', async ({ page: p }) => {
  await p.goto('/')
  await expect(p.locator('.board .event')).toHaveCount(26)
  const first = await current(p)
  await menu(p, '清空本周内容')
  await btn(p, '确认清空').click()
  expect(await current(p)).toMatchObject({ events: [], todos: [], notes: '' })
  await create(p, '上学', '大学生课表')
  await expect(p.locator('.board')).toContainText('高等数学')
  await create(p, '上班', '职场高效周')
  await p.getByLabel('周备注').fill('原始内容')
  await menu(p, '复制周日程')
  await expect(p.getByLabel('周备注')).toHaveValue('原始内容')
  await p.getByLabel('周备注').fill('副本')
  await menu(p, '重命名周日程')
  await p.getByLabel('日程名称').fill('新的一周')
  await btn(p, '保存').click()
  const before = await data(p)
  await p.reload()
  await expect(p.getByLabel('周备注')).toHaveValue('副本')
  expect(await data(p)).toEqual(before)
  await p.getByLabel('切换周日程').selectOption({ label: '上班' })
  await expect(p.getByLabel('周备注')).toHaveValue('原始内容')
  await p.getByLabel('切换周日程').selectOption(first.id)
  for (let i = 0; i < 4; i++) {
    await menu(p, '删除周日程')
    await btn(p, '确认删除').click()
  }
  expect((await data(p)).schedules).toHaveLength(1)
  expect(await current(p)).toMatchObject({ name: '我的一周', events: [], todos: [], notes: '' })
})
test('窄屏侧栏可打开并关闭，网格可横向滚动', async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 })
  await p.goto('/')
  await btn(p, '展开侧栏').click()
  await expect(p.getByLabel('周备注')).toBeVisible()
  await btn(p, '关闭侧栏').click()
  expect(
    await p.locator('.scroller').evaluate((el) => {
      el.scrollLeft = 200
      return el.scrollLeft
    }),
  ).toBeGreaterThan(0)
})
