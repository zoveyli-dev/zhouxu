import { expect, it } from 'vitest'
import { makeSchedule, initial } from '../../src/domain/constants'
import { calendar, parseCalendar } from '../../src/domain/ics'
const wrap = (body: string) => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\n' + body + '\r\nEND:VCALENDAR'
const event = (from: string, to: string, rule = '') =>
  ['BEGIN:VEVENT', 'SUMMARY:练习', 'DTSTART:' + from, 'DTEND:' + to, rule, 'END:VEVENT']
    .filter(Boolean)
    .join('\n')
it('AC-11 本周锚点、跨日零点、折行与中文转义往返', () => {
  const s = makeSchedule('测试')
  const e = {
    ...initial().schedules[0].events[0],
    title: '艺术，创作;\\小组,'.repeat(8),
    location: '礼堂,一楼',
    notes: '第一行\n第二行',
    startMin: 1380,
    endMin: 1440,
  }
  s.events = [e]
  const text = calendar(s, new Date(2027, 0, 1, 10))
  expect(text).toContain('DTSTART:20261228T230000\r\nDTEND:20261229T000000')
  expect(text).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO')
  expect(text).toContain('\r\n ')
  for (const line of text.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75)
  const result = parseCalendar(text, 'blue')
  expect(result.adjusted).toBe(0)
  expect(result.events[0]).toMatchObject({ ...e, id: expect.any(String), colorId: 'blue' })
})
it('AC-11 多星期复制、普通日期映射、过短和跨日钳位', () => {
  const a = event('20270101T100000', '20270101T100500', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR')
  const b = event('20270102T235500', '20270103T010000')
  const result = parseCalendar(wrap(a + '\n' + b), 'teal')
  expect(result.events.map((e) => e.day)).toEqual([1, 3, 5, 6])
  expect(result.adjusted).toBe(4)
  expect(result.events[0].endMin).toBe(615)
  expect(result.events[3]).toMatchObject({ startMin: 1425, endMin: 1440 })
})
it('AC-11 UTC 时间按宿主本地时区映射', () => {
  const d = new Date('2027-01-01T20:00:00Z')
  const { events } = parseCalendar(wrap(event('20270101T200000Z', '20270101T210000Z')), 'blue')
  expect(events[0]).toMatchObject({ day: d.getDay(), startMin: d.getHours() * 60 + d.getMinutes() })
})
it('AC-11 拒绝空、无效日期、反序、非法重复和部分损坏的日历', () => {
  const ok = event('20270101T090000', '20270101T100000')
  for (const bad of [
    'xxx',
    wrap(''),
    wrap(ok.replace('0101', '0230')),
    wrap(ok.replace('0900', '1100')),
    wrap(ok + '\n' + ok.replace('SUMMARY:练习', 'SUMMARY: ')),
    wrap(event('20270101T090000', '20270101T100000', 'RRULE:FREQ=WEEKLY;BYDAY=XX')),
    wrap(ok.replace('END:VEVENT', '')),
  ])
    expect(() => parseCalendar(bad, 'blue')).toThrow()
})
