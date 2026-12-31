// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { HeaderBar } from '../../src/components/HeaderBar'
import { empty } from '../../src/domain/history'
import { initial } from '../../src/domain/constants'
it('AC-01 切换器选中当前日程，管理菜单提交复制意图', async () => {
  const data = initial(),
    act = vi.fn()
  render(
    <HeaderBar data={data} history={empty} saved act={act} select={vi.fn()} travel={vi.fn()} />,
  )
  expect((screen.getByLabelText('切换周日程') as HTMLSelectElement).value).toBe(
    data.activeScheduleId,
  )
  await userEvent.click(screen.getByLabelText('管理周日程'))
  await userEvent.click(screen.getByText('复制周日程'))
  expect(act).toHaveBeenCalledWith('copy')
  expect((screen.getByLabelText('撤销') as HTMLButtonElement).disabled).toBe(true)
})
