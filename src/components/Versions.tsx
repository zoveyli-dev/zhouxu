import { useState } from 'react'
import { versions, manualSnapshot } from '../storage/localStore'
import { validWorkspace } from '../domain/validation'
import type { WorkspaceData } from '../types/schedule'
import { download } from '../services/exporter'
import { Modal } from './Modal'
import { History, Download } from 'lucide-react'

export function Versions({
  restore,
  data,
  close,
}: {
  data: WorkspaceData
  restore: (data: WorkspaceData) => void
  close: () => void
}) {
  const [items, refresh] = useState(versions)
  function summary(id: string) {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(id) ?? '')
      if (validWorkspace(data))
        return (
          (id.includes('.manual.')
            ? '手动'
            : id.includes('.conflict.')
              ? '冲突覆盖前'
              : id.includes('.before.')
                ? '操作前'
                : '自动') +
          ' · ' +
          data.schedules.length +
          ' 套 · ' +
          data.schedules.reduce((sum, s) => sum + s.events.length, 0) +
          ' 项'
        )
    } catch {
      /* 仍允许下载原文 */
    }
    return '无法读取'
  }
  const [error, fail] = useState('')
  const [message, report] = useState('')
  const [busy, setBusy] = useState(false)
  async function capture() {
    setBusy(true)
    fail('')
    report('')
    try {
      const id = await manualSnapshot(data)
      report(items.some((item) => item.id === id) ? '当前内容与最近快照相同' : '已保存当前版本')
      refresh(versions())
    } catch {
      fail('未能保存快照，请清理空间或导出 JSON 备份。')
    } finally {
      setBusy(false)
    }
  }
  function read(id: string, apply: boolean) {
    try {
      const raw = localStorage.getItem(id)
      if (raw === null) throw Error()
      if (!apply) return download(id + '.json', new Blob([raw], { type: 'application/json' }))
      const data: unknown = JSON.parse(raw)
      if (!validWorkspace(data)) throw Error()
      if (
        confirm('将用此版本的 ' + data.schedules.length + ' 套周日程替换全部当前内容，确定恢复吗？')
      ) {
        restore(data)
        close()
      }
    } catch {
      fail('该版本已过期、损坏或无法读取。')
    }
  }
  return (
    <Modal title="历史版本" close={close}>
      <p className="hint">
        本机最近 10 个工作区快照。首次修改、间隔 5
        分钟后再次修改及清空、删除、覆盖前自动留存。清除站点数据会一并删除，请定期导出备份。
      </p>
      <button className="primary my-3" disabled={busy} onClick={capture}>
        手动保存快照
      </button>
      {message && <p role="status">{message}</p>}
      {!items.length && <p className="my-5">暂无历史版本</p>}
      {items.map((v) => (
        <div key={v.id} className="version-row">
          <History />
          <span className="grow">
            {v.damaged ? '损坏原文' : summary(v.id)}
            <small className="block">{new Date(v.time).toLocaleString('zh-CN')}</small>
          </span>
          <button onClick={() => read(v.id, false)}>
            <Download />
            下载
          </button>
          {!v.damaged && (
            <button className="link" onClick={() => read(v.id, true)}>
              恢复
            </button>
          )}
          <button
            className="red"
            aria-label="删除版本"
            onClick={() => {
              if (confirm('永久删除此历史版本？')) {
                try {
                  localStorage.removeItem(v.id)
                  refresh(versions())
                } catch {
                  fail('无法删除此版本')
                }
              }
            }}
          >
            删除
          </button>
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
    </Modal>
  )
}
