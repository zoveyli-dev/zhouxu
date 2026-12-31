// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { EventModal } from '../../src/components/EventModal'
import { initial } from '../../src/domain/constants'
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
