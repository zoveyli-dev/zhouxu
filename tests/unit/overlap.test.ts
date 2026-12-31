import { it, expect } from 'vitest'
import { layout } from '../../src/domain/overlap'
import { initial } from '../../src/domain/constants'
const event = initial().schedules[0].events[0]
const place = (slots: number[][]) =>
  layout(slots.map(([startMin, endMin], i) => ({ ...event, id: String(i), startMin, endMin }))).map(
    (x) => [x.colIndex, x.totalColumns],
  )
it('AC-06 紧邻事件与双列、三列、链式连通簇', () => {
  expect(
    place([
      [0, 60],
      [60, 120],
    ]),
  ).toEqual([
    [0, 1],
    [0, 1],
  ])
  expect(
    place([
      [0, 60],
      [30, 90],
      [60, 120],
      [90, 160],
    ]),
  ).toEqual([
    [0, 2],
    [1, 2],
    [0, 2],
    [1, 2],
  ])
  expect(
    place([
      [0, 60],
      [20, 80],
      [40, 120],
      [90, 135],
      [135, 150],
    ]),
  ).toEqual([
    [0, 3],
    [1, 3],
    [2, 3],
    [0, 3],
    [0, 1],
  ])
})
it('AC-06 同起点最长优先、稳定排序与窗口过滤', () => {
  const result = layout(
    [
      { ...event, id: 'c' },
      { ...event, id: 'a' },
      { ...event, id: 'z', endMin: 700 },
      { ...event, id: 'b', endMin: 560 },
    ],
    560,
    600,
  )
  expect(result.map((v) => v.event.id)).toEqual(['z', 'a', 'c'])
})
