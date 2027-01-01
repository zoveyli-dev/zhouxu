// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest'
import {
  clearEventDraft,
  draftDataKey,
  getKeepDraft,
  hasDraftContent,
  loadEventDraft,
  saveEventDraft,
  setKeepDraft,
  type EventDraft,
} from '../../src/storage/draftStore'

const sampleDraft: EventDraft = {
  title: '英语听力',
  selected: [1, 3],
  start: '09:00',
  end: '10:30',
  colorId: 'amber',
  location: '图书馆',
  notes: '带耳机',
  linked: true,
}

beforeEach(() => {
  localStorage.clear()
})

it('草稿开关默认开启，关闭时自动清理已保存草稿并持久化偏好', () => {
  expect(getKeepDraft()).toBe(true)
  saveEventDraft(sampleDraft)
  expect(loadEventDraft()).toEqual(sampleDraft)
  setKeepDraft(false)
  expect(getKeepDraft()).toBe(false)
  expect(loadEventDraft()).toBeNull()
  setKeepDraft(true)
  expect(getKeepDraft()).toBe(true)
})

it('损坏草稿安全回退为 null，hasDraftContent 区分空白与已编辑草稿', () => {
  localStorage.setItem(draftDataKey, '{broken')
  expect(loadEventDraft()).toBeNull()
  localStorage.setItem(draftDataKey, JSON.stringify({ title: 123 }))
  expect(loadEventDraft()).toBeNull()
  const base = { day: 1 as const, start: '08:00', end: '09:00', colorId: 'blue' }
  const blank: EventDraft = {
    title: '  ',
    selected: [1],
    start: '08:00',
    end: '09:00',
    colorId: 'blue',
    location: '',
    notes: '',
    linked: true,
  }
  expect(hasDraftContent(blank, base)).toBe(false)
  expect(hasDraftContent({ ...blank, title: '复习' }, base)).toBe(true)
  expect(hasDraftContent({ ...blank, selected: [1, 2] }, base)).toBe(true)
  clearEventDraft()
  expect(loadEventDraft()).toBeNull()
})
