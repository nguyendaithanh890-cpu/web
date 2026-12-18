import { useWorkspace, visibleChannels, rememberChannels } from '../workspace'
import { useDraft } from '../drafts'
import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  PanelRight,
  Camera,
  Clock3,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Square,
  MoveHorizontal,
  MoveVertical,
  ScanLine,
} from 'lucide-react'
import { Title, download, type Favorite } from '../ui'
import { defaults, metrics, shapes, type Channel } from './signal'
import { Plot } from './Plot'
import { format } from '../calculator/math'
const paths = [
  'M1 12 C6 -3 11 -3 16 12 S26 27 31 12',
  'M1 20V4H16V20H31V4',
  'M1 12L9 3L23 21L31 12',
  'M1 20V4H7V20H21V4H27V20H31',
]
export function Wave({ shape }: { shape: Channel['shape'] }) {
  return (
    <svg
      viewBox="0 0 32 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[shapes.indexOf(shape)]} />
    </svg>
  )
}
function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  change,
  disabled = false,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  change: (n: number) => void
  disabled?: boolean
}) {
  const [draft, set] = useState<string>()
  const linear = (n: number) => (unit === 'Hz' ? Math.log10(n) : n)
  const progress = ((linear(value) - linear(min)) / (linear(max) - linear(min))) * 100
  function commit(raw: string) {
    const n = Number(raw)
    if (raw.trim() && Number.isFinite(n))
      change(Math.min(max, Math.max(min, Math.round(n / step) * step)))
    set(undefined)
  }
  return (
    <div className={'slider ' + (disabled ? 'dim' : '')}>
      <div className="flex items-center justify-between">
        <span>{label === 'Biên độ' ? 'Biên độ đỉnh' : label}</span>
        <div className="num-field">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            aria-label={label}
            disabled={disabled}
            value={draft ?? Number(value.toFixed(3))}
            onChange={(e) => set(e.target.value)}
            onBlur={(e) => commit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
            }}
          />
          <span>{unit}</span>
        </div>
      </div>
      <input
        type="range"
        disabled={disabled}
        aria-label={'Chỉnh ' + label}
        min={linear(min)}
        max={linear(max)}
        step={unit === 'Hz' ? 0.001 : step}
        value={linear(value)}
        onChange={(e) => change(unit === 'Hz' ? Math.round(10 ** +e.target.value) : +e.target.value)}
        style={{
          background:
            'linear-gradient(to right,var(--accent) ' + progress + '%,var(--rail) ' + progress + '%)',
        }}
      />
    </div>
  )
}
const initialPoints = [
  { x: 0.32, y: 0.28 },
  { x: 0.65, y: 0.72 },
]
const initialTime = 0.00025
export default function Scope({ fav }: { fav: Favorite }) {
  const workspace = useWorkspace('scope')
  const [channels, set] = useDraft(
    'scope.channels',
    defaults.map((v, i) => ({ ...v, on: visibleChannels('scope', 2)[i] })),
  )
  useEffect(
    () =>
      rememberChannels(
        'scope',
        channels.map((c) => c.on),
      ),
    [channels],
  )
  const [active, choose] = useState(0)
  const [time, setTime] = useDraft('scope.time', initialTime)
  const [running, run] = useDraft('scope.run', true)
  const [cursors, toggle] = useState(false)
  const [points, move] = useDraft('scope.points', initialPoints)
  const [expanded, expand] = useState(false)
  const [reset, restart] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const c = channels[active]
  function patch(fields: Partial<Channel>, i = active) {
    set((prev) => prev.with(i, { ...prev[i], ...fields }))
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') expand(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <>
      <Title tool="scope" simulation fav={fav}>
        {workspace.actions}
        <button
          className="icon-btn"
          aria-pressed={!workspace.layout.hidden}
          title="Bảng điều khiển"
          onClick={() => workspace.set({ hidden: !workspace.layout.hidden })}
        >
          <PanelRight />
        </button>
        <button
          className="icon-btn"
          title="Lưu ảnh PNG"
          onClick={() => canvas.current?.toBlob((blob) => blob && download('xax-scope.png', blob))}
        >
          <Camera />
        </button>
        <button
          onClick={() => {
            set(defaults)
            setTime(initialTime)
            choose(0)
            toggle(false)
            move(initialPoints)
            run(true)
            restart((n) => n + 1)
          }}
        >
          <RotateCcw />
          Đặt lại
        </button>
        <button className="primary run" onClick={() => run(!running)}>
          {running ? (
            <>
              <Square fill="currentColor" size={14} />
              Dừng
            </>
          ) : (
            <>
              <Play fill="currentColor" size={15} />
              Chạy
            </>
          )}
        </button>
      </Title>
      <div
        style={workspace.style}
        className={'scope-layout' + (workspace.layout.hidden ? ' folded' : '')}
      >
        <div className="scope-left">
          <section className={'panel trace ' + (expanded ? 'expanded' : '')}>
            <div className="trace-head flex items-center gap-4">
              <span className={'status ' + (running ? 'live' : '')}>
                {running ? <i /> : <Pause size={14} />} {running ? 'Đang chạy' : 'Đã dừng'}
              </span>
              <span className="sep" />
              {channels.map((ch, i) => (
                <span key={i} className={'legend ' + (i ? 'green' : 'cyan') + (ch.on ? '' : ' dim')}>
                  <Wave shape={ch.shape} />
                  CH{i + 1}
                </span>
              ))}
              <div className="ml-auto flex gap-3 items-center">
                <button
                  className={'bare ' + (cursors ? 'cyan' : '')}
                  title="Kéo con trỏ A và B để đo"
                  aria-pressed={cursors}
                  onClick={() => toggle(!cursors)}
                >
                  <ScanLine />
                  <span>Con trỏ</span>
                </button>
                <span className="sep" />
                <button
                  className="bare"
                  title={expanded ? 'Thu nhỏ' : 'Phóng to'}
                  onClick={() => expand(!expanded)}
                >
                  {expanded ? <Minimize /> : <Maximize />}
                </button>
              </div>
            </div>
            <Plot {...{ channels, time, running, cursors, active, points, move, canvas, reset }} />
            <div className="trace-foot flex items-center gap-5">
              {channels.map((ch, i) => (
                <span key={i} className={ch.on ? '' : 'dim'}>
                  <b className={i ? 'green' : 'cyan'}>CH{i + 1}</b> {format(ch.scale, 'V')}/div
                </span>
              ))}
              <span className="ml-auto flex items-center gap-2">
                <Clock3 size={15} />
                {format(time, 's')}/div
              </span>
            </div>
          </section>
          <section className="panel measures">
            <h2>
              <Activity />
              Đo lường <small className="ml-auto">Lý thuyết · một chu kỳ</small>
            </h2>
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>Kênh</th>
                    <th>Vpp</th>
                    <th title="RMS gồm độ lệch DC">Vrms</th>
                    <th title="RMS của thành phần xoay chiều">RMS AC</th>
                    <th>DC</th>
                    <th>Tần số</th>
                    <th>Chu kỳ</th>
                  </tr>
                </thead>
                <tbody>
                  {channels.map((ch, i) => {
                    const { vpp, rms, ac, dc, frequency, period } = metrics(ch)
                    return (
                      <tr key={i} className={ch.on ? '' : 'dim'}>
                        <td>
                          <b className={i ? 'green' : 'cyan'}>CH{i + 1}</b>
                        </td>
                        {[
                          vpp.toFixed(2) + ' V',
                          rms.toFixed(2) + ' V',
                          ac.toFixed(3) + ' V',
                          dc.toFixed(3) + ' V',
                          format(frequency, 'Hz'),
                          format(period, 's'),
                        ].map((s, j) => (
                          <td key={j}>{ch.on ? s : '—'}</td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        <section className={'panel controls ' + (active ? 'second' : '')}>
          <h2>
            <SlidersHorizontal />
            Điều khiển kênh
          </h2>
          <div className="control-body">
            <div className="flex gap-2">
              {channels.map((ch, i) => (
                <div
                  key={i}
                  className={'channel ' + (i ? 'green' : 'cyan') + (i === active ? ' current' : '')}
                >
                  <button aria-pressed={active === i} onClick={() => choose(i)}>
                    CH{i + 1}
                  </button>
                  <button
                    role="switch"
                    aria-checked={ch.on}
                    aria-label={'Hiện CH' + (i + 1)}
                    onClick={() => patch({ on: !ch.on }, i)}
                  >
                    <i />
                  </button>
                </div>
              ))}
            </div>
            <div>
              <div className="mb-2.5">Dạng sóng</div>
              <div className="grid grid-cols-4 gap-1.5">
                {shapes.map((s) => (
                  <button
                    className={'shape ' + (c.shape === s ? 'selected' : '')}
                    aria-pressed={c.shape === s}
                    key={s}
                    onClick={() => patch({ shape: s })}
                  >
                    <Wave shape={s} />
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <Slider
              key={active + 'f' + reset}
              label="Tần số"
              value={c.frequency}
              min={1}
              max={10000}
              step={1}
              unit="Hz"
              change={(frequency) => patch({ frequency })}
            />
            <Slider
              key={active + 'a' + reset}
              label="Biên độ"
              value={c.amplitude}
              min={0}
              max={10}
              step={0.05}
              unit="V"
              change={(amplitude) => patch({ amplitude })}
            />
            <Slider
              key={active + 'o' + reset}
              label="Độ lệch DC"
              value={c.offset}
              min={-10}
              max={10}
              step={0.05}
              unit="V"
              change={(offset) => patch({ offset })}
            />
            <Slider
              key={active + 'd' + reset}
              label="Duty cycle"
              value={c.shape === 'PWM' ? c.duty : 50}
              min={1}
              max={99}
              step={1}
              unit="%"
              disabled={c.shape !== 'PWM'}
              change={(duty) => patch({ duty })}
            />
          </div>
          <div className="scales grid gap-3">
            <label>
              <MoveHorizontal />
              Time/div
              <select aria-label="Time/div" value={time} onChange={(e) => setTime(+e.target.value)}>
                {[
                  0.00001, 0.000025, 0.00005, 0.0001, 0.00025, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.025,
                  0.05, 0.1, 0.25,
                ].map((t) => (
                  <option key={t} value={t}>
                    {format(t, 's')}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <MoveVertical />
              Volt/div
              <select
                aria-label="Volt/div"
                value={c.scale}
                onChange={(e) => patch({ scale: +e.target.value })}
              >
                {[0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].map((v) => (
                  <option key={v} value={v}>
                    {format(v, 'V')}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>
      </div>
    </>
  )
}
