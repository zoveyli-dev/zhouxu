import { useMemo, useState } from 'react'
import { Copy, Trash2, Check } from 'lucide-react'
import type { ScheduleEvent, WeeklySchedule, DayOfWeek } from '../types/schedule'
import { days, weekdays, uid } from '../domain/constants'
import {
  buildEndOptions,
  buildStartOptions,
  clamp,
  format,
  formatDuration,
  isOccupied,
  nextEventAfter,
  parseTime,
  validSlot,
} from '../domain/time'
import {
  clearEventDraft,
  getKeepDraft,
  hasDraftContent,
  loadEventDraft,
  saveEventDraft,
  setKeepDraft,
  type EventDraft,
} from '../storage/draftStore'
import { Modal } from './Modal'
import { TimeField } from './TimeField'

const QUICK_DURATIONS = [30, 45, 60, 90, 120] as const

interface Props {
  s: WeeklySchedule
  event: ScheduleEvent
  close: () => void
  save: (events: ScheduleEvent[]) => void
  keepDraft?: boolean
  onKeepDraftChange?: (enabled: boolean) => void
  restoreSlot?: boolean
}
export function EventModal({
  s,
  event,
  close,
  save,
  keepDraft,
  onKeepDraftChange,
  restoreSlot = true,
}: Props) {
  const [localKeepDraft, setLocalKeepDraft] = useState(() => keepDraft ?? getKeepDraft())
  const keepDraftEnabled = keepDraft ?? localKeepDraft
  const initialStart = format(event.startMin)
  const initialEnd = format(event.endMin)
  const [savedDraft] = useState<EventDraft | null>(() =>
    !event.id && keepDraftEnabled ? loadEventDraft() : null,
  )
  const [restored, setRestored] = useState(() => !!savedDraft)
  const [draft, setDraft] = useState<ScheduleEvent>(() => {
    if (!savedDraft) return event
    const validColor = s.categories.some((c) => c.id === savedDraft.colorId)
      ? savedDraft.colorId
      : event.colorId
    return {
      ...event,
      title: savedDraft.title,
      location: savedDraft.location,
      notes: savedDraft.notes,
      colorId: validColor,
    }
  })
  const [start, setStart] = useState(() =>
    savedDraft && restoreSlot ? savedDraft.start : initialStart,
  )
  const [end, setEnd] = useState(() => (savedDraft && restoreSlot ? savedDraft.end : initialEnd))
  const [durationMin, setDurationMin] = useState(() => {
    const a = parseTime(savedDraft && restoreSlot ? savedDraft.start : initialStart)
    const b = parseTime(savedDraft && restoreSlot ? savedDraft.end : initialEnd)
    return Number.isFinite(a) && Number.isFinite(b) && b - a >= 15
      ? b - a
      : Math.max(15, event.endMin - event.startMin)
  })
  const [showAllStart, setShowAllStart] = useState(
    () =>
      event.startMin < s.settings.startHour * 60 || event.startMin >= s.settings.endHour * 60,
  )
  const [showAllEnd, setShowAllEnd] = useState(
    () => event.endMin > s.settings.endHour * 60,
  )
  const [selected, setSelected] = useState<DayOfWeek[]>(() =>
    savedDraft && restoreSlot && savedDraft.selected.length ? savedDraft.selected : [event.day],
  )
  const [error, setError] = useState('')
  const [groupDays, setGroupDays] = useState<DayOfWeek[]>(() =>
    Array.from(new Set(s.events.filter((e) => e.seriesId === event.seriesId).map((e) => e.day))),
  )
  const [scope, setScope] = useState('one')
  const [linked, setLinked] = useState(() => (savedDraft ? savedDraft.linked : true))
  const siblings = draft.seriesId ? s.events.filter((e) => e.seriesId === draft.seriesId) : []
  const all = siblings.length > 1 && scope === 'all'
  const editing = !!draft.id
  const remaining = s.events.filter((e) =>
    all ? e.seriesId !== draft.seriesId : e.id !== draft.id,
  )
  function toggleKeepDraft(enabled: boolean) {
    setLocalKeepDraft(enabled)
    setKeepDraft(enabled)
    if (!enabled) setRestored(false)
    onKeepDraftChange?.(enabled)
  }
  function resetDraft() {
    clearEventDraft()
    setRestored(false)
    setDraft(event)
    setStart(initialStart)
    setEnd(initialEnd)
    setDurationMin(Math.max(15, event.endMin - event.startMin))
    setSelected([event.day])
    setLinked(true)
    setError('')
  }
  const parsedStart = parseTime(start)
  const parsedEnd = parseTime(end)
  const focusDay = (all ? groupDays[0] : selected[0]) ?? event.day
  const canToggleAll = s.settings.startHour > 0 || s.settings.endHour < 24
  const nextUp = useMemo(
    () =>
      Number.isFinite(parsedStart)
        ? nextEventAfter(s.events, focusDay, parsedStart, draft.id || undefined)
        : undefined,
    [s.events, focusDay, parsedStart, draft.id],
  )
  const startOptions = useMemo(() => {
    const mins = buildStartOptions(
      s.settings.startHour,
      s.settings.endHour,
      s.settings.snapMinutes,
      showAllStart,
      parsedStart,
    )
    return mins.map((minute) => {
      const occupied = isOccupied(s.events, focusDay, minute, draft.id || undefined)
      return {
        minute,
        occupied,
        meta: occupied ? '已有安排' : undefined,
      }
    })
  }, [
    s.settings.startHour,
    s.settings.endHour,
    s.settings.snapMinutes,
    showAllStart,
    parsedStart,
    s.events,
    focusDay,
    draft.id,
  ])
  const endOptions = useMemo(() => {
    const mins = buildEndOptions(
      parsedStart,
      s.settings.endHour,
      s.settings.snapMinutes,
      showAllEnd,
      parsedEnd,
      nextUp?.startMin,
    )
    const base = Number.isFinite(parsedStart) ? parsedStart : 0
    return mins.map((minute) => {
      const dur = formatDuration(minute - base)
      const fitsNext = nextUp && minute === nextUp.startMin
      return {
        minute,
        highlight: !!fitsNext,
        meta: fitsNext ? `${dur} · 接上「${nextUp.title}」` : dur,
      }
    })
  }, [
    parsedStart,
    s.settings.endHour,
    s.settings.snapMinutes,
    showAllEnd,
    parsedEnd,
    nextUp,
  ])
  function handleStartChange(nextValue: string) {
    setStart(nextValue)
    const m = parseTime(nextValue)
    if (Number.isFinite(m) && m >= 0 && m <= 1425) {
      setEnd(format(clamp(m + durationMin, m + 15, 1440)))
    }
  }
  function handleStartPick(minute: number) {
    setStart(format(minute))
    setEnd(format(clamp(minute + durationMin, minute + 15, 1440)))
  }
  function handleEndChange(nextValue: string) {
    setEnd(nextValue)
    const m = parseTime(nextValue)
    if (Number.isFinite(parsedStart) && Number.isFinite(m) && m - parsedStart >= 15) {
      setDurationMin(m - parsedStart)
    }
  }
  function handleEndPick(minute: number) {
    setEnd(format(minute))
    if (Number.isFinite(parsedStart) && minute - parsedStart >= 15) {
      setDurationMin(minute - parsedStart)
    }
  }
  function applyDuration(minutes: number) {
    if (!Number.isFinite(parsedStart) || parsedStart + minutes > 1440) return
    setDurationMin(minutes)
    setEnd(format(parsedStart + minutes))
  }
  function handleCancel() {
    if (!editing) {
      const currentDraft: EventDraft = {
        title: draft.title,
        selected,
        start,
        end,
        colorId: draft.colorId,
        location: draft.location ?? '',
        notes: draft.notes ?? '',
        linked,
      }
      if (
        keepDraftEnabled &&
        hasDraftContent(currentDraft, {
          day: event.day,
          start: initialStart,
          end: initialEnd,
          colorId: event.colorId,
        })
      ) {
        saveEventDraft(currentDraft)
      } else {
        clearEventDraft()
      }
    }
    close()
  }
  function submit() {
    const startMin = parseTime(start),
      endMin = parseTime(end)
    if (!draft.title.trim()) return setError('请填写日程标题')
    if (!(all ? groupDays : selected).length) return setError('请至少选择一天')
    if (!Number.isFinite(startMin + endMin)) return setError('请输入 00:00 至 24:00 之间的时间')
    if (endMin <= startMin) return setError('结束时间必须晚于开始时间')
    if (!validSlot(startMin, endMin)) return setError('日程时长不能少于 15 分钟')
    const updated = { ...draft, title: draft.title.trim(), startMin, endMin }
    if (editing) {
      if (all) {
        const patch: Partial<ScheduleEvent> = {}
        for (const field of ['title', 'location', 'notes', 'colorId'] as const)
          if (updated[field] !== event[field]) Object.assign(patch, { [field]: updated[field] })
        if (startMin !== event.startMin || endMin !== event.endMin)
          Object.assign(patch, { startMin, endMin })
        const extra = groupDays.filter((d) => !siblings.some((e) => e.day === d))
        const keep = s.events.filter(
          (e) => e.seriesId !== draft.seriesId || groupDays.includes(e.day),
        )
        if (!Object.keys(patch).length && !extra.length && keep.length === s.events.length)
          return close()
        return save([
          ...keep.map((e) => (e.seriesId === draft.seriesId ? { ...e, ...patch } : e)),
          ...extra.map((day) => ({ ...updated, id: uid(), day })),
        ])
      }
      const changed = {
        ...updated,
        day: selected[0],
        seriesId: scope === 'detach' ? undefined : updated.seriesId,
      }
      if ((Object.keys(changed) as (keyof ScheduleEvent)[]).every((k) => changed[k] === event[k])) {
        close()
        return
      }
      save(s.events.map((e) => (e.id === draft.id ? changed : e)))
    } else {
      clearEventDraft()
      const seriesId = linked && selected.length > 1 ? uid() : undefined
      save([...s.events, ...selected.map((day) => ({ ...updated, day, id: uid(), seriesId }))])
    }
  }
  return (
    <Modal title={editing ? '编辑日程' : '新建日程'} close={handleCancel} closeOnBackdrop={false}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {!editing && restored && (
          <div className="draft-bar" role="status">
            <span>已恢复上次未保存的草稿</span>
            <button type="button" className="link" onClick={resetDraft}>
              清空草稿
            </button>
          </div>
        )}
        <label>
          日程标题
          <input
            data-focus
            placeholder="这段时间做什么？"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
        </label>
        {siblings.length > 1 && (
          <label>
            应用范围
            <select aria-label="应用范围" value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="one">仅此项</option>
              <option value="all">全部关联日程（{siblings.length} 项）</option>
              <option value="detach">此项解除关联</option>
            </select>
          </label>
        )}
        <fieldset>
          <legend>{editing && !all ? '星期' : '星期（可多选）'}</legend>
          <div className="choices">
            {days.map((d) => (
              <button
                type="button"
                aria-pressed={all ? groupDays.includes(d) : selected.includes(d)}
                key={d}
                onClick={() =>
                  all
                    ? setGroupDays(
                        groupDays.includes(d)
                          ? groupDays.filter((day) => day !== d)
                          : [...groupDays, d],
                      )
                    : setSelected(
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
        {!editing && selected.length > 1 && (
          <label className="check">
            <input type="checkbox" checked={linked} onChange={(e) => setLinked(e.target.checked)} />
            关联这些日程，方便统一修改
          </label>
        )}
        <div className="grid grid-cols-2 gap-4">
          <TimeField
            label="开始时间"
            value={start}
            timeFormat={s.settings.timeFormat}
            options={startOptions}
            showingAll={showAllStart}
            canToggleAll={canToggleAll}
            onToggleAll={() => setShowAllStart((v) => !v)}
            onChange={handleStartChange}
            onPick={handleStartPick}
          />
          <TimeField
            label="结束时间"
            value={end}
            timeFormat={s.settings.timeFormat}
            options={endOptions}
            showingAll={showAllEnd}
            canToggleAll={canToggleAll}
            onToggleAll={() => setShowAllEnd((v) => !v)}
            onChange={handleEndChange}
            onPick={handleEndPick}
          />
        </div>
        {Number.isFinite(parsedStart) && parsedStart <= 1425 && (
          <div className="durations" role="group" aria-label="快捷时长">
            <small>时长</small>
            {QUICK_DURATIONS.map((mins) => {
              const disabled = parsedStart + mins > 1440
              const active = Number.isFinite(parsedEnd) && parsedEnd - parsedStart === mins
              return (
                <button
                  key={mins}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => applyDuration(mins)}
                >
                  {formatDuration(mins)}
                </button>
              )
            })}
            {nextUp &&
              nextUp.startMin - parsedStart >= 15 &&
              nextUp.startMin - parsedStart <= 180 &&
              !QUICK_DURATIONS.includes(
                (nextUp.startMin - parsedStart) as (typeof QUICK_DURATIONS)[number],
              ) && (
                <button
                  type="button"
                  aria-pressed={parsedEnd === nextUp.startMin}
                  onClick={() => applyDuration(nextUp.startMin - parsedStart)}
                >
                  至 {format(nextUp.startMin)}
                </button>
              )}
          </div>
        )}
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
        {!editing && (
          <label className="check">
            <input
              type="checkbox"
              checked={keepDraftEnabled}
              onChange={(e) => toggleKeepDraft(e.target.checked)}
            />
            取消新建时保留草稿
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          {editing && (
            <>
              <button
                type="button"
                className="red"
                onClick={() => {
                  if (!all || confirm('删除全部 ' + siblings.length + ' 项关联日程？'))
                    save(remaining)
                }}
              >
                <Trash2 />
                {all ? '删除全部关联' : '删除'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope('one')
                  setDraft({ ...draft, id: '', seriesId: undefined })
                }}
              >
                <Copy />
                复制
              </button>
            </>
          )}
          <span className="grow" />
          <button type="button" onClick={handleCancel}>
            取消
          </button>
          <button className="primary">保存</button>
        </footer>
      </form>
    </Modal>
  )
}
