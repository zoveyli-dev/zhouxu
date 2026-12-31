import { stats } from '../domain/stats'
import { format } from '../domain/time'
import { weekdays } from '../domain/constants'
import type { WeeklySchedule } from '../types/schedule'
const duration = (m: number) =>
  [m >= 60 ? Math.floor(m / 60) + '时' : '', m % 60 || !m ? (m % 60) + '分' : ''].join('')
export function Stats({ s, locate }: { s: WeeklySchedule; locate?: (id: string) => void }) {
  const { categories, total, occupied, daily, conflicts, count, free } = stats(s)
  const { startHour, endHour, timeFormat } = s.settings
  const time = (m: number) => format(m, timeFormat)
  return (
    <section className="stats">
      <p className="hint">
        可见 {daily.length} 天 · {time(startHour * 60)} – {time(endHour * 60)}
      </p>
      <div className="metrics">
        <div>
          排程合计<strong>{duration(total)}</strong>
        </div>
        <div>
          去重占用<strong>{duration(occupied)}</strong>
        </div>
        <div>
          空闲时间<strong>{duration(free)}</strong>
        </div>
        <div>
          冲突对数<strong>{count}</strong>
        </div>
      </div>
      <h3>分类占比</h3>
      <div className="segments">
        {categories.map((c) => (
          <i key={c.id} style={{ background: c.border, flex: c.minutes }} />
        ))}
      </div>
      {!total && <p className="hint">当前范围内暂无日程</p>}
      {categories.map((c) => (
        <div className="stat-line" key={c.id}>
          <i style={{ background: c.border }} />
          <span className="grow">
            {c.name} · {c.count} 项
          </span>
          {duration(c.minutes)}
          <small>{Math.round((c.minutes / total) * 100)}%</small>
        </div>
      ))}
      <h3>每日占用与空闲</h3>
      <p className="hint">展开星期查看空闲时段</p>
      {daily.map((d) => (
        <details key={d.day}>
          <summary>
            {weekdays[d.day]}
            <span className="grow">
              <i style={{ width: (d.used / ((endHour - startHour) * 60)) * 100 + '%' }} />
            </span>
            {duration(d.used)}
          </summary>
          {d.gaps.map(([a, b]) => (
            <p key={a}>
              {time(a)} – {time(b)} · {duration(b - a)}
            </p>
          ))}
          {!d.gaps.length && <p>暂无空闲</p>}
        </details>
      ))}
      {count > 0 && <h3>冲突日程{count > 100 ? '（前 100 对）' : ''}</h3>}
      {conflicts.map(([a, b], i) => (
        <button key={i} onClick={() => locate?.(a.id)}>
          {weekdays[a.day]} {time(b.startMin)} · {a.title} / {b.title}
        </button>
      ))}
    </section>
  )
}
