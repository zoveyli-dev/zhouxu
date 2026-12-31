import type { WeeklySchedule } from '../types/schedule'
import { days, weekdays } from '../domain/constants'
import { visible, expand } from '../domain/time'
import { WeeklyGrid } from './WeeklyGrid'
import { LegendBar } from './LegendBar'
export function ExportStage({
  s,
  legend,
  extras,
  print = false,
  full = false,
  wall = false,
  phone = false,
  todos = extras,
}: {
  s: WeeklySchedule
  legend: boolean
  extras: boolean
  print?: boolean
  full?: boolean
  wall?: boolean
  phone?: boolean
  todos?: boolean
}) {
  const settings = full
    ? { ...s.settings, ...expand(s.events, s.settings), visibleDays: days }
    : s.settings
  const shown = visible(settings)
  const groups = phone && shown.length > 4 ? [shown.slice(0, 4), shown.slice(4)] : [shown]
  const events = extras ? s.events : s.events.map((e) => ({ ...e, notes: undefined }))
  const withNotes = extras
    ? events.filter(
        (e) =>
          e.notes &&
          shown.includes(e.day) &&
          e.startMin < settings.endHour * 60 &&
          e.endMin > settings.startHour * 60,
      )
    : []
  return (
    <section className={phone ? 'stage phone' : 'stage'} data-theme={s.settings.theme}>
      <h2>{s.name}</h2>
      {groups.map((group) => (
        <WeeklyGrid
          key={group.join()}
          s={{ ...s, events, settings: { ...settings, visibleDays: group } }}
          gridHeight={wall ? (phone ? 1020 / groups.length : 515) : undefined}
          print={print}
        />
      ))}
      {legend && <LegendBar s={s} />}
      {(extras || todos) && (
        <div className="extras grid grid-cols-2 gap-6">
          {todos && (
            <div>
              <h3>本周待办</h3>
              {s.todos.map((t) => (
                <p key={t.id}>
                  {t.completed ? '☑ ' : '□ '}
                  {t.text}
                </p>
              ))}
            </div>
          )}
          {extras && (
            <div>
              <h3>周备注</h3>
              <p>{s.notes}</p>
              {withNotes.map((e) => (
                <p key={e.id}>
                  {weekdays[e.day]} · {e.title} · {e.notes}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
