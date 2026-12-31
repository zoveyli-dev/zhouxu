import { useState } from 'react'
import { uid } from '../domain/constants'
import { PencilLine, X } from 'lucide-react'
import type { WeeklySchedule } from '../types/schedule'
import type { Update } from '../state/useWorkspace'
import { Modal } from './Modal'
function tint(hex: string, white: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - white) + 255 * white)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
export function LegendBar({
  s,
  edit,
  hideColors,
}: {
  s: WeeklySchedule
  edit?: Update
  hideColors?: boolean
}) {
  const [draft, setDraft] = useState<typeof s.categories>()
  return (
    <div className={hideColors ? 'no-print' : 'legend flex items-center flex-wrap'}>
      {!hideColors &&
        s.categories.map((c) => (
          <span key={c.id}>
            <i style={{ background: c.border }} />
            {c.name}
          </span>
        ))}
      {edit && (
        <button className="no-print" onClick={() => setDraft(s.categories)}>
          <PencilLine />
          编辑分类
        </button>
      )}
      {draft && edit && (
        <Modal title="编辑分类" close={() => setDraft(undefined)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (draft.every((c) => c.name.trim())) {
                const form = new FormData(e.currentTarget)
                const categories = draft.map((c) => ({ ...c, name: c.name.trim() }))
                edit({
                  events: s.events.map((e) =>
                    categories.some((c) => c.id === e.colorId)
                      ? e
                      : { ...e, colorId: categories[0].id },
                  ),
                  settings: {
                    ...s.settings,
                    cardStyle: form.get('cardStyle') as 'soft' | 'solid' | 'outline',
                    fontSize: Number(form.get('fontSize')),
                    radius: Number(form.get('radius')),
                    showTime: form.has('time'),
                    showLocation: form.has('location'),
                  },
                  categories,
                })
                setDraft(undefined)
              }
            }}
          >
            <div className="category-fields grid grid-cols-2 gap-4">
              {draft.map((c, i) => (
                <div className="check" key={c.id}>
                  <input
                    aria-label={'分类颜色 ' + (i + 1)}
                    type="color"
                    value={c.border}
                    onChange={(e) => {
                      const border = e.target.value
                      setDraft(
                        draft.map((v) =>
                          v === c
                            ? {
                                ...c,
                                border,
                                bg: tint(border, 0.86),
                                text:
                                  '#' +
                                  [1, 3, 5]
                                    .map((i) =>
                                      Math.round(parseInt(border.slice(i, i + 2), 16) * 0.36)
                                        .toString(16)
                                        .padStart(2, '0'),
                                    )
                                    .join(''),
                              }
                            : v,
                        ),
                      )
                    }}
                  />
                  <input
                    aria-label={'分类名称 ' + (i + 1)}
                    value={c.name}
                    onChange={(e) =>
                      setDraft(draft.map((v) => (v === c ? { ...c, name: e.target.value } : v)))
                    }
                  />
                  {draft.length > 1 && (
                    <button
                      type="button"
                      aria-label={'删除分类 ' + c.name}
                      title={'删除分类 ' + c.name}
                      onClick={() => {
                        const next = draft.filter((v) => v.id !== c.id)
                        if (
                          !s.events.some((e) => e.colorId === c.id) ||
                          confirm(
                            '此分类下的日程将在保存时转入首个分类「' +
                              next[0].name +
                              '」，确认移除？',
                          )
                        )
                          setDraft(next)
                      }}
                    >
                      <X />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="link"
              onClick={() =>
                setDraft([
                  ...draft,
                  { id: uid(), name: '新分类', border: '#5267c6', bg: '#e3eeff', text: '#204c9b' },
                ])
              }
            >
              ＋ 添加分类
            </button>
            <label>
              卡片样式
              <select name="cardStyle" defaultValue={s.settings.cardStyle ?? 'soft'}>
                <option value="soft">柔和色条</option>
                <option value="outline">极简描边</option>
                <option value="solid">实色填充</option>
              </select>
            </label>
            {draft.some((c) => !c.name.trim()) && <p role="alert">分类名称不能为空</p>}
            <div className="grid grid-cols-2 gap-4">
              <label>
                卡片字号
                <select name="fontSize" defaultValue={s.settings.fontSize ?? 13}>
                  {[12, 13, 14, 15, 16].map((n) => (
                    <option value={n} key={n}>
                      {n} px
                    </option>
                  ))}
                </select>
              </label>
              <label>
                圆角
                <select name="radius" defaultValue={s.settings.radius ?? 8}>
                  {[0, 4, 8, 12].map((n) => (
                    <option value={n} key={n}>
                      {n} px
                    </option>
                  ))}
                </select>
              </label>
              <label className="check">
                <input name="time" type="checkbox" defaultChecked={s.settings.showTime !== false} />
                显示时间
              </label>
              <label className="check">
                <input
                  name="location"
                  type="checkbox"
                  defaultChecked={s.settings.showLocation !== false}
                />
                显示地点
              </label>
            </div>
            <footer>
              <button className="primary">保存</button>
            </footer>
          </form>
        </Modal>
      )}
    </div>
  )
}
