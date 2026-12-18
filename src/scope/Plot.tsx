import { useEffect, useRef, type RefObject } from 'react'
import { sample, type Channel } from './signal'
import { format } from '../calculator/math'

type Point = { x: number; y: number }
type Props = {
  channels: Channel[]
  running: boolean
  time: number
  cursors: boolean
  points: Point[]
  move: (p: Point[]) => void
  active: number
  canvas: RefObject<HTMLCanvasElement | null>
  reset: number
}
const cols = 10,
  rows = 8
function area(w: number, h: number) {
  const left = w < 500 ? 41 : 48,
    top = 18
  return { left, top, width: w - left - (w < 670 ? 15 : 27), height: h - top - 32 }
}
export function Plot({ channels, running, time, cursors, points, move, active, canvas, reset }: Props) {
  const elapsed = useRef(0)
  const drag = useRef(-1)
  useEffect(() => {
    elapsed.current = 0
  }, [reset])
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!
    let frame = 0,
      last = performance.now()
    function draw(now: number) {
      const w = el.clientWidth,
        h = el.clientHeight,
        dpr = window.devicePixelRatio
      if (w < 100 || h < 80) return
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr)
        el.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const { left, top, width, height } = area(w, h)
      const dx = width / cols,
        dy = height / rows
      const style = getComputedStyle(el)
      const color = (key: string) => style.getPropertyValue('--' + key).trim()
      ctx.fillStyle = color('screen')
      ctx.fillRect(0, 0, w, h)
      function line(x: number, y: number, x2: number, y2: number, stroke: string) {
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x2, y2)
        ctx.strokeStyle = stroke
        ctx.stroke()
      }
      ctx.font = (w < 500 ? 10 : 11) + 'px "JetBrains Mono Variable",monospace'
      ctx.textBaseline = 'middle'
      for (let i = 0; i <= cols * 5; i++) {
        const x = left + (dx * i) / 5
        line(x, top, x, top + height, color(i === cols * 2.5 ? 'axis' : i % 5 ? 'minor' : 'major'))
        line(x, top + height / 2 - 3, x, top + height / 2 + 3, color('ticks'))
        if ((i - cols * 2.5) % (dx < 28 ? 15 : dx < 60 ? 10 : 5) === 0) {
          ctx.fillStyle = color('muted')
          ctx.textAlign = 'center'
          const relative = (i / 5 - cols / 2) * time
          const unit = time >= 0.001 ? 'ms' : 'µs'
          ctx.fillText(
            relative === 0
              ? '0'
              : Number((relative * (unit === 'ms' ? 1000 : 1e6)).toFixed(3)) + ' ' + unit,
            x,
            h - 14,
          )
        }
      }
      for (let i = 0; i <= rows * 5; i++) {
        const y = top + (dy * i) / 5
        line(left, y, left + width, y, color(i === rows * 2.5 ? 'axis' : i % 5 ? 'minor' : 'major'))
        line(left + width / 2 - 3, y, left + width / 2 + 3, y, color('ticks'))
        if (i % 5 === 0) {
          ctx.fillStyle = color('muted')
          ctx.textAlign = 'right'
          const val = Number(((rows / 2 - i / 5) * channels[active].scale).toFixed(3))
          ctx.fillText(val + ' V', left - 7, y, left - 8)
        }
      }
      if (running) elapsed.current += (Math.min(60, now - last) / 1000) * time * 0.45
      last = now
      ctx.save()
      ctx.beginPath()
      ctx.rect(left, top, width, height)
      ctx.clip()
      channels.forEach((c, i) => {
        if (!c.on) return
        const stroke = color(i ? 'green' : 'cyan')
        ctx.beginPath()
        const cycles = c.frequency * time * cols
        // More than one cycle per two CSS pixels cannot be resolved. Draw the envelope instead of aliased waves.
        if (cycles > width / 2 && c.amplitude > 0) {
          ctx.fillStyle = stroke
          ctx.globalAlpha = 0.55
          ctx.fillRect(
            left,
            top + height / 2 - ((c.offset + c.amplitude) * dy) / c.scale,
            width,
            (c.amplitude * 2 * dy) / c.scale,
          )
          ctx.globalAlpha = 1
          return
        }
        const n =
          c.amplitude === 0 ? 1 : Math.ceil(Math.max(width * 2, cycles * (c.shape === 'PWM' ? 110 : 16)))
        for (let j = 0; j <= n; j++) {
          const t = (j / n - 0.5) * cols * time + elapsed.current
          const y = top + height / 2 - (sample(c, t) * dy) / c.scale
          ctx.lineTo(left + (j / n) * width, y)
        }
        ctx.strokeStyle = stroke
        ctx.lineWidth = 2.1
        ctx.lineJoin = 'round'
        ctx.shadowColor = stroke
        ctx.shadowBlur = cycles < 50 ? 7 : 0
        ctx.stroke()
        ctx.shadowBlur = 0
        ctx.lineWidth = 1.45
        ctx.stroke()
      })
      ctx.restore()
      channels.forEach((c, i) => {
        if (!c.on) return
        const y = top + height / 2 - (c.offset * dy) / c.scale
        if (y < top || y > top + height) return
        ctx.fillStyle = color(i ? 'green' : 'cyan')
        ctx.beginPath()
        ctx.moveTo(left, y - 9)
        ctx.lineTo(left + 16, y - 9)
        ctx.lineTo(left + 22, y)
        ctx.lineTo(left + 16, y + 9)
        ctx.lineTo(left, y + 9)
        ctx.fill()
        ctx.fillStyle = color('screen')
        ctx.textAlign = 'center'
        ctx.font = 'bold 11px monospace'
        ctx.fillText(String(i + 1), left + 9, y + 1)
      })
      const mid = left + width / 2
      ctx.fillStyle = '#ffa846'
      ctx.beginPath()
      ctx.moveTo(mid - 6, top - 6)
      ctx.lineTo(mid + 6, top - 6)
      ctx.lineTo(mid, top + 4)
      ctx.fill()
      if (cursors)
        points.forEach(({ x, y }, i) => {
          const px = left + x * width,
            py = top + y * height
          ctx.setLineDash([5, 4])
          line(px, top, px, top + height, '#e79830')
          line(left, py, left + width, py, '#e79830')
          ctx.setLineDash([])
          ctx.beginPath()
          ctx.arc(px, py, 10, 0, Math.PI * 2)
          ctx.fillStyle = '#ffb74d'
          ctx.fill()
          ctx.fillStyle = '#14181c'
          ctx.fillText(i ? 'B' : 'A', px, py)
        })
    }
    function tick(t: number) {
      draw(t)
      if (running) frame = requestAnimationFrame(tick)
    }
    tick(last)
    const observer = new ResizeObserver(() => draw(performance.now()))
    observer.observe(el)
    const theme = new MutationObserver(() => draw(performance.now()))
    theme.observe(document.documentElement, { attributes: true })
    let disposed = false
    document.fonts.ready.then(() => {
      if (!disposed && !running) draw(performance.now())
    })
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      theme.disconnect()
    }
  }, [active, channels, time, cursors, running, points, canvas, reset])
  function handle(e: React.PointerEvent<HTMLCanvasElement>, start = false) {
    if (!cursors || (!start && drag.current < 0)) return
    const r = e.currentTarget.getBoundingClientRect(),
      a = area(r.width, r.height)
    const clamp = (n: number) => Math.min(1, Math.max(0, n))
    const x = clamp((e.clientX - r.left - a.left) / a.width),
      y = clamp((e.clientY - r.top - a.top) / a.height)
    if (start) {
      e.currentTarget.setPointerCapture(e.pointerId)
      const dist = (p: Point) => Math.hypot((x - p.x) * a.width, (y - p.y) * a.height)
      drag.current = dist(points[0]) < dist(points[1]) ? 0 : 1
    }
    move(points.with(drag.current, { x, y }))
  }
  return (
    <div className="plot">
      <canvas
        aria-label="Đồ thị tín hiệu mô phỏng"
        ref={canvas}
        style={cursors ? { touchAction: 'none', cursor: 'crosshair' } : {}}
        onPointerDown={(e) => handle(e, true)}
        onPointerMove={(e) => handle(e)}
        onLostPointerCapture={() => (drag.current = -1)}
      />
      {cursors && (
        <div className="cursor-read">
          Δt {format(Math.abs(points[0].x - points[1].x) * cols * time, 's')} · ΔV CH{active + 1}{' '}
          {format(Math.abs(points[0].y - points[1].y) * rows * channels[active].scale, 'V')}
        </div>
      )}
    </div>
  )
}
