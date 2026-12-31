import {
  CalendarDays,
  Plus,
  Ellipsis,
  Undo2,
  Redo2,
  Printer,
  Download,
  Upload,
  Check,
  Copy,
  Trash2,
  Pencil,
  Eraser,
  History,
} from 'lucide-react'
import type { WorkspaceData } from '../types/schedule'
import type { ScheduleAction } from './ScheduleModal'
export type Action = ScheduleAction | 'copy' | 'import' | 'export' | 'print' | 'versions'
interface Props {
  data: WorkspaceData
  history: { past: unknown[]; future: unknown[] }
  saved: boolean
  select: (id: string) => void
  act: (v: Action) => void
  travel: (a: 'undo' | 'redo') => void
}
export function HeaderBar({ data, history, saved, select, act, travel }: Props) {
  return (
    <header className="top no-print flex items-center">
      <h1 className="flex items-center">
        <span>
          <CalendarDays />
        </span>
        周序
      </h1>
      <select
        className="switcher"
        aria-label="切换周日程"
        value={data.activeScheduleId}
        onChange={(e) => select(e.target.value)}
      >
        {data.schedules.map((s) => (
          <option value={s.id} key={s.id}>
            {s.name}
          </option>
        ))}
      </select>
      <details className="menu">
        <summary aria-label="管理周日程" title="管理周日程">
          <Ellipsis />
        </summary>
        <div
          className="popover"
          onClick={(e) => (e.currentTarget.closest('details')!.open = false)}
        >
          <button onClick={() => act('rename')}>
            <Pencil />
            重命名周日程
          </button>
          <button onClick={() => act('copy')}>
            <Copy />
            复制周日程
          </button>
          <button onClick={() => act('versions')}>
            <History />
            历史版本
          </button>
          <button onClick={() => act('clear')}>
            <Eraser />
            清空本周内容
          </button>
          <button className="red" onClick={() => act('delete')}>
            <Trash2 />
            删除周日程
          </button>
        </div>
      </details>
      <button
        className="new-week"
        aria-label="新建周日程"
        title="新建周日程"
        onClick={() => act('new')}
      >
        <Plus />
        <span>新建</span>
      </button>
      <span className="grow" />
      {saved && (
        <span className="status">
          <Check />
          已保存到本机
        </span>
      )}
      <button
        disabled={!history.past.length}
        aria-label="撤销"
        title="撤销"
        onClick={() => travel('undo')}
      >
        <Undo2 />
      </button>
      <button
        disabled={!history.future.length}
        aria-label="重做"
        title="重做"
        onClick={() => travel('redo')}
      >
        <Redo2 />
      </button>
      <i className="divider" />
      <button title="打印" aria-label="打印" onClick={() => act('print')}>
        <Printer />
      </button>
      <button aria-label="导入" onClick={() => act('import')}>
        <Upload />
        <span>导入</span>
      </button>
      <button className="primary" aria-label="导出" onClick={() => act('export')}>
        <Download />
        <span>导出</span>
      </button>
    </header>
  )
}
