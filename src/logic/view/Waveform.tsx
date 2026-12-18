import { useEffect, useRef, useState, type RefObject } from 'react'
import { ZoomIn, ZoomOut, Scan, Magnet, Flag, Camera, ChevronRight } from 'lucide-react'
import { viewport, seconds, type Capture } from '../capture/model'
import { type Settings } from '../capture/session'
import { type Levels, nearest } from '../capture/indexing'
import { type Word } from '../decode/types'
import { draw, pad } from './render'
import { download } from '../../ui'
import { format } from '../../calculator/math'
type Props = {
  r: Capture
  s: Settings
  patch: (q: Partial<Settings>) => void
  channel: number
  edit: (i: number) => void
  levels: Levels
  words: Word[]
  hit: number
  row: number
}
const emptyWords: Word[] = []
const overview = { view: { start: 0, span: 1 }, a: 0, b: 0, markers: [] }
function useDraw(
  ref: RefObject<HTMLCanvasElement | null>,
  r: Capture,
  s: Pick<Settings, 'view' | 'a' | 'b' | 'markers'>,
  levels: Levels,
  row: number,
  words: Word[],
  hit: number,
  mini = false,
) {
  const { view, a, b, markers } = s
  useEffect(() => {
    const canvas = ref.current!
    let frame = 0
    function schedule() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const w = canvas.clientWidth,
          h = canvas.clientHeight,
          dpr = devicePixelRatio
        if (!w || !h) return
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr)
          canvas.height = Math.round(h * dpr)
        }
        const ctx = canvas.getContext('2d')!
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        draw(
          ctx,
          w,
          r,
          mini ? { start: 0, span: r.data.length } : view,
          levels,
          row,
          words,
          a,
          b,
          hit,
          markers,
          document.documentElement.dataset.theme === 'light',
          mini,
        )
      })
    }
    const size = new ResizeObserver(schedule),
      theme = new MutationObserver(schedule)
    size.observe(canvas)
    theme.observe(document.documentElement, { attributes: true })
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      theme.disconnect()
    }
  }, [ref, r, levels, row, words, view, a, b, hit, markers, mini])
}
export function Waveform({ r, s, patch, channel, edit, levels, words, hit, row }: Props) {
  const ref = useRef<HTMLCanvasElement>(null),
    mini = useRef<HTMLCanvasElement>(null)
  const [snap, toggle] = useState(false)
  const points = useRef(new Map<number, number>())
  const press = useRef<number | undefined>(undefined)
  function cancelPress() {
    window.clearTimeout(press.current)
  }
  useEffect(() => cancelPress, [])
  const gesture = useRef<'a' | 'b' | 'pan'>('pan')
  const { view: v, a, b } = s,
    n = r.data.length
  const delta = Math.abs(b - a)
  const lines = r.lines.filter((c) => c.enabled)
  const h = pad + row * lines.length
  useDraw(ref, r, s, levels, row, words, hit)
  useDraw(mini, r, overview, levels, row, emptyWords, -1, true)
  function move(start: number, span = v.span) {
    patch({ view: viewport(n, start, span) })
  }
  function zoom(factor: number, x = 0.5) {
    const span = Math.min(n, Math.max(1, v.span * factor))
    move(v.start + x * (v.span - span), span)
  }
  useEffect(() => {
    const el = ref.current!
    function wheel(e: WheelEvent) {
      e.preventDefault()
      const x = (e.clientX - el.getBoundingClientRect().left) / el.clientWidth
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientHeight : 1)
      const step = Math.max(-0.35, Math.min(0.35, delta * (e.ctrlKey ? 0.014 : 0.005)))
      const span = Math.max(1, Math.min(n, Math.round(v.span * Math.exp(step))))
      patch({
        view: viewport(n, v.start + (v.span - span) * x + (e.deltaX * v.span) / el.clientWidth, span),
      })
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [v, n, patch])
  const sample = (x: number) => Math.max(0, Math.min(n - 1, Math.round(v.start + v.span * x)))
  function cursor(key: 'a' | 'b', i: number) {
    patch({ [key]: snap ? nearest(r.data, levels, i, channel) : i })
  }
  const xy = (e: React.PointerEvent<HTMLCanvasElement>) =>
    (e.clientX - e.currentTarget.getBoundingClientRect().left) / e.currentTarget.clientWidth
  const go = (e: React.PointerEvent<HTMLCanvasElement>) => move(xy(e) * n - v.span / 2)
  return (
    <section className="panel digital">
      <div className="wavebar">
        <div className="record-name">
          <strong>{r.name}</strong>
          <span className="mobile-origin">
            {r.replay
              ? 'Phát lại'
              : r.source === 'SIMULATION'
                ? 'Mô phỏng'
                : r.source === 'WEB_SERIAL'
                  ? 'Serial'
                  : 'Tệp'}
          </span>
          <small>
            {format(r.rate, 'Hz')} · {seconds(n / r.rate)} {r.incomplete ? '· Chưa đủ mẫu' : ''}
          </small>
        </div>
        <div className="flex items-center gap-2">
          <button title="Thu nhỏ" disabled={v.span === n} onClick={() => zoom(2)}>
            <ZoomOut />
          </button>
          <code>{Number((n / v.span).toPrecision(3))}×</code>
          <button title="Phóng to" disabled={v.span === 1} onClick={() => zoom(0.5)}>
            <ZoomIn />
          </button>
          <button title="Vừa bản ghi" onClick={() => move(0, n)}>
            <Scan />
          </button>
          <button
            title="Lưu dạng sóng PNG"
            onClick={() => ref.current?.toBlob((blob) => blob && download('waveform.png', blob))}
          >
            <Camera />
          </button>
        </div>
      </div>
      <div className="wavegrid">
        <div className="tracks">
          <div style={{ height: pad }}>Kênh</div>
          {lines.map((c) => (
            <button
              key={c.index}
              title={'Cấu hình CH' + c.index}
              style={{ height: row }}
              onClick={() => edit(c.index)}
            >
              <i style={{ background: c.color }} />
              <span>
                {c.inverted ? '!' : ''}
                {c.name}
              </span>
              <ChevronRight size={13} />
            </button>
          ))}
        </div>
        <canvas
          tabIndex={0}
          aria-label="Dạng sóng số"
          aria-keyshortcuts="ArrowLeft ArrowRight + - Home"
          onKeyDown={(e) => {
            if (e.key === 'Home') move(0, n)
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
              move(v.start + (e.key === 'ArrowLeft' ? -1 : 1) * Math.max(1, v.span / 10))
            else if (e.key === '+' || e.key === '=') zoom(0.5)
            else if (e.key === '-') zoom(2)
            else return
            e.preventDefault()
          }}
          data-start={v.start}
          data-span={v.span}
          style={{ height: h }}
          ref={ref}
          onContextMenu={(e) => {
            e.preventDefault()
            cancelPress()
            const i = Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top - pad) / row)
            if (lines[i]) edit(lines[i].index)
          }}
          onPointerDown={(e) => {
            if (e.button !== 0) return
            const x = xy(e)
            cancelPress()
            if (e.pointerType === 'touch' && !points.current.size) {
              const i = Math.floor((e.clientY - e.currentTarget.getBoundingClientRect().top - pad) / row)
              if (lines[i]) press.current = window.setTimeout(() => edit(lines[i].index), 520)
            }
            points.current.set(e.pointerId, x)
            e.currentTarget.setPointerCapture(e.pointerId)
            const da = Math.abs(x - (a - v.start) / v.span),
              db = Math.abs(x - (b - v.start) / v.span)
            gesture.current = e.shiftKey
              ? 'a'
              : e.altKey
                ? 'b'
                : Math.min(da, db) * e.currentTarget.clientWidth < 15
                  ? da <= db
                    ? 'a'
                    : 'b'
                  : 'pan'
            if (gesture.current !== 'pan') cursor(gesture.current, sample(x))
          }}
          onPointerMove={(e) => {
            cancelPress()
            const old = points.current.get(e.pointerId)
            if (old === undefined) return
            const x = xy(e)
            points.current.set(e.pointerId, x)
            if (points.current.size >= 2) {
              const other = [...points.current].find(([id]) => id !== e.pointerId)![1]
              zoom(Math.max(0.001, Math.abs(old - other)) / Math.max(0.001, Math.abs(x - other)), other)
            } else if (gesture.current === 'pan') move(v.start + (old - x) * v.span)
            else cursor(gesture.current, sample(x))
          }}
          onLostPointerCapture={(e) => {
            cancelPress()
            points.current.delete(e.pointerId)
            gesture.current = 'pan'
          }}
        />
      </div>
      <div className="overview">
        <canvas
          ref={mini}
          aria-label="Toàn bộ bản ghi"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            go(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) go(e)
          }}
        />
        <i style={{ left: (100 * v.start) / n + '%', width: (100 * v.span) / n + '%' }} />
      </div>
      <div className="readout">
        {(['a', 'b'] as const).map((k) => (
          <label key={k} className={k === 'a' ? 'cyan' : 'green'}>
            {k.toUpperCase()}
            <input
              aria-label={'Mẫu ' + k.toUpperCase()}
              type="number"
              min={0}
              max={n - 1}
              value={s[k]}
              onChange={(e) => cursor(k, Math.min(n - 1, Math.max(0, Math.round(+e.target.value))))}
            />
            {seconds(s[k] / r.rate)}
          </label>
        ))}
        <button
          className={snap ? 'selected' : ''}
          title={'Bám cạnh CH' + channel}
          aria-pressed={snap}
          onClick={() => toggle(!snap)}
        >
          <Magnet />
        </button>
        <button title="Phóng to khoảng A–B" onClick={() => move(Math.min(a, b), delta + 1)}>
          A–B
        </button>
        <button
          title="Đánh dấu mẫu A"
          disabled={s.markers.includes(a) || s.markers.length >= 128}
          onClick={() => patch({ markers: [...s.markers, a] })}
        >
          <Flag />
        </button>
        <span>
          Δ {delta} mẫu · {seconds(delta / r.rate)} · {delta ? format(r.rate / delta, 'Hz') : '—'}
        </span>
      </div>
    </section>
  )
}
