import type { WeeklySchedule, ScheduleEvent } from '../types/schedule'
import { visible } from './time'
export function stats(s: WeeklySchedule) {
  const { startHour, endHour } = s.settings
  const from = startHour * 60,
    to = endHour * 60
  const conflicts: [ScheduleEvent, ScheduleEvent][] = []
  let count = 0,
    occupied = 0,
    free = 0
  const daily = visible(s.settings).map((day) => {
    const list = s.events
      .filter((e) => e.day === day && e.startMin < to && e.endMin > from)
      .sort((a, b) => a.startMin - b.startMin)
    const gaps: number[][] = []
    let cursor = from,
      used = 0
    for (let i = 0; i < list.length; i++) {
      const item = list[i],
        start = Math.max(from, item.startMin),
        end = Math.min(to, item.endMin)
      if (start > cursor) gaps.push([cursor, start])
      used += Math.max(0, end - Math.max(start, cursor))
      cursor = Math.max(end, cursor)
      for (let j = i + 1; j < list.length && list[j].startMin < end; j++) {
        count++
        if (count <= 100) conflicts.push([item, list[j]])
      }
    }
    if (cursor < to) gaps.push([cursor, to])
    free += to - from - used
    occupied += used
    return { day, gaps, used, list }
  })
  const events = daily.flatMap((d) => d.list)
  const categories = s.categories
    .map((c) => {
      const group = events.filter((e) => e.colorId === c.id)
      return {
        ...c,
        count: group.length,
        minutes: group.reduce((m, e) => m + Math.min(e.endMin, to) - Math.max(e.startMin, from), 0),
      }
    })
    .filter((c) => c.count)
    .sort((a, b) => b.minutes - a.minutes)
  const total = categories.reduce((n, c) => n + c.minutes, 0)
  return { categories, total, occupied, daily, count, conflicts, free }
}
