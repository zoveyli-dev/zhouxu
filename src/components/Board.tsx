import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Plus,
  MousePointer2,
  X,
} from 'lucide-react'
import type { ScheduleEvent, WeeklySchedule, DayOfWeek } from '../types/schedule'
import { uid } from '../domain/constants'
import { suggestSlot } from '../domain/time'
import type { Update } from '../state/useWorkspace'
import { WeeklyGrid } from './WeeklyGrid'
import { LegendBar } from './LegendBar'

export function Board({
  s,
  edit,
  open,
  focus,
  report,
}: {
  s: WeeklySchedule
  edit: Update
  open: (e: ScheduleEvent, fromSlot?: boolean) => void
  focus: boolean
  report: (msg: string) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [height, resize] = useState(0)
  const openFromGrid = useCallback((item: ScheduleEvent) => open(item, true), [open])
  const [ids, choose] = useState<string[]>([])
  const [mode, toggle] = useState(false)
  const clipboard = useRef<ScheduleEvent[]>([])
  const { events, settings } = s
  const { snapMinutes: step } = settings
  const chosen = events.filter((e) => ids.includes(e.id))
  const active = mode || chosen.length > 0
  useEffect(() => {
    const node = ref.current!
    const observer = new ResizeObserver(() => resize(node.clientHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  function clear() {
    toggle(false)
    choose([])
  }
  function select(id: string) {
    choose(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id])
  }
  function apply(fn: (e: ScheduleEvent) => ScheduleEvent) {
    edit({ events: events.map((e) => (ids.includes(e.id) ? fn(e) : e)) })
  }
  function shift(day: number, min: number) {
    if (chosen.some((e) => e.startMin + min < 0 || e.endMin + min > 1440))
      return report('有日程将跨过午夜，本次未移动')
    apply((e) => ({
      ...e,
      day: ((e.day + day + 7) % 7) as DayOfWeek,
      startMin: e.startMin + min,
      endMin: e.endMin + min,
    }))
  }
  function copy(items: ScheduleEvent[]) {
    const copies = items
      .filter((e) => s.categories.some((c) => c.id === e.colorId))
      .map((e) => ({ ...e, id: uid(), seriesId: undefined, day: ((e.day + 1) % 7) as DayOfWeek }))
    if (copies.length !== items.length) return report('分类已变更，请重新复制')
    edit({ events: [...events, ...copies] })
    choose(copies.map((e) => e.id))
    report('已复制到次日')
  }
  function remove() {
    if (chosen.length > 1 && !confirm('删除选中的 ' + chosen.length + ' 项日程？')) return
    edit({ events: events.filter((e) => !ids.includes(e.id)) })
    clear()
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open],.preview')) {
        clear()
        return
      }
      if (
        document.querySelector('dialog[open]') ||
        (e.target instanceof HTMLElement &&
          e.target.closest('input,textarea,select,[contenteditable]'))
      )
        return
      const ctrl = e.ctrlKey || e.metaKey
      const k = e.key.toLowerCase()
      if (ctrl && k === 'v' && clipboard.current.length) {
        e.preventDefault()
        copy(clipboard.current)
        return
      }
      if (!active) return
      if (k === 'escape') {
        clear()
        return
      }
      if (!chosen.length) return
      if (ctrl && k === 'c') {
        clipboard.current = chosen
        report('已复制，按 Ctrl + V 粘贴到次日')
      } else if (ctrl && k === 'd') copy(chosen)
      else if (k === 'delete') remove()
      else if (k === 'arrowleft') shift(-1, 0)
      else if (k === 'arrowright') shift(1, 0)
      else if (k === 'arrowup') shift(0, -step)
      else if (k === 'arrowdown') shift(0, step)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const fit =
    settings.fit && height
      ? Math.max((settings.endHour - settings.startHour) * 22, height - 63)
      : undefined
  return (
    <section className="board">
      <div className="scroller" ref={ref}>
        <WeeklyGrid
          s={s}
          open={openFromGrid}
          gridHeight={fit}
          commit={(item) => edit({ events: events.map((e) => (e.id === item.id ? item : e)) })}
          selection={ids}
          select={select}
          selecting={mode}
          duplicate={(item) => edit({ events: [...events, item] })}
        />
      </div>
      {active ? (
        <div className="batch no-print">
          <strong>已选 {chosen.length} 项</strong>
          <button onClick={() => choose(events.map((e) => e.id))}>全选本周</button>
          <fieldset disabled={!chosen.length} className="flex items-center flex-wrap">
            <select
              value=""
              aria-label="批量改色"
              onChange={(e) => {
                const colorId = e.target.value
                apply((item) => ({ ...item, colorId }))
              }}
            >
              <option value="" disabled>
                分类
              </option>
              {s.categories.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button title="前一天" onClick={() => shift(-1, 0)}>
              <ArrowLeft />
            </button>
            <button title="后一天" onClick={() => shift(1, 0)}>
              <ArrowRight />
            </button>
            <button title={'提前 ' + step + ' 分钟'} onClick={() => shift(0, -step)}>
              <ArrowUp />
            </button>
            <button title={'推迟 ' + step + ' 分钟'} onClick={() => shift(0, step)}>
              <ArrowDown />
            </button>
            <button title="复制到次日" onClick={() => copy(chosen)}>
              <Copy />
            </button>
            <button title="删除所选" className="red" onClick={remove}>
              <Trash2 />
            </button>
          </fieldset>
          <button onClick={clear}>
            <X />
            取消选择
          </button>
        </div>
      ) : (
        !focus && (
          <div className="board-foot flex items-center">
            <LegendBar s={s} edit={edit} hideColors={!settings.showLegend} />
            <span className="grow" />
            <button
              className="link"
              title="Ctrl + 单击多选，Alt + 拖动复制"
              onClick={() => toggle(true)}
            >
              <MousePointer2 />
              多选
            </button>
            <button
              className="link"
              onClick={() => {
                const slot = suggestSlot(s)
                open(
                  {
                    id: '',
                    title: '',
                    day: slot.day,
                    startMin: slot.startMin,
                    endMin: slot.endMin,
                    colorId: s.categories[0].id,
                  },
                  false,
                )
              }}
            >
              <Plus />
              添加日程
            </button>
          </div>
        )
      )}
    </section>
  )
}
