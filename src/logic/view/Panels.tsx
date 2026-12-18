import { baudRates } from '../decode/baud'
import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { format } from '../../calculator/math'
import { type Capture, type Channel, seconds, size, viewport } from '../capture/model'
import { type Settings } from '../capture/session'
import { modes, pageSize, type Trigger } from '../capture/trigger'
import { type Config } from '../decode/types'
import type { analyze } from '../capture/analysis'
import { Modal } from '../../ui'
export const panels = ['Giải mã', 'Đo lường', 'Trigger', 'Bản ghi']
export type Analysis = ReturnType<typeof analyze>
type Props = {
  s: Settings
  r: Capture
  patch: (p: Partial<Settings>) => void
  channel: number
  setChannel: (n: number) => void
  result?: Analysis
  tab: number
  page: number
  move: (n: number) => void
  goto: (i: number) => void
  idle: boolean
  setIdle: (v: boolean) => void
}
export function ChannelEditor({
  channel,
  update,
  r,
  close,
  row,
  height,
}: {
  channel: number
  update: (c: Channel[]) => void
  r: Capture
  close: () => void
  row: number
  height: (n: number) => void
}) {
  const [id, pick] = useState(channel)
  const i = r.lines.findIndex((c) => c.index === id),
    c = r.lines[i]
  function set(fields: Partial<Channel>) {
    update(r.lines.with(i, { ...c, ...fields }))
  }
  function swap(j: number) {
    update(r.lines.with(i, r.lines[j]).with(j, c))
  }
  return (
    <Modal title="Cấu hình kênh" close={close}>
      <label>
        Kênh
        <select value={id} onChange={(e) => pick(+e.target.value)}>
          {r.lines
            .filter((l) => l.index < r.count)
            .map((l) => (
              <option key={l.index} value={l.index}>
                CH{l.index} · {l.name}
                {l.enabled ? '' : ' (ẩn)'}
              </option>
            ))}
        </select>
      </label>
      <div className="fields">
        <label>
          Tên kênh
          <input maxLength={36} value={c.name} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label>
          Màu
          <input type="color" value={c.color} onChange={(e) => set({ color: e.target.value })} />
        </label>
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <button title="Lên" disabled={i === 0} onClick={() => swap(i - 1)}>
          <ChevronUp />
        </button>
        <button title="Xuống" disabled={i >= r.count - 1} onClick={() => swap(i + 1)}>
          <ChevronDown />
        </button>
        <button
          disabled={c.enabled && r.lines.filter((x) => x.enabled).length === 1}
          onClick={() => set({ enabled: !c.enabled })}
        >
          {c.enabled ? 'Ẩn kênh' : 'Hiện kênh'}
        </button>
        <button
          aria-pressed={c.inverted}
          className={c.inverted ? 'selected' : ''}
          onClick={() => set({ inverted: !c.inverted })}
        >
          Đảo mức
        </button>
      </div>
      <label>
        Chiều cao mỗi kênh · {row} px
        <input
          type="range"
          min={32}
          max={90}
          value={row}
          onChange={(e) => height(+e.target.value)}
        />
      </label>
      <button onClick={close}>Xong</button>
    </Modal>
  )
}
export function labels(m: Analysis['metrics']) {
  const duration = (v: number | null) => (v === null ? 'Không đủ dữ liệu' : seconds(v))
  return {
    'Tần số': m.frequency ? format(m.frequency, 'Hz') : 'Không đủ dữ liệu',
    'Chu kỳ': duration(m.period),
    'Duty cycle': m.duty === null ? 'Không đủ dữ liệu' : m.duty.toFixed(2) + '%',
    'Xung dương TB': duration(m.positive),
    'Xung âm TB': duration(m.negative),
    'Cạnh lên': m.rise,
    'Cạnh xuống': m.fall,
    'Tổng cạnh': m.edges,
    'Xung ngắn nhất': duration(m.min),
    'Xung dài nhất': duration(m.max),
    'Trung bình': duration(m.average),
    'Thời gian HIGH': duration(m.high),
    'Thời gian LOW': duration(m.low),
    'Tổng thời gian rỗi': duration(m.idle),
    'Hai cạnh cuối': duration(m.gap),
  }
}
function stats(o: Record<string, string | number>) {
  return Object.entries(o).map(([k, v]) => (
    <div className="measure-line" key={k}>
      <span>{k}</span>
      <strong>{v}</strong>
    </div>
  ))
}
function NumberBox({
  name,
  value,
  change,
  min = 0,
  max = 1e9,
  list,
}: {
  name: string
  value: number
  change: (v: number) => void
  min?: number
  max?: number
  list?: string
}) {
  return (
    <label>
      {name}
      <input
        min={min}
        max={max}
        type="number"
        list={list}
        value={value}
        onChange={(e) => change(Math.max(0, Math.min(max, Math.round(+e.target.value))))}
      />
    </label>
  )
}
export function Panel({
  s,
  r,
  patch,
  channel,
  setChannel,
  result,
  tab,
  page,
  move,
  goto,
  idle,
  setIdle,
}: Props) {
  const { config: c, trigger: t } = s
  const { uart: u, spi: p, i2c: i } = c
  function set<K extends Exclude<keyof Config, 'proto'>>(key: K, fields: Partial<Config[K]>) {
    patch({ config: { ...c, [key]: { ...c[key], ...fields } } })
  }
  function trigger(v: Partial<Trigger>) {
    patch({ trigger: { ...t, ...v } })
    move(0)
  }
  function pin(label: string, value: number, change: (n: number) => void, optional = false) {
    return (
      <label>
        {label}
        <select aria-label={label} value={value} onChange={(e) => change(+e.target.value)}>
          {optional && <option value={-1}>Tắt</option>}
          {Array.from({ length: 8 }, (_, j) => (
            <option key={j} value={j} disabled={j >= r.count}>
              CH{j}
              {j >= r.count ? ' · thiếu' : ''}
            </option>
          ))}
        </select>
      </label>
    )
  }
  const hits = result?.hits
  const estimate = result?.estimate
  const [sample, setSample] = useState(0)
  if (tab === 1)
    return (
      <>
        <div className="fields">
          {pin('Kênh đo', channel, setChannel)}
          <label>
            Mức rỗi
            <select value={+idle} onChange={(e) => setIdle(!!+e.target.value)}>
              <option value={1}>HIGH</option>
              <option value={0}>LOW</option>
            </select>
          </label>
        </div>
        {result && <div>{stats(labels(result.metrics))}</div>}
        {result?.metrics.warning && <p className="gold">Ít hơn 8 mẫu mỗi chu kỳ.</p>}
      </>
    )
  if (tab === 2)
    return (
      <>
        <label>
          Trigger phần mềm
          <select
            value={t.kind}
            onChange={(e) => trigger({ kind: e.target.value as Trigger['kind'] })}
          >
            {Object.entries(modes).map(([k, l]) => (
              <option value={k} key={k}>
                {l}
              </option>
            ))}
          </select>
        </label>
        {t.kind !== 'off' && (
          <>
            {t.kind === 'pattern' ? (
              <label>
                Mẫu CH7 → CH0 · X bỏ qua
                <input
                  maxLength={8}
                  value={t.pattern}
                  onChange={(e) => trigger({ pattern: e.target.value.toUpperCase() })}
                />
              </label>
            ) : t.kind === 'manual' ? (
              <NumberBox
                name="Vị trí mẫu"
                value={t.manual}
                change={(manual) => trigger({ manual })}
              />
            ) : (
              pin('Kênh trigger', t.ch, (ch) => trigger({ ch }))
            )}
            {['short', 'long'].includes(t.kind) && (
              <NumberBox
                name="Độ rộng (mẫu)"
                value={t.width}
                change={(width) => trigger({ width })}
              />
            )}
            <div className="fields">
              <NumberBox
                name="Pre-trigger %"
                max={100}
                value={t.pre}
                change={(pre) => trigger({ pre })}
              />
              <NumberBox
                name="Bỏ qua (mẫu)"
                value={t.holdoff}
                change={(holdoff) => trigger({ holdoff })}
              />
            </div>
            <p>
              {hits?.count || 0} vị trí · Trang {page + 1}
            </p>
            <div className="flex gap-2">
              <button disabled={!page} onClick={() => move(page - 1)}>
                Trước
              </button>
              <button
                disabled={(page + 1) * pageSize >= (hits?.count || 0)}
                onClick={() => move(page + 1)}
              >
                Sau
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {hits?.items.map((v) => (
                <button key={v} onClick={() => goto(v)}>
                  #{v}
                </button>
              ))}
            </div>
          </>
        )}
      </>
    )
  if (tab === 3)
    return (
      <>
        {stats({
          Nguồn: r.source,
          Tạo: new Date(r.created).toLocaleDateString('vi-VN'),
          'Số mẫu': r.data.length,
          'Chu kỳ mẫu': seconds(1 / r.rate),
          'Thời lượng': seconds(r.data.length / r.rate),
          'Thông lượng': size(r.rate) + '/s',
          'Thời gian/ô': seconds(s.view.span / 10 / r.rate),
          'Mẫu/ô': s.view.span / 10,
          'Bộ đệm': size(r.data.length),
        })}
        <NumberBox name="Đến mẫu" value={sample} change={setSample} max={r.data.length - 1} />
        <button onClick={() => patch({ view: viewport(r.data.length, sample - 16, 32) })}>
          Phóng tới mẫu
        </button>
        <label>
          Ghi chú
          <textarea
            maxLength={10000}
            rows={3}
            value={s.notes}
            onChange={(e) => patch({ notes: e.target.value })}
          />
        </label>
        {s.markers.map((m) => (
          <div className="flex gap-2" key={m}>
            <button onClick={() => patch({ view: viewport(r.data.length, m - 50, 100) })}>
              M · {m}
            </button>
            <button onClick={() => patch({ markers: s.markers.filter((i) => i !== m) })}>Gỡ</button>
          </div>
        ))}
      </>
    )
  return (
    <>
      {c.proto === 'UART' ? (
        <>
          <NumberBox
            name="Baud rate"
            value={u.baud}
            change={(baud) => set('uart', { baud })}
            list="baud-list"
          />
          <datalist id="baud-list">
            {baudRates.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </datalist>
          <div className="fields">
            {pin('TX', u.tx, (tx) => set('uart', { tx }), true)}
            {pin('RX', u.rx, (rx) => set('uart', { rx }), true)}
            <label>
              Bit dữ liệu
              <select value={u.bits} onChange={(e) => set('uart', { bits: +e.target.value })}>
                {[5, 6, 7, 8, 9].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Bit dừng
              <select value={u.stop} onChange={(e) => set('uart', { stop: +e.target.value })}>
                {[1, 1.5, 2].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Parity
              <select value={u.parity} onChange={(e) => set('uart', { parity: e.target.value })}>
                {['none', 'even', 'odd'].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Mức rỗi
              <select
                value={+u.invert}
                onChange={(e) => set('uart', { invert: !!+e.target.value })}
              >
                <option value={0}>HIGH</option>
                <option value={1}>LOW</option>
              </select>
            </label>
          </div>
          <div className="measure-line">
            Mẫu / bit<strong>{u.baud ? (r.rate / u.baud).toFixed(3) : '—'}</strong>
          </div>
          {estimate && (
            <>
              <div className="measure-line" title={estimate.fit + '% khoảng cạnh khớp lưới bit'}>
                Ước lượng {u.tx >= 0 ? 'TX' : 'RX'}
                <strong>
                  {estimate.baud} · tin cậy {estimate.confidence}
                </strong>
              </div>
              {estimate.baud !== u.baud && (
                <button onClick={() => set('uart', { baud: estimate.baud })}>
                  Dùng {estimate.baud} baud
                </button>
              )}
            </>
          )}
        </>
      ) : c.proto === 'SPI' ? (
        <>
          <div className="fields">
            {pin('MOSI', p.mosi, (mosi) => set('spi', { mosi }))}
            {pin('MISO', p.miso, (miso) => set('spi', { miso }), true)}
            {pin('SCLK', p.sck, (sck) => set('spi', { sck }))}
            {pin('CS', p.cs, (cs) => set('spi', { cs }), true)}
          </div>
          <label>
            Mode
            <select value={p.mode} onChange={(e) => set('spi', { mode: +e.target.value })}>
              {[0, 1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n} · CPOL {n >> 1} / CPHA {n % 2}
                </option>
              ))}
            </select>
          </label>
          <div className="fields">
            <NumberBox
              name="Số bit"
              min={4}
              max={32}
              value={p.bits}
              change={(bits) => set('spi', { bits })}
            />
            <label>
              Ưu tiên
              <select value={+p.lsb} onChange={(e) => set('spi', { lsb: !!+e.target.value })}>
                <option value={0}>MSB</option>
                <option value={1}>LSB</option>
              </select>
            </label>
          </div>
          {p.cs >= 0 && (
            <label>
              CS kích hoạt
              <select
                value={+p.activeHigh}
                onChange={(e) => set('spi', { activeHigh: !!+e.target.value })}
              >
                <option value={0}>LOW</option>
                <option value={1}>HIGH</option>
              </select>
            </label>
          )}
        </>
      ) : (
        <>
          {pin('SDA', i.sda, (sda) => set('i2c', { sda }))}
          {pin('SCL', i.scl, (scl) => set('i2c', { scl }))}
          <p>Địa chỉ 7 bit, đọc theo cạnh SCL. Byte đầu chứa cả bit R/W.</p>
        </>
      )}
    </>
  )
}
