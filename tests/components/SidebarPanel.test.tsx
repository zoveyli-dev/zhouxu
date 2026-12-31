// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SidebarPanel } from '../../src/components/SidebarPanel'
import { initial } from '../../src/domain/constants'
it('AC-08 勾选与清除保持原始待办不可变，拒绝空白任务', async () => {
  const s = initial().schedules[0],
    edit = vi.fn()
  render(<SidebarPanel s={s} edit={edit} close={vi.fn()} />)
  await userEvent.type(screen.getByLabelText('新增待办'), '   {Enter}')
  expect(edit).not.toHaveBeenCalled()
  await userEvent.click(screen.getByLabelText('完成项目方案'))
  expect(edit.mock.calls[0][0].todos[1].completed).toBe(true)
  await userEvent.click(screen.getByText('清除已完成'))
  expect(edit.mock.calls[1][0].todos).toEqual(s.todos.slice(1))
  expect(s.todos[1].completed).toBe(false)
})
