import { useState, useEffect } from 'react'
import {
  CalendarRange,
  Clock3,
  SlidersHorizontal,
  ChevronDown,
  PanelRight,
  Maximize,
  Shrink,
  Palette,
  Check,
} from 'lucide-react'
import { days, themes, weekdays } from '../domain/constants'
import { format, validHours } from '../domain/time'
import type { ScheduleSettings, ThemeId } from '../types/schedule'

type Props = {
  settings: ScheduleSettings
  change: (v: Partial<ScheduleSettings>) => void
  side: boolean
  toggle: () => void
  focus?: () => void
  keepDraft?: boolean
  onKeepDraftChange?: (enabled: boolean) => void
}
export function Toolbar({
  settings: s,
  change,
  side,
  toggle,
  focus,
  keepDraft,
  onKeepDraftChange,
}: Props) {
  const [error, setError] = useState('')
  useEffect(() => setError(''), [s.startHour, s.endHour])
  function range(startHour: number, endHour: number) {
    if (!validHours(startHour, endHour)) return setError('开始时间必须早于结束时间')
    setError('')
    change({ startHour, endHour })
  }
  const hours = (offset: number) =>
    Array.from({ length: 24 }, (_, i) => (
      <option key={i} value={i + offset}>
        {format((i + offset) * 60)}
      </option>
    ))
  return (
    <div className="toolbar no-print flex items-center flex-wrap">
      <div className="range flex items-center">
        <Clock3 />
        <select
          aria-label="起始小时"
          value={s.startHour}
          onChange={(e) => range(+e.target.value, s.endHour)}
        >
          {hours(0)}
        </select>
        <span>至</span>
        <select
          aria-label="结束小时"
          value={s.endHour}
          onChange={(e) => range(s.startHour, +e.target.value)}
        >
          {hours(1)}
        </select>
      </div>
      <div className="presets flex">
        {(
          [
            ['全天', 0, 24],
            ['白天', 8, 18],
            ['常用', 8, 22],
          ] as const
        ).map(([label, a, b]) => (
          <button
            key={label}
            title={format(a * 60) + ' 至 ' + format(b * 60)}
            aria-pressed={s.startHour === a && s.endHour === b}
            onClick={() => range(a, b)}
          >
            {label}
          </button>
        ))}
      </div>
      <span className="grow" />
      <details className="menu">
        <summary>
          <CalendarRange />
          显示星期
          <ChevronDown />
        </summary>
        <div className="popover">
          <div className="flex items-center justify-between">
            显示星期
            <button className="link" onClick={() => change({ visibleDays: days })}>
              全选
            </button>
          </div>
          {days.map((d) => (
            <label className="check" key={d}>
              <input
                type="checkbox"
                checked={s.visibleDays.includes(d)}
                disabled={s.visibleDays.length === 1 && s.visibleDays.includes(d)}
                onChange={(e) =>
                  change({
                    visibleDays: e.target.checked
                      ? [...s.visibleDays, d]
                      : s.visibleDays.filter((v) => v !== d),
                  })
                }
              />
              {weekdays[d]}
            </label>
          ))}
          <label>
            周首日
            <select
              value={s.weekStartsOn}
              onChange={(e) => change({ weekStartsOn: +e.target.value as 0 | 1 })}
            >
              <option value={1}>周一</option>
              <option value={0}>周日</option>
            </select>
          </label>
        </div>
      </details>
      <details className="menu">
        <summary>
          <SlidersHorizontal />
          视图设置
          <ChevronDown />
        </summary>
        <div className="popover">
          <label>
            时间制式
            <select
              value={s.timeFormat}
              onChange={(e) =>
                change({ timeFormat: e.target.value as ScheduleSettings['timeFormat'] })
              }
            >
              <option value="24h">24 小时制</option>
              <option value="12h">12 小时制</option>
            </select>
          </label>
          <label>
            吸附间隔
            <select
              value={s.snapMinutes}
              onChange={(e) => change({ snapMinutes: +e.target.value as 15 | 30 })}
            >
              <option value={15}>15 分钟</option>
              <option value={30}>30 分钟</option>
            </select>
          </label>
          <label>
            网格密度
            <select
              value={s.density}
              onChange={(e) => change({ density: e.target.value as ScheduleSettings['density'] })}
            >
              <option value="compact">紧凑</option>
              <option value="comfortable">适中</option>
              <option value="spacious">舒展</option>
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={s.showLegend}
              onChange={() => change({ showLegend: !s.showLegend })}
            />
            显示图例
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={s.showNow !== false}
              onChange={(e) => change({ showNow: e.target.checked })}
            />
            今天与当前时间线
          </label>
          {onKeepDraftChange && (
            <label className="check">
              <input
                type="checkbox"
                checked={keepDraft !== false}
                onChange={(e) => onKeepDraftChange(e.target.checked)}
              />
              取消新建时保留草稿
            </label>
          )}
        </div>
      </details>
      <details className="menu">
        <summary aria-label="切换主题">
          <Palette />
          {themes[s.theme]}
          <ChevronDown />
        </summary>
        <div className="popover">
          {(Object.keys(themes) as ThemeId[]).map((t) => (
            <button
              key={t}
              onClick={(e) => {
                change({ theme: t })
                e.currentTarget.closest('details')!.open = false
              }}
            >
              <i className="swatch" data-theme={t} />
              {themes[t]}
              {s.theme === t && <Check />}
            </button>
          ))}
        </div>
      </details>
      <button
        title="自适应全周"
        aria-label="自适应全周"
        aria-pressed={!!s.fit}
        onClick={() => change({ fit: !s.fit })}
      >
        <Shrink />
      </button>
      <button title="专注全屏" aria-label="专注全屏" onClick={focus}>
        <Maximize />
      </button>
      <i className="divider" />
      <button
        title={side ? '收起侧栏' : '展开侧栏'}
        aria-label={side ? '收起侧栏' : '展开侧栏'}
        onClick={toggle}
        aria-pressed={side}
      >
        <PanelRight />
      </button>
      {error && (
        <p className="w-full" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
