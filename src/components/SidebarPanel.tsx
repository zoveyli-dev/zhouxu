import { Stats } from './Stats'
import { useState } from 'react'
import { ListChecks, NotebookPen, Plus, Trash2, Check, X, Pencil } from 'lucide-react'
import type { WeeklySchedule } from '../types/schedule'
import { uid } from '../domain/constants'
import type { Update } from '../state/useWorkspace'
export function SidebarPanel({
  s,
  edit,
  close,
  locate,
}: {
  s: WeeklySchedule
  edit: Update
  close: () => void
  locate?: (id: string) => void
}) {
  const [stats, show] = useState(false)
  const [task, setTask] = useState(''),
    [editing, setEditing] = useState(''),
    [draft, setDraft] = useState('')
  const done = s.todos.filter((t) => t.completed).length
  return (
    <aside className="sidebar no-print">
      <div className="side-tabs">
        <button aria-pressed={!stats} onClick={() => show(false)}>
          待办与备注
        </button>
        <button aria-pressed={stats} onClick={() => show(true)}>
          时间统计
        </button>
        <button className="mobile-close" aria-label="关闭侧栏" onClick={close}>
          <X />
        </button>
      </div>
      {stats ? (
        <Stats s={s} locate={locate} />
      ) : (
        <>
          <section className="todos">
            <h2>
              <ListChecks />
              本周待办
              <span className="grow" />
              <small>
                {done} / {s.todos.length}
              </small>
            </h2>
            <div className="progress">
              <div style={{ width: (done / (s.todos.length || 1)) * 100 + '%' }} />
            </div>
            {s.todos.map((t) =>
              editing === t.id ? (
                <form
                  key={t.id}
                  className="task-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (!draft.trim()) return
                    edit({
                      todos: s.todos.map((item) =>
                        item === t ? { ...t, text: draft.trim() } : item,
                      ),
                    })
                    setEditing('')
                  }}
                >
                  <input
                    aria-label="编辑待办内容"
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button aria-label="保存待办">
                    <Check />
                  </button>
                  <button type="button" aria-label="取消编辑" onClick={() => setEditing('')}>
                    <X />
                  </button>
                </form>
              ) : (
                <div key={t.id} className="todo flex items-center">
                  <label className="check grow">
                    <input
                      type="checkbox"
                      checked={t.completed}
                      onChange={() =>
                        edit({
                          todos: s.todos.map((item) =>
                            item === t ? { ...item, completed: !item.completed } : item,
                          ),
                        })
                      }
                    />
                    <span>{t.text}</span>
                  </label>
                  <button
                    aria-label={'编辑待办 ' + t.text}
                    onClick={() => {
                      setEditing(t.id)
                      setDraft(t.text)
                    }}
                  >
                    <Pencil />
                  </button>
                  <button
                    aria-label={'删除待办 ' + t.text}
                    onClick={() => edit({ todos: s.todos.filter((item) => item !== t) })}
                  >
                    <Trash2 />
                  </button>
                </div>
              ),
            )}
            <form
              className="task-form"
              onSubmit={(e) => {
                e.preventDefault()
                if (!task.trim()) return
                edit({
                  todos: [
                    ...s.todos,
                    {
                      id: uid(),
                      text: task.trim(),
                      completed: false,
                      createdAt: new Date().toISOString(),
                    },
                  ],
                })
                setTask('')
              }}
            >
              <button aria-label="添加待办">
                <Plus />
              </button>
              <input
                aria-label="新增待办"
                placeholder="添加待办…"
                value={task}
                onChange={(e) => setTask(e.target.value)}
              />
            </form>
            {done > 0 && (
              <button
                className="clear-done"
                onClick={() => edit({ todos: s.todos.filter((t) => !t.completed) })}
              >
                清除已完成
              </button>
            )}
          </section>
          <section className="notes">
            <h2>
              <NotebookPen />
              周备注
            </h2>
            <textarea
              aria-label="周备注"
              placeholder="记下本周的想法和提醒…"
              value={s.notes}
              onChange={(e) => edit({ notes: e.target.value })}
            />
          </section>
        </>
      )}
    </aside>
  )
}
