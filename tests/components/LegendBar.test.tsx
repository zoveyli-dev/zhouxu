// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LegendBar } from '../../src/components/LegendBar'
import { initial } from '../../src/domain/constants'
it('AC-07 拒绝空分类名并保留配色', async () => {
  const s = initial().schedules[0],
    edit = vi.fn()
  render(<LegendBar s={s} edit={edit} />)
  await userEvent.click(screen.getByText('编辑分类'))
  expect(screen.getAllByRole('textbox')).toHaveLength(8)
  const first = screen.getByLabelText('分类名称 1')
  await userEvent.clear(first)
  await userEvent.click(screen.getByText('保存'))
  expect(edit).not.toHaveBeenCalled()
  await userEvent.type(first, '实习')
  await userEvent.click(screen.getByText('保存'))
  expect(edit.mock.calls[0][0].categories[0]).toEqual({ ...s.categories[0], name: '实习' })
})
