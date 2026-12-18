import { useEffect, useState, type CSSProperties } from 'react'
import { Expand, Shrink, PanelsTopLeft, RotateCcw } from 'lucide-react'
import { Modal } from './ui'
type Layout = { width: number; row: number; hidden: boolean }
const defaults: Layout = { width: 0, row: 42, hidden: false }
function read(key: string) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null')
    if (
      v &&
      Number.isInteger(v.width) &&
      (v.width === 0 || (v.width >= 274 && v.width <= 430)) &&
      Number.isInteger(v.row) &&
      v.row >= 32 &&
      v.row <= 90 &&
      typeof v.hidden === 'boolean'
    )
      return v as Layout
  } catch {
    /* Private mode may disable storage. */
  }
  return defaults
}
export function useWorkspace(tool: 'logic' | 'scope') {
  const key = 'xax.layout.' + tool
  const [layout, change] = useState(() => read(key))
  const [open, show] = useState(false),
    [full, expand] = useState(false)
  const [stored, report] = useState(true)
  const set = (patch: Partial<Layout>) => {
    const next = { ...layout, ...patch }
    change(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      report(true)
    } catch {
      report(false)
    }
  }
  useEffect(() => {
    if (!full) return
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open],.expanded')) expand(false)
    }
    document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [full])
  const logic = tool === 'logic'
  const style = layout.width ? ({ '--ins-width': layout.width + 'px' } as CSSProperties) : undefined
  const actions = (
    <div className={'layout-actions' + (full ? ' workspace-active' : '')}>
      <button title="Bố cục làm việc" aria-expanded={open} onClick={() => show(true)}>
        <PanelsTopLeft />
      </button>
      <button
        aria-pressed={full}
        title={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
        onClick={() => expand(!full)}
      >
        {full ? <Shrink /> : <Expand />}
      </button>
      {open && (
        <Modal title="Bố cục làm việc" close={() => show(false)}>
          <label className={logic ? 'logic-width' : 'scope-width'}>
            Chiều rộng bảng điều khiển · {layout.width ? layout.width + ' px' : 'Tự động'}
            <input
              aria-label="Chiều rộng bảng điều khiển"
              type="range"
              min={274}
              max={430}
              value={layout.width || (logic ? 292 : 340)}
              onChange={(e) => set({ width: +e.target.value, hidden: false })}
            />
          </label>
          {logic && (
            <label>
              Chiều cao kênh · {layout.row} px
              <input
                type="range"
                min={32}
                max={90}
                value={layout.row}
                onChange={(e) => set({ row: +e.target.value })}
              />
            </label>
          )}
          <button onClick={() => set(defaults)}>
            <RotateCcw />
            Khôi phục bố cục
          </button>
          <p role="status">
            {stored ? 'Bố cục được lưu trên thiết bị này.' : 'Trình duyệt đang chặn lưu bố cục.'}
          </p>
          <button className="primary" onClick={() => show(false)}>
            Xong
          </button>
        </Modal>
      )}
    </div>
  )
  return { layout, set, actions, style }
}

export function visibleChannels(tool: string, count: number) {
  try {
    const flags = JSON.parse(localStorage.getItem('xax.channels.' + tool) || 'null')
    if (Array.isArray(flags) && flags.length === count && flags.every((v) => typeof v === 'boolean'))
      return flags as boolean[]
  } catch {
    /* Ignore unavailable storage. */
  }
  return Array<boolean>(count).fill(true)
}
export function rememberChannels(tool: string, flags: boolean[]) {
  try {
    localStorage.setItem('xax.channels.' + tool, JSON.stringify(flags))
  } catch {
    /* UI stays usable. */
  }
}
