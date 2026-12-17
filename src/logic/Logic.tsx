import { useMemo, useState, useRef } from 'react'
import { Download, ZoomIn, ZoomOut, Crosshair } from 'lucide-react'
import { Title, download, type Favorite } from '../ui'
import type { Frame } from '../sources'
import { hex, generate, decode, edge, pins, rates, protocols, type Protocol } from './protocol'

const lines = Array.from({ length: 8 }, (_, i) => i)
const samples = { UART: '58 41 58 20 4C 41 42', SPI: '9F 00 1A B2 C3', I2C: 'A0 01 58 41 58' }
export default function Logic({ fav }: { fav: Favorite }) {
  const [proto, choose] = useState<Protocol>('UART')
  const [bytes, apply] = useState(samples.UART)
  const [draft, type] = useState(bytes)
  const [zoom, scale] = useState(1)
  const [start, pan] = useState(0)
  const [channel, select] = useState(0)
  const [rise, direction] = useState(true)
  const capture = useMemo(
    () =>
      ({
        kind: 'digital',
        startSeconds: 0,
        sampleRateHz: rates[proto],
        masks: generate(
          proto,
          bytes
            .trim()
            .split(/\s+/)
            .map((x) => parseInt(x, 16)),
        ),
      }) satisfies Frame,
    [proto, bytes],
  )
  const data = capture.masks
  const decoded = decode(proto, data)
  const range = data.length / zoom
  const at = edge(data, channel, rise)
  const drag = useRef<{ x: number; from: number } | null>(null)
  const time = (i: number) => ((i * 1e6) / capture.sampleRateHz).toFixed(2)
  const limit = (n: number, w = range) => Math.max(0, Math.min(data.length - w, n))
  const label = (i: number) => 'D' + i + ' ' + (pins[proto][i] ?? '')
  const valid = /^([a-fA-F0-9]{2}\s+){0,31}[a-fA-F0-9]{2}$/.test(draft.trim())
  function resize(z: number) {
    scale(z)
    pan(limit(start + range / 2 - data.length / z / 2, data.length / z))
  }
  function exportData() {
    const rows = Array.from(data, (mask, i) =>
      [i, i / capture.sampleRateHz, ...lines.map((ch) => (mask >> ch) & 1)].join(','),
    )
    download(
      proto + '.csv',
      new Blob([['sample,time_s,' + lines.map(label).join(','), ...rows].join('\r\n')], {
        type: 'text/csv',
      }),
    )
  }
  return (
    <>
      <Title tool="logic" fav={fav} simulation>
        <button onClick={exportData}>
          <Download />
          Xuất CSV
        </button>
      </Title>
      <div className="grid gap-5">
        <section className="panel pad grid gap-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="segments">
              {protocols.map((p) => (
                <button
                  className={proto === p ? 'selected' : ''}
                  key={p}
                  onClick={() => {
                    choose(p)
                    type(samples[p])
                    apply(samples[p])
                    scale(1)
                    pan(0)
                  }}
                >
                  {p}
                </button>
              ))}
            </div>
            <span className="text-sm">
              {
                {
                  UART: '115200 baud · 8N1',
                  SPI: '1 MHz · Mode 0 · MSB',
                  I2C: '100 kHz · Byte đầu chứa địa chỉ và R/W',
                }[proto]
              }
            </span>
          </div>
          <form
            className="flex gap-3 items-end flex-wrap"
            onSubmit={(e) => {
              e.preventDefault()
              if (valid) {
                apply(draft)
                pan(0)
                scale(1)
              }
            }}
          >
            <label className="flex-1 min-w-44">
              Dữ liệu HEX (1–32 byte)
              <input value={draft} onChange={(e) => type(e.target.value)} />
            </label>
            <button disabled={!valid} className="primary">
              Tạo tín hiệu
            </button>
          </form>
          {!valid && (
            <p className="danger">Nhập từng cặp ký tự 0–9, A–F, cách nhau bằng khoảng trắng.</p>
          )}
          <div className="flex gap-2 flex-wrap items-center">
            <Crosshair size={17} className="gold" />
            <span>Trigger</span>
            <div>
              <select
                aria-label="Kênh trigger"
                value={channel}
                onChange={(e) => select(+e.target.value)}
              >
                {lines.map((i) => (
                  <option key={i} value={i}>
                    {label(i)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <select aria-label="Cạnh" value={+rise} onChange={(e) => direction(!!+e.target.value)}>
                <option value={1}>Cạnh lên</option>
                <option value={0}>Cạnh xuống</option>
              </select>
            </div>
            {at === -1 ? (
              <span className="gold">Không tìm thấy cạnh</span>
            ) : (
              <button
                onClick={() => {
                  scale(Math.max(2, zoom))
                  pan(limit(at - data.length / Math.max(2, zoom) / 2, data.length / Math.max(2, zoom)))
                }}
              >
                Tới {time(at)} µs
              </button>
            )}
            <div className="flex items-center gap-3 ml-auto">
              <button
                className="icon-btn"
                title="Thu nhỏ"
                disabled={zoom === 1}
                onClick={() => resize(zoom / 2)}
              >
                <ZoomOut />
              </button>
              {zoom}×
              <button
                className="icon-btn"
                title="Phóng to"
                disabled={zoom >= 16}
                onClick={() => resize(zoom * 2)}
              >
                <ZoomIn />
              </button>
            </div>
          </div>
          <div className="logic-display">
            <div>
              {lines.map((i) => (
                <div className="pin" key={i}>
                  {label(i)}
                </div>
              ))}
            </div>
            <div className="min-w-0">
              <svg
                viewBox="0 0 1000 320"
                preserveAspectRatio="none"
                style={{ width: '100%', height: 320, touchAction: 'pan-y', cursor: 'grab' }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  drag.current = { x: e.clientX, from: start }
                }}
                onPointerMove={(e) => {
                  if (drag.current)
                    pan(
                      limit(
                        drag.current.from +
                          ((drag.current.x - e.clientX) * range) / e.currentTarget.clientWidth,
                      ),
                    )
                }}
                onLostPointerCapture={() => (drag.current = null)}
              >
                {lines.map((i) => {
                  const y = (j: number) => i * 40 + 31 - 22 * ((data[j] >> i) & 1)
                  let d = 'M0 ' + y(Math.floor(start))
                  for (let j = Math.floor(start) + 1; j < Math.min(data.length, start + range); j++)
                    if (y(j) !== y(j - 1)) d += 'H' + ((j - start) * 1000) / range + 'V' + y(j)
                  return (
                    <g key={i}>
                      <path d={'M0 ' + 40 * i + 'h1000'} stroke="var(--major)" />
                      <path
                        d={d + 'H1000'}
                        stroke={['var(--cyan)', 'var(--green)', '#ae88ff', '#feaa53'][i % 4]}
                        strokeWidth="1.7"
                        vectorEffect="non-scaling-stroke"
                        fill="none"
                      />
                    </g>
                  )
                })}
                {at >= 0 && (
                  <path
                    d={'M' + ((at - start) * 1000) / range + ' 0v320'}
                    stroke="var(--gold)"
                    strokeDasharray="5 4"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
              </svg>
              <div className="flex justify-between">
                <span>{time(start)} µs</span>
                <span>{time(start + range)} µs</span>
              </div>
            </div>
          </div>
          {zoom > 1 && (
            <input
              aria-label="Dịch thời gian"
              type="range"
              min={0}
              max={data.length - range}
              step="any"
              value={start}
              onChange={(e) => pan(+e.target.value)}
              style={{ background: 'var(--rail)' }}
            />
          )}
        </section>
        <section className="panel pad grid gap-4">
          <h2>Giải mã {proto}</h2>
          <div className="flex flex-wrap gap-2">
            {decoded.map((w) => (
              <button
                key={w.at}
                title={time(w.at) + ' µs'}
                onClick={() => {
                  scale(4)
                  pan(limit(w.at - data.length / 8, data.length / 4))
                }}
              >
                0x{hex(w.value)} · {w.info}
              </button>
            ))}
          </div>
          <p>
            Chọn một byte để phóng to, sau đó kéo đồ thị để dịch thời gian. Các kênh không gắn tên chân
            phát xung tham chiếu.
          </p>
        </section>
      </div>
    </>
  )
}
