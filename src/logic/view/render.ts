import { activity, type Levels } from '../capture/indexing'
import { seconds, type Capture, type View } from '../capture/model'
import { hex, type Word } from '../decode/types'
export const pad = 87
// Session and picker colors use #rrggbb. Apply the light-theme brightness
// once per channel, not as a full canvas filter on each tiny segment.
function dim(color: string) {
  return color.replace(/[0-9a-f]{2}/gi, (pair) =>
    Math.round(parseInt(pair, 16) * 0.65)
      .toString(16)
      .padStart(2, '0'),
  )
}
export function draw(
  ctx: CanvasRenderingContext2D,
  w: number,
  r: Capture,
  v: View,
  levels: Levels,
  row: number,
  words: Word[],
  a: number,
  b: number,
  hit: number,
  markers: number[],
  light: boolean,
  mini = false,
) {
  const lines = r.lines.filter((c) => c.enabled),
    n = Math.floor(w)
  const h = mini ? 36 : pad + lines.length * row
  const x = (i: number) => ((i - v.start) * w) / v.span
  ctx.fillStyle = light ? '#fcfdff' : '#0a0f16'
  ctx.fillRect(0, 0, w, h)
  if (!n || !levels.length) return
  const masks = new Uint8Array(n)
  const dense = v.span > n
  if (dense)
    for (let i = 0; i < n; i++) {
      const start = v.start + Math.floor((i * v.span) / n),
        end = v.start + Math.floor(((i + 1) * v.span) / n)
      masks[i] = activity(r.data, levels, start, end)
    }
  const grid = light ? '#e0e6ee' : '#202b36'
  if (!mini) {
    ctx.font = '11px "JetBrains Mono Variable",monospace'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = light ? '#54637b' : '#93a2b6'
    const step = n < 545 ? 5 : n < 1090 ? 2 : 1
    for (let i = 0; i <= 10; i++) {
      ctx.fillStyle = grid
      ctx.fillRect((i * w) / 10, 0, 1, h)
      if (i % step) continue
      ctx.fillStyle = light ? '#54637b' : '#93a2b6'
      ctx.textAlign = i === 0 ? 'left' : i === 10 ? 'right' : 'center'
      ctx.fillText(seconds((v.start + (v.span * i) / 10) / r.rate), (i * w) / 10, 13)
    }
    ctx.textAlign = 'center'
    const duplex =
      words.some((w) => w.direction === 'RX') && words.some((w) => w.direction === 'TX')
    for (const word of words) {
      if (word.end <= v.start) continue
      if (word.at >= v.start + v.span) break
      const l = Math.max(0, x(word.at)),
        right = Math.min(w, x(word.end)),
        width = right - l
      if (width < 3) continue
      const tint = word.error ? '#f07467' : word.direction === 'RX' ? '#bc94ff' : '#26bacf'
      const y = duplex ? (word.direction === 'RX' ? 66 : 47) : 50
      ctx.fillStyle = tint + '35'
      ctx.fillRect(l, y, width - 1, duplex ? 17 : 25)
      ctx.fillStyle = light ? '#133242' : tint
      if (width > 22)
        ctx.fillText(
          word.event ? word.info : (width < 36 ? '' : '0x') + hex(word.value),
          l + width / 2,
          y + (duplex ? 9 : 13),
          width - 4,
        )
    }
  }
  lines.forEach((c, index) => {
    const stripe = mini ? h / lines.length : row
    const top = (mini ? 0 : pad) + index * stripe
    if (!mini) {
      ctx.fillStyle = grid
      ctx.fillRect(0, top, w, 1)
    }
    const y = (sample: number) =>
      top + stripe * (!!(sample & (1 << c.index)) !== c.inverted ? 0.23 : 0.77)
    ctx.strokeStyle = ctx.fillStyle = light ? dim(c.color) : c.color
    ctx.lineWidth = mini ? 1 : 1.7
    if (dense) {
      // Coalesce contiguous active pixels into a single band. In quiet runs
      // the channel stays constant, so only one horizontal segment is needed.
      const bit = 1 << c.index
      let j = 0
      while (j < n) {
        const start = j,
          active = masks[j] & bit
        j++
        while (j < n && (masks[j] & bit) === active) j++
        if (active) ctx.fillRect(start, top + stripe * 0.23, j - start, stripe * 0.54)
        else
          ctx.fillRect(
            start,
            y(r.data[v.start + Math.floor((start * v.span) / n)]) - ctx.lineWidth / 2,
            j - start,
            ctx.lineWidth,
          )
      }
      return
    }
    ctx.beginPath()
    let last = y(r.data[v.start])
    ctx.moveTo(0, last)
    const steps = v.span
    for (let j = 0; j < steps; j++) {
      const sample = v.start + j
      const cur = y(r.data[sample])
      const px = x(sample)
      if (cur !== last) {
        ctx.lineTo(px, last)
        ctx.lineTo(px, cur)
        last = cur
      }
    }
    ctx.lineTo(w, last)
    ctx.stroke()
  })
  if (mini) return
  function flag(i: number, color: string, label: string) {
    const px = x(i)
    if (px < 0 || px > w) return
    ctx.fillStyle = color
    ctx.fillRect(px, 23, 1, h - 23)
    const left = Math.min(w - 18, Math.max(0, px - 9))
    ctx.fillRect(left, 23, 18, 20)
    ctx.fillStyle = '#0b0f16'
    ctx.fillText(label, left + 9, 33)
  }
  markers.forEach((i) => flag(i, '#ad95ff', 'M'))
  if (hit >= 0) flag(hit, '#ffae51', 'T')
  flag(a, '#3bd9f4', 'A')
  flag(b, '#60e3a7', 'B')
}
