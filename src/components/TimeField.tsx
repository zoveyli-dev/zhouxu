import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { format, normalizeTimeInput, parseTime } from '../domain/time'
import type { TimeFormat } from '../types/schedule'

export interface TimeOption {
  minute: number
  meta?: string
  occupied?: boolean
  highlight?: boolean
}

interface Props {
  label: string
  value: string
  timeFormat: TimeFormat
  options: TimeOption[]
  showingAll: boolean
  canToggleAll: boolean
  onToggleAll: () => void
  onChange: (value: string) => void
  onPick: (minute: number) => void
}

export function TimeField({
  label,
  value,
  timeFormat,
  options,
  showingAll,
  canToggleAll,
  onToggleAll,
  onChange,
  onPick,
}: Props) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const parsed = parseTime(value)

  useEffect(() => {
    if (!open) return
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && e.target instanceof Node && !rootRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [open])

  useLayoutEffect(() => {
    if (!open || !listRef.current || !options.length) return
    const targetIdx = Number.isFinite(parsed)
      ? options.reduce(
          (best, item, i) =>
            Math.abs(item.minute - parsed) < Math.abs(options[best].minute - parsed) ? i : best,
          0,
        )
      : 0
    setActiveIndex(targetIdx)
    const row = listRef.current.children[targetIdx] as HTMLElement | undefined
    if (row) {
      listRef.current.scrollTop = Math.max(
        0,
        row.offsetTop - listRef.current.clientHeight / 2 + row.offsetHeight / 2,
      )
    }
  }, [open, options.length, parsed, options])

  function selectOption(minute: number) {
    onPick(minute)
    setOpen(false)
  }

  return (
    <div className="time-field" ref={rootRef}>
      <label>
        {label}
        <div className="time-input-wrap">
          <input
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            inputMode="numeric"
            value={value}
            onClick={() => setOpen(true)}
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => {
              setOpen(false)
              const normalized = normalizeTimeInput(value)
              if (normalized !== value) onChange(normalized)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && open) {
                e.preventDefault()
                e.stopPropagation()
                setOpen(false)
                return
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                if (!open) setOpen(true)
                else setActiveIndex((i) => Math.min(options.length - 1, i + 1))
              } else if (e.key === 'ArrowUp' && open) {
                e.preventDefault()
                setActiveIndex((i) => Math.max(0, i - 1))
              } else if (e.key === 'Enter' && open && activeIndex >= 0 && options[activeIndex]) {
                e.preventDefault()
                selectOption(options[activeIndex].minute)
              }
            }}
          />
          <button
            type="button"
            className="time-toggle"
            tabIndex={-1}
            aria-label={'选择' + label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpen((v) => !v)}
          >
            <ChevronDown />
          </button>
        </div>
      </label>
      {open && (
        <div className="time-popover" onMouseDown={(e) => e.preventDefault()}>
          <div className="time-menu" id={listId} role="listbox" aria-label={label + '列表'} ref={listRef}>
            {options.map((opt, idx) => {
              const text = format(opt.minute)
              const selected = Number.isFinite(parsed) && opt.minute === parsed
              return (
                <button
                  key={opt.minute}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={
                    'time-option' +
                    (selected ? ' is-selected' : '') +
                    (idx === activeIndex ? ' is-active' : '') +
                    (opt.highlight ? ' is-highlight' : '')
                  }
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => selectOption(opt.minute)}
                >
                  <span className="time-main">
                    {opt.occupied && <i className="time-dot" title="该时段已有安排" />}
                    <strong>{text}</strong>
                    {timeFormat === '12h' && <em className="time-12h">{format(opt.minute, '12h')}</em>}
                  </span>
                  {opt.meta && <small className="time-meta">{opt.meta}</small>}
                </button>
              )
            })}
          </div>
          {canToggleAll && (
            <button
              type="button"
              className="time-more"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onToggleAll}
            >
              {showingAll ? '仅看当前显示时段' : '展开全天 00:00–24:00'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
