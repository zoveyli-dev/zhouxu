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
  return {
    raw,
    data: initial(),
    notice:
      '本地数据损坏或无法读取，已恢复示例周日程。可在「管理周日程 → 历史版本」查看已留存的损坏原文。',
  }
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

type Reason = 'auto' | 'before' | 'manual' | 'damaged' | 'conflict'
function archive(raw: string, reason: Reason) {
  const corrupt = reason === 'damaged'
  const list = versions().filter((v) => !v.damaged)
  if (!corrupt && list.length && localStorage.getItem(list[0].id) === raw) return list[0].id
  const id =
    (corrupt ? damaged : prefix + reason + '.') +
    Math.max(Date.now(), (versions()[0]?.time ?? 0) + 1)
  while (true) {
    try {
      localStorage.setItem(id, raw)
      break
    } catch (e) {
      if (reason === 'manual' || reason === 'conflict') throw e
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
  return id
}

export function withStorageLock<T>(run: () => T): Promise<T> {
  if (navigator.locks) return navigator.locks.request(key, run)
  return Promise.resolve().then(run)
}

export function manualSnapshot(data: WorkspaceData) {
  return withStorageLock(() => archive(JSON.stringify(data), 'manual'))
}

// 必须在同一把锁下重新核对用户确认时的版本。即使配额不足也不淘汰冲突快照。
export function overwriteLatest(data: WorkspaceData, expected: string | null): SaveStatus {
  const actual = localStorage.getItem(key)
  if (actual !== expected) return 'conflict'
  if (actual !== null) {
    let valid = false
    try {
      valid = validWorkspace(JSON.parse(actual))
    } catch {
      /* 原文单独留存 */
    }
    const id = archive(actual, valid ? 'conflict' : 'damaged')
    if (localStorage.getItem(id) !== actual) throw Error('快照校验失败')
  }
  if (localStorage.getItem(key) !== expected) return 'conflict'
  localStorage.setItem(key, JSON.stringify(data))
  return 'saved'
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
        archive(old, 'damaged')
      } else if (force || Date.now() - (versions().find((v) => !v.damaged)?.time ?? 0) >= 300000) {
        try {
          archive(old, force ? 'before' : 'auto')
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
