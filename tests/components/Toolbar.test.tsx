// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toolbar } from '../../src/components/Toolbar'
import { initial } from '../../src/domain/constants'
it('AC-02、03 非法时段不提交，最后一天不可取消，允许切换密度', async () => {
  const { settings } = initial().schedules[0]
  settings.visibleDays = [1]
  const change = vi.fn()
  render(<Toolbar settings={settings} change={change} side toggle={vi.fn()} />)
  await userEvent.selectOptions(screen.getByLabelText('起始小时'), '22')
  expect(screen.getByRole('alert').textContent).toContain('早于')
  expect(change).not.toHaveBeenCalled()
  await userEvent.click(screen.getByText('全天'))
  expect(change).toHaveBeenCalledWith({ startHour: 0, endHour: 24 })
  await userEvent.click(screen.getAllByText('显示星期')[0])
  expect((screen.getByLabelText('周一') as HTMLInputElement).disabled).toBe(true)
  await userEvent.click(screen.getByText('视图设置'))
  await userEvent.selectOptions(screen.getByLabelText('网格密度'), 'spacious')
  expect(change).toHaveBeenCalledWith({ density: 'spacious' })
})
