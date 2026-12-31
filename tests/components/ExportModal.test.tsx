// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ExportModal } from '../../src/components/ExportModal'
import { initial } from '../../src/domain/constants'
it('AC-09、10、11 图例与待办选项控制离屏内容，打印复用选项，导入提供两类文件选择', async () => {
  const data = initial(),
    print = vi.fn()
  const props = {
    s: data.schedules[0],
    data,
    close: vi.fn(),
    replace: vi.fn(),
    add: vi.fn(),
    report: vi.fn(),
    print,
  }
  const { container, rerender } = render(<ExportModal {...props} mode="export" />)
  expect(container.querySelector('.extras')).toBeNull()
  await userEvent.click(screen.getByLabelText('包含待办'))
  await userEvent.click(screen.getByLabelText('包含备注'))
  expect(container.querySelector('.extras')?.textContent).toContain('完成项目方案')
  await userEvent.click(screen.getByLabelText('包含待办'))
  await userEvent.click(screen.getByLabelText('包含备注'))
  await userEvent.click(screen.getByLabelText('包含图例'))
  expect(container.querySelector('.extras,.legend')).toBeNull()
  await userEvent.click(screen.getByText('打印'))
  expect(print).toHaveBeenCalledWith(false, false, false, false)
  rerender(<ExportModal {...props} mode="import" />)
  expect(screen.getByLabelText('选择日历文件').getAttribute('accept')).toBe('.ics')
  expect(screen.getByLabelText('选择备份文件').getAttribute('accept')).toBe('.json')
})
