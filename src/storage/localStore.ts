import { initial } from '../domain/constants'
import { validWorkspace } from '../domain/validation'
import type { WorkspaceData } from '../types/schedule'
export const key = 'zhouxu.workspace.v1'
export function load() {
  let raw: string | null | undefined
  try {
    raw = localStorage.getItem(key)
    if (raw === null) return { raw, data: initial(), notice: '' }
    const data: unknown = JSON.parse(raw)
    if (validWorkspace(data)) return { raw, data, notice: '' }
  } catch {
    /* 损坏的文件和禁止读取的浏览器均可继续使用 */
  }
  return { raw, data: initial(), notice: '本地数据损坏或无法读取，已恢复示例周日程。' }
}
export function save(data: WorkspaceData) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
const prefix = key + '.snapshot.'
const damaged = key + '.damaged.'
export function versions() {
  try {
    return Object.keys(localStorage)
      .filter(
        (k) =>
          (k.startsWith(prefix) || k.startsWith(damaged)) &&
          Number.isSafeInteger(Number(k.split('.').at(-1))),
      )
      .map((k) => ({ id: k, time: Number(k.split('.').at(-1)), damaged: k.startsWith(damaged) }))
      .sort((a, b) => b.time - a.time)
  } catch {
    return []
  }
}

function archive(raw: string, corrupt: boolean, forced = false) {
  const list = versions().filter((v) => !v.damaged)
  if (!corrupt && list.length && localStorage.getItem(list[0].id) === raw) return true
  const id =
    (corrupt ? damaged : prefix + (forced ? 'before.' : 'auto.')) +
    Math.max(Date.now(), (versions()[0]?.time ?? 0) + 1)
  while (true) {
    try {
      localStorage.setItem(id, raw)
      break
    } catch (e) {
      const oldest = list.pop()
      if (!oldest || !(e instanceof DOMException) || e.name !== 'QuotaExceededError') throw e
      localStorage.removeItem(oldest.id)
    }
  }
  if (!corrupt)
    for (const item of versions()
      .filter((v) => !v.damaged)
      .slice(10))
      localStorage.removeItem(item.id)
  return true
}

export type SaveStatus = 'pending' | 'saved' | 'conflict' | 'failed' | 'limited'
export function persist(
  data: WorkspaceData,
  base: { raw: string | null | undefined },
  force: boolean,
): SaveStatus {
  try {
    const old = localStorage.getItem(key)
    if (base.raw === undefined) return 'failed'
    if (old !== base.raw) return 'conflict'
    const raw = JSON.stringify(data)
    if (raw === old) return 'saved'
    let limited = false
    if (old !== null) {
      let valid = false
      try {
        valid = validWorkspace(JSON.parse(old))
      } catch {
        /* 保留原始内容 */
      }
      if (!valid) {
        if (!archive(old, true)) return 'failed'
      } else if (force || Date.now() - (versions().find((v) => !v.damaged)?.time ?? 0) >= 300000) {
        try {
          limited = !archive(old, false, force)
        } catch {
          limited = true
        }
      }
    }
    // 配额不足时优先保留当前工作区，不移除损坏原文。
    const candidates = versions().filter((v) => !v.damaged)
    while (true) {
      try {
        localStorage.setItem(key, raw)
        break
      } catch (e) {
        const oldest = candidates.pop()
        if (!oldest || !(e instanceof DOMException) || e.name !== 'QuotaExceededError')
          return 'failed'
        localStorage.removeItem(oldest.id)
        limited = true
      }
    }
    base.raw = raw
    return limited ? 'limited' : 'saved'
  } catch {
    return 'failed'
  }
}
