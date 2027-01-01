import { useCallback, useEffect, useState } from 'react'
import { Minimize } from 'lucide-react'
import { Board } from './components/Board'
import { Versions } from './components/Versions'
import type { ScheduleEvent, ScheduleSettings } from './types/schedule'
import { makeSchedule } from './domain/constants'
import { append, cloneSchedule, removeCurrent } from './domain/backup'
import { getKeepDraft, setKeepDraft } from './storage/draftStore'
import { useWorkspace } from './state/useWorkspace'
import { HeaderBar, type Action } from './components/HeaderBar'
import { Toolbar } from './components/Toolbar'
import { ScheduleModal, type ScheduleAction } from './components/ScheduleModal'
import { EventModal } from './components/EventModal'
import { SidebarPanel } from './components/SidebarPanel'
import { ExportModal } from './components/ExportModal'
import { ExportStage } from './components/ExportStage'
import { OutOfRangeBanner } from './components/OutOfRangeBanner'
import { Toast } from './components/Toast'

export function App() {
  const {
    data,
    current: s,
    edit,
    replace,
    overwrite,
    reload,
    saved,
    status,
    travel,
    notice,
    history,
  } = useWorkspace()
  const [side, setSide] = useState(() => window.innerWidth > 1000)
  const [modal, setModal] = useState<ScheduleAction | 'versions' | 'export' | 'import'>()
  const [eventState, setEventState] = useState<{ event: ScheduleEvent; fromSlot: boolean }>()
  const event = eventState?.event
  const openEvent = useCallback(
    (item: ScheduleEvent, fromSlot = false) => setEventState({ event: item, fromSlot }),
    [],
  )
  const [keepDraft, updateKeepDraft] = useState(getKeepDraft)
  function toggleKeepDraft(enabled: boolean) {
    setKeepDraft(enabled)
    updateKeepDraft(enabled)
  }
  const [message, report] = useState(notice)
  const dismiss = useCallback(() => report(''), [])
  const [printing, setPrinting] = useState<{
    legend: boolean
    extras: boolean
    full: boolean
    todos: boolean
  }>()
  function close() {
    setModal(undefined)
    setEventState(undefined)
  }
  function settings(patch: Partial<ScheduleSettings>) {
    edit({ settings: { ...s.settings, ...patch } })
  }
  const [focus, setFocus] = useState(false)
  function leave() {
    setFocus(false)
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  }
  useEffect(() => {
    function exit() {
      if (!document.fullscreenElement) setFocus(false)
    }
    function esc(e: KeyboardEvent) {
      if (focus && e.key === 'Escape' && !document.querySelector('dialog[open],.preview,.batch'))
        leave()
    }
    document.addEventListener('fullscreenchange', exit)
    window.addEventListener('keydown', esc, true)
    return () => {
      document.removeEventListener('fullscreenchange', exit)
      window.removeEventListener('keydown', esc, true)
    }
  }, [focus])
  function print(legend = s.settings.showLegend, extras = false, full = false, todos = false) {
    close()
    setPrinting({ legend, extras, full, todos })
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
      if (document.querySelector('dialog[open]')) return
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
    <div className="app" data-save={status} data-theme={s.settings.theme}>
      {!focus && (
        <HeaderBar
          data={data}
          history={history}
          travel={travel}
          saved={saved}
          select={(activeScheduleId) => replace({ ...data, activeScheduleId })}
          act={act}
        />
      )}
      {status === 'conflict' ? (
        <div role="alert" className="notice no-print">
          其他标签页已更新，已暂停保存。覆盖前会先留存最新版本。
          <button className="link" onClick={() => setModal('export')}>
            导出本页
          </button>
          <button onClick={reload}>加载最新数据</button>
          <button className="red" onClick={async () => report(await overwrite())}>
            以当前页覆盖
          </button>
        </div>
      ) : status === 'limited' ? (
        <div className="notice no-print">本机空间有限，部分历史版本未保留，请导出备份。</div>
      ) : (
        status === 'failed' && (
          <div role="alert" className="notice no-print">
            无法保存到本机，请清理浏览器存储空间或立即导出备份。
          </div>
        )
      )}
      {focus ? (
        <div className="focus-head no-print">
          <strong>{s.name}</strong>
          <button onClick={leave}>
            <Minimize />
            退出专注全屏
          </button>
        </div>
      ) : (
        <Toolbar
          focus={() => {
            setFocus(true)
            void document.documentElement.requestFullscreen?.().catch(() => {})
          }}
          key={s.id}
          settings={s.settings}
          change={settings}
          side={side}
          toggle={() => setSide(!side)}
          keepDraft={keepDraft}
          onKeepDraftChange={toggleKeepDraft}
        />
      )}
      {!focus && <OutOfRangeBanner s={s} change={settings} />}
      <main>
        <Board
          key={s.id}
          s={s}
          edit={edit}
          focus={focus}
          open={openEvent}
          report={report}
        />
        {!focus && side && (
          <>
            <button className="scrim" aria-label="收起抽屉" onClick={() => setSide(false)} />
            <SidebarPanel
              locate={(id) => {
                if (window.innerWidth <= 1000) setSide(false)
                const block = Array.from(
                  document.querySelectorAll<HTMLElement>('.board .event'),
                ).find((el) => el.dataset.id === id)
                block?.scrollIntoView({ block: 'center', inline: 'center' })
                block?.focus()
                block?.animate(
                  [{ outline: '3px solid var(--accent)' }, { outline: '3px solid transparent' }],
                  { duration: 1800 },
                )
              }}
              key={'side' + s.id}
              s={s}
              edit={edit}
              close={() => setSide(false)}
            />
          </>
        )}
      </main>
      {modal &&
        (modal === 'versions' ? (
          <Versions data={data} restore={(data) => replace(data, true)} close={close} />
        ) : modal === 'export' || modal === 'import' ? (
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
      {eventState && (
        <EventModal
          s={s}
          event={eventState.event}
          restoreSlot={!eventState.fromSlot}
          keepDraft={keepDraft}
          onKeepDraftChange={toggleKeepDraft}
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
          extras={printing?.extras ?? false}
          full={printing?.full}
          todos={printing?.todos ?? false}
          print
        />
      </div>
    </div>
  )
}
