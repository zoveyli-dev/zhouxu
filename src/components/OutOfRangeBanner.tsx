import { expand, outside } from '../domain/time'
import { days } from '../domain/constants'
import type { ScheduleSettings, WeeklySchedule } from '../types/schedule'
export function OutOfRangeBanner({
  s,
  change,
}: {
  s: WeeklySchedule
  change: (patch: Partial<ScheduleSettings>) => void
}) {
  const { count, hidden, clipped, hiddenByDay } = outside(s.events, s.settings)
  if (!count && !hiddenByDay) return null
  return (
    <div className="notice no-print">
      {count > 0 && (
        <span>
          {count} 项日程超出显示时段（隐藏 {hidden} 项，部分显示 {clipped} 项）
          <button className="link" onClick={() => change(expand(s.events, s.settings))}>
            一键展开时段
          </button>
        </span>
      )}
      {hiddenByDay > 0 && (
        <span>
          未显示的星期有 {hiddenByDay} 项日程
          <button className="link" onClick={() => change({ visibleDays: days })}>
            显示整周
          </button>
        </span>
      )}
    </div>
  )
}
