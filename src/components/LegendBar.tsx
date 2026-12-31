import { useState } from 'react'
import { PencilLine } from 'lucide-react'
import type { WeeklySchedule } from '../types/schedule'
import type { Update } from '../state/useWorkspace'
import { Modal } from './Modal'
export function LegendBar({ s, edit }: { s: WeeklySchedule; edit?: Update }) {
  const [draft, setDraft] = useState<typeof s.categories>()
  return (
    <div className="legend flex items-center flex-wrap">
      {s.categories.map((c) => (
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
                edit({ categories: draft.map((c) => ({ ...c, name: c.name.trim() })) })
                setDraft(undefined)
              }
            }}
          >
            <div className="grid grid-cols-2 gap-4">
              {draft.map((c, i) => (
                <label className="check" key={c.id}>
                  <i style={{ background: c.border }} />
                  <input
                    aria-label={'分类名称 ' + (i + 1)}
                    value={c.name}
                    onChange={(e) =>
                      setDraft(draft.map((v) => (v === c ? { ...c, name: e.target.value } : v)))
                    }
                  />
                </label>
              ))}
            </div>
            {draft.some((c) => !c.name.trim()) && <p role="alert">分类名称不能为空</p>}
            <footer>
              <button className="primary">保存</button>
            </footer>
          </form>
        </Modal>
      )}
    </div>
  )
}
