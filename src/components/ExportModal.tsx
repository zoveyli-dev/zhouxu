import { useRef, useState } from 'react'
import { Image, FileText, Printer, CalendarDays, Database } from 'lucide-react'
import type { WorkspaceData, WeeklySchedule } from '../types/schedule'
import { backup, importBackup, append } from '../domain/backup'
import { calendar, parseCalendar } from '../domain/ics'
import { makeSchedule } from '../domain/constants'
import { download, exportImage } from '../services/exporter'
import { Modal } from './Modal'
import { ExportStage } from './ExportStage'
interface Props {
  data: WorkspaceData
  s: WeeklySchedule
  mode: 'import' | 'export'
  close: () => void
  replace: (w: WorkspaceData, reset: boolean) => void
  add: (events: WeeklySchedule['events']) => void
  report: (msg: string) => void
  print: (legend: boolean, extras: boolean) => void
}
export function ExportModal({ s, data, mode, close, replace, add, report, print }: Props) {
  const [legend, setLegend] = useState(s.settings.showLegend),
    [extras, setExtras] = useState(true)
  const [target, setTarget] = useState('merge'),
    [dest, setDest] = useState('current')
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const stage = useRef<HTMLDivElement>(null)
  async function render(kind: 'png' | 'pdf') {
    setBusy(true)
    setError('')
    try {
      await exportImage(stage.current!.firstElementChild as HTMLElement, s.name, kind)
    } catch {
      setError('生成失败，请缩短备注或调整显示范围后重试。')
    } finally {
      setBusy(false)
    }
  }
  async function read(file: File, kind: 'json' | 'ics') {
    setError('')
    setBusy(true)
    try {
      const text = await file.text()
      if (kind === 'json') {
        const overwrite = target === 'replace'
        const next = importBackup(data, text, overwrite)
        if (overwrite && !window.confirm('将覆盖本机全部周日程，确定继续吗？')) return
        replace(next, overwrite)
        report('已导入周日程备份')
      } else {
        const fresh = makeSchedule(file.name.replace(/\.ics$/i, '').trim() || '导入日历')
        const { events, adjusted } = parseCalendar(
          text,
          (dest === 'current' ? s : fresh).categories[0].id,
        )
        if (dest === 'current') add([...s.events, ...events])
        else replace(append(data, { ...fresh, events }), false)
        report('已导入 ' + events.length + ' 项日程，其中 ' + adjusted + ' 项已调整时长或跨日边界')
      }
      close()
    } catch (e) {
      setError(
        e instanceof Error && !(e instanceof DOMException)
          ? e.message
          : '文件读取失败，请重新选择。',
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <Modal
      title={mode === 'import' ? '导入文件' : '导出周日程'}
      close={() => {
        if (!busy) close()
      }}
    >
      <fieldset className="transfer" disabled={busy}>
        {mode === 'export' ? (
          <>
            <h3>图片与打印</h3>
            <p>使用当前显示的星期和时段，包含完整网格。</p>
            <div className="flex gap-5">
              <label className="check">
                <input type="checkbox" checked={legend} onChange={() => setLegend(!legend)} />
                包含图例
              </label>
              <label className="check">
                <input type="checkbox" checked={extras} onChange={() => setExtras(!extras)} />
                包含待办和备注
              </label>
            </div>
            <div className="choices">
              <button onClick={() => render('png')}>
                <Image />
                高清图片 PNG
              </button>
              <button onClick={() => render('pdf')}>
                <FileText />
                文档 PDF
              </button>
              <button onClick={() => print(legend, extras)}>
                <Printer />
                打印
              </button>
            </div>
            <h3>备份与日历</h3>
            <button
              onClick={() =>
                download(
                  '全部周日程.json',
                  new Blob([backup(data, false)], { type: 'application/json' }),
                )
              }
            >
              <Database />
              全部周日程备份（JSON）
            </button>
            <button
              onClick={() =>
                download(
                  s.name + '.json',
                  new Blob([backup(data, true)], { type: 'application/json' }),
                )
              }
            >
              <Database />
              当前周日程备份（JSON）
            </button>
            <button
              disabled={!s.events.length}
              onClick={() =>
                download(
                  s.name + '.ics',
                  new Blob([calendar(s)], { type: 'text/calendar;charset=utf-8' }),
                )
              }
            >
              <CalendarDays />
              每周重复日历（ICS）
            </button>
            {busy && <p role="status">正在生成文件…</p>}
          </>
        ) : (
          <>
            <h3>恢复周日程备份</h3>
            <label>
              导入方式
              <select value={target} onChange={(e) => setTarget(e.target.value)}>
                <option value="merge">合并新增</option>
                <option value="replace">覆盖全部</option>
              </select>
            </label>
            <label className="pick">
              <Database />
              选择备份文件（JSON）
              <input
                aria-label="选择备份文件"
                type="file"
                accept=".json"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f) void read(f, 'json')
                }}
              />
            </label>
            <h3>导入日历事件</h3>
            <label>
              导入到
              <select value={dest} onChange={(e) => setDest(e.target.value)}>
                <option value="current">当前周日程</option>
                <option value="new">新建周日程</option>
              </select>
            </label>
            <label className="pick">
              <CalendarDays />
              选择日历文件（ICS）
              <input
                aria-label="选择日历文件"
                type="file"
                accept=".ics"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f) void read(f, 'ics')
                }}
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </fieldset>
      {mode === 'export' && (
        <div className="offscreen" aria-hidden="true" ref={stage}>
          <ExportStage s={s} legend={legend} extras={extras} />
        </div>
      )}
    </Modal>
  )
}
