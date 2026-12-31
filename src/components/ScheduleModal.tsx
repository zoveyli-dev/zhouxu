import { useState } from 'react'
import { templates } from '../domain/constants'
import { Modal } from './Modal'
export type ScheduleAction = 'new' | 'rename' | 'delete' | 'clear'
const titles = {
  new: '新建周日程',
  rename: '重命名周日程',
  delete: '删除周日程',
  clear: '清空本周内容',
}
type Template = keyof typeof templates
export function ScheduleModal({
  action,
  current,
  close,
  submit,
}: {
  action: ScheduleAction
  current: string
  close: () => void
  submit: (name: string, template: Template) => void
}) {
  const [name, setName] = useState(action === 'new' ? '' : current)
  const [template, setTemplate] = useState<Template>('blank')
  const [invalid, setInvalid] = useState(false)
  const destructive = action === 'delete' || action === 'clear'
  return (
    <Modal title={titles[action]} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return setInvalid(true)
          submit(name.trim(), template)
        }}
      >
        {destructive ? (
          <p>
            {action === 'delete'
              ? '将永久删除「' + current + '」及全部内容。如仅剩这一套，会自动新建空白周日程。'
              : '将清空「' + current + '」的日程、待办和备注，保留显示设置与分类。'}
          </p>
        ) : (
          <>
            <label>
              日程名称
              <input
                data-focus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：春季学期"
              />
            </label>
            {invalid && <p role="alert">请填写日程名称</p>}
            {action === 'new' && (
              <fieldset>
                <legend>选择模板</legend>
                <div className="choices">
                  {(Object.keys(templates) as Template[]).map((k) => (
                    <button
                      type="button"
                      key={k}
                      aria-pressed={template === k}
                      onClick={() => {
                        if (!name.trim() || name === templates[template]) setName(templates[k])
                        setTemplate(k)
                      }}
                    >
                      {templates[k]}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
          </>
        )}
        <footer>
          <button type="button" onClick={close}>
            取消
          </button>
          <button className={destructive ? 'danger' : 'primary'}>
            {destructive
              ? action === 'delete'
                ? '确认删除'
                : '确认清空'
              : action === 'new'
                ? '创建'
                : '保存'}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
