import { useState } from 'react'
import { Copy, Trash2, Check } from 'lucide-react'
import type { ScheduleEvent, WeeklySchedule, DayOfWeek } from '../types/schedule'
import { days, weekdays, uid } from '../domain/constants'
import { format, parseTime, validSlot } from '../domain/time'
import { Modal } from './Modal'

interface Props {
  s: WeeklySchedule
  event: ScheduleEvent
  close: () => void
  save: (events: ScheduleEvent[]) => void
}
export function EventModal({ s, event, close, save }: Props) {
  const [draft, setDraft] = useState(event)
  const [start, setStart] = useState(format(event.startMin)),
    [end, setEnd] = useState(format(event.endMin))
  const [selected, setSelected] = useState<DayOfWeek[]>([event.day])
  const [error, setError] = useState('')
  const editing = !!draft.id
  const remaining = s.events.filter((e) => e.id !== draft.id)
  function submit() {
    const startMin = parseTime(start),
      endMin = parseTime(end)
    if (!draft.title.trim()) return setError('请填写日程标题')
    if (!selected.length) return setError('请至少选择一天')
    if (!Number.isFinite(startMin + endMin)) return setError('请输入 00:00 至 24:00 之间的时间')
    if (endMin <= startMin) return setError('结束时间必须晚于开始时间')
    if (!validSlot(startMin, endMin)) return setError('日程时长不能少于 15 分钟')
    const updated = { ...draft, title: draft.title.trim(), startMin, endMin }
    if (editing) {
      const changed = { ...updated, day: selected[0] }
      if ((Object.keys(changed) as (keyof ScheduleEvent)[]).every((k) => changed[k] === event[k])) {
        close()
        return
      }
      save(s.events.map((e) => (e.id === draft.id ? changed : e)))
    } else {
      save([...s.events, ...selected.map((day) => ({ ...updated, day, id: uid() }))])
    }
  }
  return (
    <Modal title={editing ? '编辑日程' : '新建日程'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label>
          日程标题
          <input
            data-focus
            placeholder="这段时间做什么？"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </label>
        <fieldset>
          <legend>{editing ? '星期' : '星期（可多选）'}</legend>
          <div className="choices">
            {days.map((d) => (
              <button
                type="button"
                aria-pressed={selected.includes(d)}
                key={d}
                onClick={() =>
                  setSelected(
                    editing
                      ? [d]
                      : selected.includes(d)
                        ? selected.filter((v) => v !== d)
                        : [...selected, d],
                  )
                }
              >
                {weekdays[d]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-4">
          {['开始时间', '结束时间'].map((label, i) => (
            <label key={label}>
              {label}
              <input
                list="times"
                value={i ? end : start}
                onChange={(e) => (i ? setEnd : setStart)(e.target.value)}
              />
            </label>
          ))}
        </div>
        <datalist id="times">
          {Array.from({ length: 1440 / s.settings.snapMinutes + 1 }, (_, i) => (
            <option key={i} value={format(i * s.settings.snapMinutes)} />
          ))}
        </datalist>
        <fieldset>
          <legend>分类 · {s.categories.find((c) => c.id === draft.colorId)?.name}</legend>
          <div className="colors flex justify-between">
            {s.categories.map((c) => (
              <button
                key={c.id}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={c.id === draft.colorId}
                style={{ background: c.border }}
                onClick={() => setDraft({ ...draft, colorId: c.id })}
              >
                {draft.colorId === c.id && <Check />}
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          地点
          <input
            placeholder="选填"
            value={draft.location ?? ''}
            onChange={(e) => setDraft({ ...draft, location: e.target.value })}
          />
        </label>
        <label>
          备注
          <textarea
            rows={2}
            placeholder="选填"
            value={draft.notes ?? ''}
            onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <footer>
          {editing && (
            <>
              <button type="button" className="red" onClick={() => save(remaining)}>
                <Trash2 />
                删除
              </button>
              <button type="button" onClick={() => setDraft({ ...draft, id: '' })}>
                <Copy />
                复制
              </button>
            </>
          )}
          <span className="grow" />
          <button type="button" onClick={close}>
            取消
          </button>
          <button className="primary">保存</button>
        </footer>
      </form>
    </Modal>
  )
}
