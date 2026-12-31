import { initial } from '../domain/constants'
import { validWorkspace } from '../domain/validation'
import type { WorkspaceData } from '../types/schedule'
export const key = 'zhouxu.workspace.v1'
export function load() {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return { data: initial(), notice: '' }
    const data: unknown = JSON.parse(raw)
    if (validWorkspace(data)) return { data, notice: '' }
  } catch {
    /* 损坏的文件和禁止读取的浏览器均可继续使用 */
  }
  return { data: initial(), notice: '本地数据损坏或无法读取，已恢复示例周日程。' }
}
export function save(data: WorkspaceData) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
