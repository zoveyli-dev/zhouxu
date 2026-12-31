// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WeeklyGrid } from '../../src/components/WeeklyGrid'
import { initial } from '../../src/domain/constants'
it('AC-05、06 重叠分列、边界裁切、完整时间和键盘激活', async () => {
  const s = initial().schedules[0],
    open = vi.fn()
  const e = s.events[0]
  s.events = [e, { ...e, id: 'b', title: '另一项', startMin: 450 }]
  render(<WeeklyGrid s={s} open={open} commit={vi.fn()} />)
  const a = screen.getByRole('button', { name: /另一项/ }),
    b = screen.getByRole('button', { name: /团队周会/ })
  expect(a.textContent).toContain('▲')
  expect(a.title).toContain('07:30–10:00')
  expect(a.style.width).toContain('50%')
  expect(b.style.left).toContain('50%')
  a.focus()
  await userEvent.keyboard('{Enter}')
  expect(open).toHaveBeenCalledWith(s.events[1])
})
