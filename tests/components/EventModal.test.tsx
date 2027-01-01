// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EventModal } from '../../src/components/EventModal'
import { initial } from '../../src/domain/constants'

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  cleanup()
})

it('AC-04 新建时拦截空白标题和过短时长，多日事件标识不同', async () => {
  const s = initial().schedules[0],
    save = vi.fn()
  const e = { ...s.events[0], id: '', title: '', endMin: 550 }
  render(<EventModal event={e} s={s} close={vi.fn()} save={save} />)
  await userEvent.click(screen.getByText('保存'))
  expect(screen.getByRole('alert').textContent).toContain('标题')
  await userEvent.type(screen.getByLabelText('日程标题'), '自习')
  await userEvent.click(screen.getByText('保存'))
  expect(screen.getByRole('alert').textContent).toContain('15')
  expect(save).not.toHaveBeenCalled()
  const end = screen.getByLabelText('结束时间')
  await userEvent.clear(end)
  await userEvent.type(end, '10:00')
  await userEvent.click(screen.getByText('周三'))
  await userEvent.click(screen.getByText('保存'))
  const [a, b] = save.mock.calls[0][0].slice(-2)
  expect([a.day, b.day]).toEqual([1, 3])
  expect(a.id).not.toBe(b.id)
})

it('新建日程点击遮罩不关闭，取消时按开关决定是否保留草稿', async () => {
  const s = initial().schedules[0]
  const blank = {
    id: '',
    day: 1 as const,
    startMin: 480,
    endMin: 540,
    title: '',
    colorId: s.categories[0].id,
  }
  const close = vi.fn()
  const save = vi.fn()
  const first = render(<EventModal event={blank} s={s} close={close} save={save} />)
  const dialog = screen.getByRole('dialog', { hidden: true })
  fireEvent.pointerDown(dialog)
  fireEvent.click(dialog)
  expect(close).not.toHaveBeenCalled()
  await userEvent.type(screen.getByLabelText('日程标题'), '周报撰写')
  await userEvent.type(screen.getByLabelText('地点'), '工位')
  await userEvent.click(screen.getByText('取消'))
  expect(close).toHaveBeenCalledTimes(1)
  first.unmount()

  const second = render(<EventModal event={blank} s={s} close={close} save={save} />)
  expect((screen.getByLabelText('日程标题') as HTMLInputElement).value).toBe('周报撰写')
  expect((screen.getByLabelText('地点') as HTMLInputElement).value).toBe('工位')
  expect(screen.getByText('已恢复上次未保存的草稿')).toBeTruthy()
  await userEvent.click(screen.getByLabelText('取消新建时保留草稿'))
  await userEvent.click(screen.getByText('取消'))
  second.unmount()

  render(<EventModal event={blank} s={s} close={close} save={save} />)
  expect((screen.getByLabelText('日程标题') as HTMLInputElement).value).toBe('')
  expect((screen.getByLabelText('取消新建时保留草稿') as HTMLInputElement).checked).toBe(false)
})

it('智能时间下拉：开始联动结束、结束只列晚于开始且带时长、快捷时长与分层 Esc', async () => {
  const s = initial().schedules[0]
  const blank = {
    id: '',
    day: 1 as const,
    startMin: 480,
    endMin: 540,
    title: '',
    colorId: s.categories[0].id,
  }
  const close = vi.fn()
  render(<EventModal event={blank} s={s} close={close} save={vi.fn()} />)
  const startInput = screen.getByLabelText('开始时间') as HTMLInputElement
  const endInput = screen.getByLabelText('结束时间') as HTMLInputElement

  await userEvent.click(startInput)
  const startList = screen.getByRole('listbox', { name: '开始时间列表' })
  expect(startList.querySelectorAll('[role="option"]').length).toBeGreaterThan(20)
  await userEvent.keyboard('{Escape}')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(close).not.toHaveBeenCalled()

  await userEvent.click(startInput)
  await userEvent.click(screen.getByRole('option', { name: /13:00/ }))
  expect(startInput.value).toBe('13:00')
  expect(endInput.value).toBe('14:00')

  await userEvent.click(endInput)
  const endList = screen.getByRole('listbox', { name: '结束时间列表' })
  const endTexts = Array.from(endList.querySelectorAll('strong')).map((el) => el.textContent)
  expect(endTexts[0]).toBe('13:15')
  expect(endTexts).not.toContain('13:00')
  expect(endList.textContent).toContain('接上「产品调研」')

  await userEvent.click(screen.getByRole('button', { name: '1.5小时' }))
  expect(endInput.value).toBe('14:30')
})
