import { expect, it } from 'vitest'
import { makeSchedule, initial } from '../../src/domain/constants'
import { append, cloneSchedule, removeCurrent } from '../../src/domain/backup'
import { validWorkspace } from '../../src/domain/validation'
it('AC-01 三个模板各自独立，删除最后一套保留空白周', () => {
  let w = initial()
  for (const template of ['college', 'work', 'blank'] as const) {
    const s = makeSchedule(template, template)
    expect(s.events.length > 0).toBe(template !== 'blank')
    w = append(w, s)
    expect(w.activeScheduleId).toBe(s.id)
  }
  for (let i = 0; i < 4; i++) {
    w = removeCurrent(w)
    expect(validWorkspace(w)).toBe(true)
  }
  expect(w.schedules).toHaveLength(1)
  expect(w.schedules[0]).toMatchObject({ events: [], todos: [], notes: '' })
})
it('AC-01 副本的嵌套引用、标识与原件独立', () => {
  const original = initial().schedules[0],
    copy = cloneSchedule(original)
  expect(copy.settings).toEqual(original.settings)
  expect(copy.notes).toEqual(original.notes)
  expect(copy.events[0].id).not.toBe(original.events[0].id)
  expect(copy.todos[0].id).not.toBe(original.todos[0].id)
  copy.categories[0].name = '新分类'
  copy.settings.visibleDays.pop()
  copy.events.pop()
  copy.todos.pop()
  expect(original.categories[0].name).toBe('工作')
  expect(original.settings.visibleDays).toHaveLength(7)
  expect(original.events.length).toBe(copy.events.length + 1)
  expect(original.todos.length).toBe(copy.todos.length + 1)
})
