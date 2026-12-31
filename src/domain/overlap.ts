import type { ScheduleEvent } from '../types/schedule'
export function layout(events: ScheduleEvent[], start = 0, end = 1440) {
  const sorted = events
    .filter((e) => e.startMin < end && e.endMin > start)
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin || a.id.localeCompare(b.id))
  const clusters: ScheduleEvent[][] = []
  let lastEnd = -1
  for (const e of sorted) {
    if (e.startMin >= lastEnd) clusters.push([])
    clusters[clusters.length - 1].push(e)
    lastEnd = Math.max(lastEnd, e.endMin)
  }
  return clusters.flatMap((cluster) => {
    const ends: number[] = []
    const columns = cluster.map((event) => {
      let colIndex = ends.findIndex((end) => end <= event.startMin)
      if (colIndex < 0) colIndex = ends.length
      ends[colIndex] = event.endMin
      return { event, colIndex, colSpan: 1 }
    })
    return columns.map((c) => ({ ...c, totalColumns: ends.length }))
  })
}
