import type { WeeklySchedule } from '../types/schedule'
import { WeeklyGrid } from './WeeklyGrid'
import { LegendBar } from './LegendBar'
export function ExportStage({
  s,
  legend,
  extras,
  print = false,
}: {
  s: WeeklySchedule
  legend: boolean
  extras: boolean
  print?: boolean
}) {
  return (
    <section className="stage" data-theme={s.settings.theme}>
      <h2>{s.name}</h2>
      <WeeklyGrid s={s} print={print} />
      {legend && <LegendBar s={s} />}
      {extras && (
        <div className="extras grid grid-cols-2 gap-6">
          <div>
            <h3>本周待办</h3>
            {s.todos.map((t) => (
              <p key={t.id}>
                {t.completed ? '☑ ' : '□ '}
                {t.text}
              </p>
            ))}
          </div>
          <div>
            <h3>周备注</h3>
            <p>{s.notes}</p>
          </div>
        </div>
      )}
    </section>
  )
}
