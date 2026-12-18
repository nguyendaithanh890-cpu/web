import { useWorkspace, visibleChannels, rememberChannels } from '../workspace'
import { useDraft } from '../drafts'
import { useRef, useState, useEffect } from 'react'
import {
  FolderOpen,
  FileUp,
  Download,
  Usb,
  PanelRight,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Crosshair,
} from 'lucide-react'
import { Modal, Title, type Favorite } from '../ui'
import { type Capture, viewport, seconds, size, inversion } from './capture/model'
import { fresh, type Session, type Settings } from './capture/session'
import { protocols, type Word } from './decode/types'
import { demo, demos, samples } from './demo'
import { useAnalysis } from './view/useAnalysis'
import { Waveform } from './view/Waveform'
import { ChannelEditor, panels, Panel } from './view/Panels'
import { Import, Rate } from './view/Import'
import { Sessions } from './view/Sessions'
import { Results, Export } from './view/Results'
import { Devices } from './hardware/Devices'
import { pageSize, modes } from './capture/trigger'
import './logic.css'

const empty: Word[] = []
function example(id: number) {
  const { record, config } = demo(id)
  const visible = visibleChannels('logic', 8)
  if (visible.some(Boolean))
    record.lines.forEach((c) => {
      c.enabled = visible[c.index]
    })
  return fresh(record, config)
}
const initial = example(0)
export default function Logic({ fav }: { fav: Favorite }) {
  const [r, setRecord] = useDraft('logic.record', initial.record)
  const [s, set] = useDraft('logic.settings', initial.settings)
  const [dirty, mark] = useDraft('logic.dirty', false)
  const workspace = useWorkspace('logic')
  const { row, hidden } = workspace.layout
  const [modal, show] = useState(''),
    [tab, open] = useState(0)
  const [edit, pick] = useState(0),
    [channel, select] = useState(0),
    [idle, setIdle] = useState(true)
  const [index, jump] = useState(0)
  const [logs, log] = useDraft('logic.logs', ['Mô phỏng · Hello World'])
  const [draft, type] = useDraft('logic.input', '48 65 6C 6C 6F 20 57 6F 72 6C 64')
  const proto = s.config.proto,
    n = r.data.length,
    page = Math.floor(index / pageSize)
  const { levels, result, error, busy } = useAnalysis(r, s, page, channel, idle)
  const hits = result?.hits,
    hit = hits?.items[index % pageSize] ?? -1
  const session: Session = { version: 1, record: r, settings: s }
  function close() {
    show('')
  }
  function patch(fields: Partial<Settings>) {
    set((old) => ({ ...old, ...fields }))
    if (fields.trigger) jump(0)
    if (fields.notes !== undefined || fields.markers) mark(true)
  }
  function replace(next: Session, replay = false) {
    if (dirty && !confirm('Thay bản ghi chưa lưu? Hãy lưu phiên trước nếu cần giữ lại.')) return false
    pending.current = false
    setRecord({ ...next.record, replay: replay || next.record.replay })
    mark(!replay && !next.record.replay && next.record.source === 'WEB_SERIAL')
    set(next.settings)
    select(0)
    jump(0)
    open(0)
    close()
    type(samples[next.settings.config.proto])
    log((old) => [
      new Date().toLocaleTimeString() + ' · ' + next.record.source + ' · ' + next.record.name,
      ...old.slice(0, 49),
    ])
    return true
  }
  function focus(w: Word) {
    const span = Math.min(
      Math.max(w.end - w.at + 2, Math.floor(n / 4)),
      Math.max(10, (w.end - w.at) * 4),
    )
    patch({ view: viewport(n, (w.at + w.end - span) / 2, span) })
  }
  const pending = useRef(false)
  useEffect(() => {
    if (pending.current && !busy && hit >= 0) {
      pending.current = false
      set((old) => {
        const span = Math.min(old.view.span, Math.max(100, n / 2))
        return { ...old, view: viewport(n, hit - (span * old.trigger.pre) / 100, span) }
      })
    }
  }, [hit, busy, n, set])
  function goto(i: number) {
    pending.current = Math.floor(i / pageSize) !== page
    jump(i)
    const pos = hits?.items[i - page * pageSize]
    if (pos !== undefined) {
      const span = Math.min(s.view.span, Math.max(100, n / 2))
      patch({ view: viewport(n, pos - (span * s.trigger.pre) / 100, span) })
    }
  }
  function detail(id: number) {
    pick(id)
    show('channel')
  }
  const sim = r.source === 'SIMULATION'
  const missing = Object.values(
    proto === 'UART'
      ? { tx: s.config.uart.tx, rx: s.config.uart.rx }
      : proto === 'SPI'
        ? { a: s.config.spi.mosi, b: s.config.spi.miso, c: s.config.spi.cs, d: s.config.spi.sck }
        : s.config.i2c,
  ).some((v) => v >= r.count)
  const warning = error || (missing ? 'Chọn lại kênh giải mã có trong bản ghi.' : result?.warning)
  const words = missing ? empty : result?.words || empty
  const panel = (
    <>
      <div className="ins-tabs">
        {panels.map((v, i) => (
          <button key={i} className={tab === i ? 'selected' : ''} onClick={() => open(i)}>
            {v}
          </button>
        ))}
      </div>
      <div className="ins-body">
        {tab === 0 && (
          <div className="segments">
            {protocols.map((p) => (
              <button
                key={p}
                className={proto === p ? 'selected' : ''}
                onClick={() => {
                  patch({ config: { ...s.config, proto: p } })
                  type(samples[p])
                }}
              >
                {p}
              </button>
            ))}
          </div>
        )}
        <Panel
          {...{
            s,
            r,
            patch,
            channel,
            setChannel: select,
            result,
            tab,
            page,
            move: (p: number) => jump(p * pageSize),
            goto: (pos: number) => goto(page * pageSize + (hits?.items.indexOf(pos) ?? 0)),
            idle,
            setIdle,
          }}
        />
        {tab === 0 && sim && (
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              const d = demo(-1, proto, draft)
              if (replace(fresh(d.record, d.config))) type(draft)
            }}
          >
            <label>
              HEX để tạo mới (1–32 byte)
              <input value={draft} onChange={(e) => type(e.target.value)} />
            </label>
            <button disabled={!/^([a-fA-F0-9]{2}\s+){0,31}[a-fA-F0-9]{2}$/.test(draft.trim())}>
              Tạo tín hiệu
            </button>
            <Rate
              value={r.rate}
              change={(rate) => {
                if (rate >= 1 && rate <= 1e9) {
                  setRecord({ ...r, rate })
                }
              }}
            />
          </form>
        )}
      </div>
    </>
  )
  return (
    <div className="analyzer">
      <Title tool="logic" fav={fav} simulation={sim}>
        {workspace.actions}
        <button onClick={() => show('devices')}>
          <Usb />
          Thiết bị
        </button>
        <button onClick={() => show('sessions')}>
          <FolderOpen />
          Phiên đo
        </button>
        <button onClick={() => show('export')}>
          <Download />
          Xuất
        </button>
        <button className="primary" onClick={() => show('import')}>
          <FileUp />
          Nhập tệp
        </button>
      </Title>
      <div className="acq-toolbar">
        <div>
          <select aria-label="Mở mô phỏng" value="" onChange={(e) => replace(example(+e.target.value))}>
            <option value="" disabled>
              Mở mô phỏng
            </option>
            {demos.map((v, i) => (
              <option key={i} value={i}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <button onClick={() => detail(channel)} title="Tùy chỉnh kênh">
          <SlidersHorizontal />
          Kênh
        </button>
        <div className="trigger-nav">
          <Crosshair className="gold" />
          <div>
            <select
              value={s.trigger.kind}
              aria-label="Cạnh"
              onChange={(e) =>
                patch({ trigger: { ...s.trigger, kind: e.target.value as Settings['trigger']['kind'] } })
              }
            >
              {Object.entries(modes).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <button title="Vị trí đầu" disabled={hit < 0} onClick={() => goto(0)}>
            Tới {hit < 0 ? '—' : seconds(hit / r.rate)}
          </button>
          <button title="Trigger trước" disabled={!index || busy} onClick={() => goto(index - 1)}>
            <ChevronLeft />
          </button>
          <button
            title="Trigger sau"
            disabled={index + 1 >= (hits?.count || 0)}
            onClick={() => goto(index + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        <button
          className="ins-toggle"
          title="Bảng điều khiển"
          onClick={() => {
            if (window.matchMedia('(max-width: 1100px)').matches) show('panel')
            else workspace.set({ hidden: !hidden })
          }}
        >
          <PanelRight />
          <span>Công cụ</span>
        </button>
      </div>
      {warning && (
        <p role="alert" className="gold pb-3">
          {warning}
        </p>
      )}
      <div style={workspace.style} className={'analyzer-body ' + (hidden ? 'no-panel' : '')}>
        <Waveform {...{ r, s, patch, channel, edit: detail, levels, words, hit, row }} />
        <section className="panel inspector">{panel}</section>
      </div>
      <div className="acq-status" role="status">
        <span>
          {dirty ? 'Chưa lưu · ' : ''}
          {r.replay ? 'Phiên · ' : ''}
          {r.source} · {n.toLocaleString('vi-VN')} mẫu · {size(n)}
        </span>
        <span>
          {seconds(s.view.span / 10 / r.rate)}/div · CH{channel}
        </span>
        <span className={error ? 'danger' : busy ? 'gold' : 'green'}>
          {busy ? 'Đang phân tích…' : error ? 'Lỗi' : words.length + ' mục · ' + proto}
        </span>
      </div>
      <Results key={r.id + proto} r={r} words={words} proto={proto} logs={logs} focus={focus} />
      {modal === 'panel' && (
        <Modal title="Công cụ phân tích" close={close}>
          {panel}
        </Modal>
      )}
      {modal === 'import' && <Import apply={replace} close={close} />}
      {modal === 'sessions' && (
        <Sessions
          saved={() => mark(false)}
          session={session}
          apply={(next) => replace(next, true)}
          close={close}
        />
      )}
      {modal === 'export' && (
        <Export
          session={session}
          result={missing ? undefined : result}
          close={close}
          channel={channel}
        />
      )}
      {modal === 'devices' && (
        <Devices trigger={s.trigger} close={close} apply={(record: Capture) => replace(fresh(record))} />
      )}
      {modal === 'channel' && (
        <ChannelEditor
          r={r}
          channel={edit}
          row={row}
          height={(row) => workspace.set({ row })}
          close={close}
          update={(lines) => {
            if (inversion(lines) !== inversion(r.lines)) jump(0)
            setRecord({ ...r, lines })
            if (sim && r.count === 8)
              rememberChannels(
                'logic',
                lines
                  .slice()
                  .sort((a, b) => a.index - b.index)
                  .map((c) => c.enabled),
              )
            if (!sim) mark(true)
          }}
        />
      )}
    </div>
  )
}
