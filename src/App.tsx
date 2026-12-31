import { useCallback, useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import type { ScheduleEvent, ScheduleSettings } from './types/schedule'
import { makeSchedule } from './domain/constants'
import { visible } from './domain/time'
import { append, cloneSchedule, removeCurrent } from './domain/backup'
import { useWorkspace } from './state/useWorkspace'
import { HeaderBar, type Action } from './components/HeaderBar'
import { Toolbar } from './components/Toolbar'
import { ScheduleModal, type ScheduleAction } from './components/ScheduleModal'
import { WeeklyGrid } from './components/WeeklyGrid'
import { EventModal } from './components/EventModal'
import { SidebarPanel } from './components/SidebarPanel'
import { LegendBar } from './components/LegendBar'
import { ExportModal } from './components/ExportModal'
import { ExportStage } from './components/ExportStage'
import { OutOfRangeBanner } from './components/OutOfRangeBanner'
import { Toast } from './components/Toast'

export function App() {
  const { data, current: s, edit, replace, saved, travel, notice, history } = useWorkspace()
  const [side, setSide] = useState(() => window.innerWidth > 1000)
  const [modal, setModal] = useState<ScheduleAction | 'export' | 'import'>()
  const [event, setEvent] = useState<ScheduleEvent>()
  const [message, report] = useState(notice)
  const dismiss = useCallback(() => report(''), [])
  const [printing, setPrinting] = useState<{ legend: boolean; extras: boolean }>()
  function close() {
    setModal(undefined)
    setEvent(undefined)
  }
  function settings(patch: Partial<ScheduleSettings>) {
    edit({ settings: { ...s.settings, ...patch } })
  }
  function commit(item: ScheduleEvent) {
    edit({ events: s.events.map((e) => (e.id === item.id ? item : e)) })
  }
  function print(legend = s.settings.showLegend, extras = true) {
    close()
    setPrinting({ legend, extras })
  }
  useEffect(() => {
    if (printing) {
      window.print()
      setPrinting(undefined)
    }
  }, [printing])
  function act(action: Action) {
    if (action === 'copy') replace(append(data, cloneSchedule(s, s.name + ' · 副本')))
    else if (action === 'print') print()
    else setModal(action)
  }
  useEffect(() => {
    function menus(except?: EventTarget | null) {
      document.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((m) => {
        if (!(except instanceof Node) || !m.contains(except)) m.open = false
      })
    }
    function outside(e: PointerEvent) {
      menus(e.target)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') menus()
      if (
        event ||
        modal ||
        !(e.ctrlKey || e.metaKey) ||
        e.altKey ||
        (e.target instanceof HTMLElement && e.target.closest('input,textarea,[contenteditable]'))
      )
        return
      const k = e.key.toLowerCase()
      if (k === 'z' || k === 'y') {
        e.preventDefault()
        travel(k === 'y' || e.shiftKey ? 'redo' : 'undo')
      }
    }
    window.addEventListener('keydown', key)
    document.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', outside)
    }
  }, [event, modal, travel])
  return (
    <div className="app" data-theme={s.settings.theme}>
      <HeaderBar
        data={data}
        history={history}
        travel={travel}
        saved={saved}
        select={(activeScheduleId) => replace({ ...data, activeScheduleId })}
        act={act}
      />
      {!saved && (
        <div role="alert" className="notice no-print">
          无法保存到本机，请清理浏览器存储空间或立即导出备份。
        </div>
      )}
      <Toolbar
        key={s.id}
        settings={s.settings}
        change={settings}
        side={side}
        toggle={() => setSide(!side)}
      />
      <OutOfRangeBanner s={s} change={settings} />
      <main>
        <section className="board" key={s.id}>
          <div className="scroller">
            <WeeklyGrid s={s} open={setEvent} commit={commit} />
          </div>
          <div className="board-foot flex items-center">
            {s.settings.showLegend && <LegendBar s={s} edit={edit} />}
            <span className="grow" />
            <button
              className="link no-print"
              onClick={() =>
                setEvent({
                  id: '',
                  title: '',
                  day: visible(s.settings)[0],
                  startMin: s.settings.startHour * 60,
                  endMin: s.settings.startHour * 60 + 60,
                  colorId: s.categories[0].id,
                })
              }
            >
              <Plus />
              添加日程
            </button>
          </div>
        </section>
        {side && (
          <>
            <button className="scrim" aria-label="收起抽屉" onClick={() => setSide(false)} />
            <SidebarPanel key={'side' + s.id} s={s} edit={edit} close={() => setSide(false)} />
          </>
        )}
      </main>
      {modal &&
        (modal === 'export' || modal === 'import' ? (
          <ExportModal
            s={s}
            data={data}
            mode={modal}
            close={close}
            replace={replace}
            report={report}
            print={print}
            add={(events) => edit({ events })}
          />
        ) : (
          <ScheduleModal
            action={modal}
            current={s.name}
            close={close}
            submit={(name, template) => {
              if (modal === 'new') replace(append(data, makeSchedule(name, template)))
              if (modal === 'delete') replace(removeCurrent(data))
              if (modal === 'rename') edit({ name })
              if (modal === 'clear') edit({ events: [], todos: [], notes: '' })
              close()
            }}
          />
        ))}
      {event && (
        <EventModal
          s={s}
          event={event}
          close={close}
          save={(events) => {
            edit({ events })
            close()
          }}
        />
      )}
      {message && <Toast message={message} close={dismiss} />}
      <div className="print-only">
        <ExportStage
          s={s}
          legend={printing?.legend ?? s.settings.showLegend}
          extras={printing?.extras ?? true}
          print
        />
      </div>
    </div>
  )
}
