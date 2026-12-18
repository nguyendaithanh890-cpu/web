import { useEffect, useRef, useState } from 'react'
import { Modal, download } from '../../ui'
import { capture, errorText, check, type Capture } from '../capture/model'
import { Ring, type Trigger } from '../capture/trigger'
import { Parser, serialApi, SerialLink, type PortOptions } from './serial'
import { browserTransport, UsbAdapter } from './usb'
import { hex } from '../decode/types'

function USB() {
  const [device] = useState(() => new UsbAdapter(browserTransport()))
  const [note, set] = useState('')
  const [busy, wait] = useState(false)
  useEffect(
    () => () => {
      void device.dispose()
    },
    [device],
  )
  const info = device.getDeviceInfo()
  return (
    <div className="grid gap-3">
      <p>
        {device.isSupported()
          ? 'Chỉ đọc mô tả thiết bị. Chưa có giao thức đã xác minh để thu qua USB.'
          : 'Trình duyệt không hỗ trợ WebUSB.'}
      </p>
      {device.isSupported() && (
        <button
          disabled={busy}
          onClick={async () => {
            wait(true)
            try {
              if (device.state === 'ERROR') await device.disconnect()
              await device.requestDevice()
              set('Đã chọn thiết bị · Chưa kết nối')
            } catch (e) {
              set(errorText(e))
            } finally {
              wait(false)
            }
          }}
        >
          Chọn thiết bị USB
        </button>
      )}
      {info && (
        <code>
          {info.productName} · VID {hex(info.vendorId).padStart(4, '0')} · PID{' '}
          {hex(info.productId).padStart(4, '0')} · {info.configurations?.length} cấu hình
        </code>
      )}
      <p>{note}</p>
    </div>
  )
}
type Live = {
  duration: boolean
  ring?: Ring
  rate?: number
  parser: Parser
  incomplete: boolean
  count: number
  limit: number
  trigger: Trigger
  circular: boolean
}
const defaults: PortOptions = {
  baudRate: 115200,
  dataBits: 8,
  stopBits: 1,
  parity: 'none',
  flowControl: 'none',
}
export function Devices({
  close,
  apply,
  trigger,
}: {
  close: () => void
  apply: (record: Capture) => void
  trigger: Trigger
}) {
  const [tab, choose] = useState('Serial')
  const [opts, set] = useState(defaults)
  const [msg, note] = useState('')
  const [state, status] = useState('off')
  const [log, show] = useState<string[]>([])
  const [pause, freeze] = useState(false),
    [auto, scroll] = useState(true),
    [mode, format] = useState('Text')
  const [filter, search] = useState(''),
    [line, ending] = useState('\n')
  const [method, change] = useState('Số mẫu'),
    [count, amount] = useState(10000),
    [limit, bound] = useState(32)
  const [armed, arm] = useState(false),
    [useTrigger, toggle] = useState(false)
  const result = useRef<Capture | null>(null)
  const port = useRef<SerialLink | null>(null),
    live = useRef<Live | null>(null),
    mounted = useRef(true)
  const lines = useRef<string[]>([]),
    display = useRef<HTMLPreElement>(null)
  const paused = useRef(false),
    asHex = useRef(false)
  const connected = state === 'on'
  const text = log.filter((l) => l.toLowerCase().includes(filter.toLowerCase())).join('\n')
  useEffect(() => {
    if (auto && display.current) display.current.scrollTop = display.current.scrollHeight
  }, [auto, text])
  useEffect(
    () => () => {
      mounted.current = false
      void port.current?.close().catch(() => {})
    },
    [],
  )
  function finish(message: string) {
    const l = live.current
    live.current = null
    arm(false)
    if (l?.ring?.count && l.rate) {
      const r = capture(l.ring.read(), l.rate, 'Serial · XAX v1', 'WEB_SERIAL')
      r.incomplete =
        l.incomplete ||
        (!l.ring.done && (!l.circular || l.parser.pending > 0 || l.trigger.kind !== 'off'))
      result.current = r
    }
    note(message)
  }
  async function connect() {
    const api = serialApi()
    if (!api) return
    status('busy')
    note('')
    try {
      const selected = await api.requestPort()
      if (!mounted.current) return
      const link = new SerialLink(selected)
      await link.connect(opts)
      if (!mounted.current) {
        await link.close()
        return
      }
      port.current = link
      status('on')
      const decoder = new TextDecoder()
      await link.read((bytes) => {
        const l = live.current
        if (l) {
          try {
            const packets = l.parser.push(bytes)
            if (l.parser.errors) {
              l.incomplete = true
              finish('Lỗi CRC/header. Đã dừng để tránh ghép sai thời gian.')
              return
            }
            for (const packet of packets) {
              if (!l.ring) {
                l.rate = packet.rate
                const n = l.duration ? Math.round(l.count * packet.rate) : l.count
                l.ring = new Ring(n, packet.rate, l.trigger, l.circular, l.limit)
              }
              if (packet.gap || l.rate !== packet.rate) {
                l.incomplete = true
                finish('Mất gói hoặc đổi tốc độ. Đã dừng.')
                return
              }
              if (l.ring.push(packet.data)) {
                finish('Đã thu đủ mẫu.')
                return
              }
            }
            note((l.ring?.count || 0) + ' mẫu · ' + (l.rate ? l.rate + ' Hz' : 'Đợi gói XAX'))
          } catch (e) {
            finish(errorText(e))
          }
          return
        }
        const str = asHex.current
          ? [...bytes.slice(0, 4096)].map(hex).join(' ')
          : decoder.decode(bytes, { stream: true }).slice(0, 4096)
        lines.current = [
          ...lines.current.slice(-499),
          new Date().toISOString() + ' ' + str + (bytes.length > 4096 ? ' …' : ''),
        ]
        if (!paused.current) show(lines.current)
      })
    } catch (e) {
      if (mounted.current) finish(errorText(e))
    } finally {
      try {
        await port.current?.close()
        if (mounted.current) note((old) => (old === 'Đang đóng cổng' ? 'Đã đóng cổng.' : old))
      } catch (e) {
        note(errorText(e))
      }
      port.current = null
      status('off')
    }
  }
  return (
    <Modal title="Kết nối thiết bị" close={close}>
      <div className="segments">
        {['Serial', 'WebUSB'].map((k) => (
          <button
            key={k}
            disabled={state !== 'off'}
            className={tab === k ? 'selected' : ''}
            onClick={() => choose(k)}
          >
            {k}
          </button>
        ))}
      </div>
      {tab === 'WebUSB' ? (
        <USB />
      ) : !serialApi() ? (
        <p>
          Trình duyệt không hỗ trợ Web Serial. Dùng HTTPS hoặc localhost trên trình duyệt tương thích.
        </p>
      ) : (
        <>
          <fieldset className="fields" disabled={state !== 'off'}>
            <label>
              Baud
              <input
                type="number"
                value={opts.baudRate}
                onChange={(e) => set({ ...opts, baudRate: +e.target.value })}
              />
            </label>
            {(['dataBits', 'stopBits', 'parity', 'flowControl'] as const).map((k, i) => (
              <label key={k}>
                {['Bit dữ liệu', 'Bit dừng', 'Parity', 'Điều khiển luồng'][i]}
                <select
                  value={opts[k]}
                  onChange={(e) => set({ ...opts, [k]: i < 2 ? +e.target.value : e.target.value })}
                >
                  {[
                    [7, 8],
                    [1, 2],
                    ['none', 'even', 'odd'],
                    ['none', 'hardware'],
                  ][i].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
          <button
            className="primary"
            disabled={state === 'busy' || opts.baudRate <= 0}
            onClick={() => {
              if (connected) {
                status('busy')
                finish('Đang đóng cổng')
                void port.current?.close().catch((e) => note(errorText(e)))
              } else void connect()
            }}
          >
            {connected ? 'Ngắt kết nối' : state === 'busy' ? 'Đang xử lý…' : 'Chọn và mở cổng'}
          </button>
          <p role="status">{msg || 'Đóng cửa sổ sẽ ngắt cổng. Không tự gửi dữ liệu.'}</p>
          {connected && (
            <>
              <fieldset disabled={armed} className="grid gap-3">
                <div className="fields">
                  <label>
                    Chế độ
                    <select value={method} onChange={(e) => change(e.target.value)}>
                      {['Số mẫu', 'Giây', 'Vòng'].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {method === 'Giây' ? 'Thời lượng (s)' : 'Sức chứa (mẫu)'}
                    <input type="number" value={count} onChange={(e) => amount(+e.target.value)} />
                  </label>
                  <label>
                    Giới hạn MiB
                    <input type="number" value={limit} onChange={(e) => bound(+e.target.value)} />
                  </label>
                  <label>
                    Trigger phần mềm trên bit gốc
                    <input
                      type="checkbox"
                      checked={useTrigger}
                      onChange={(e) => toggle(e.target.checked)}
                    />
                  </label>
                </div>
              </fieldset>
              <button
                onClick={() => {
                  if (armed) {
                    finish('Đã dừng.')
                    return
                  }
                  try {
                    check(opts.dataBits === 8, 'Gói XAX cần cổng 8 bit dữ liệu.')
                    check(
                      (method === 'Giây' || (Number.isSafeInteger(count) && count <= limit * 1048576)) &&
                        count > 0 &&
                        limit >= 1 &&
                        limit <= 256,
                      'Sai dung lượng.',
                    )
                    live.current = {
                      duration: method === 'Giây',
                      count,
                      limit,
                      circular: method === 'Vòng',
                      parser: new Parser(),
                      incomplete: false,
                      trigger: useTrigger ? trigger : { ...trigger, kind: 'off' },
                    }
                    result.current = null
                    arm(true)
                    note('Chờ gói XAX v1…')
                  } catch (e) {
                    note(errorText(e))
                  }
                }}
              >
                {armed ? 'Dừng thu' : 'Thu mẫu XAX v1'}
              </button>
              {!armed && (
                <>
                  <div className="fields">
                    <select
                      aria-label="Chế độ hiển thị"
                      value={mode}
                      onChange={(e) => {
                        format(e.target.value)
                        asHex.current = e.target.value === 'HEX'
                      }}
                    >
                      <option>Text</option>
                      <option>HEX</option>
                    </select>
                    <input
                      placeholder="Lọc log"
                      value={filter}
                      onChange={(e) => search(e.target.value)}
                    />
                  </div>
                  <pre ref={display} className="terminal">
                    {text || 'Chờ dữ liệu…'}
                  </pre>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        paused.current = !pause
                        freeze(!pause)
                        if (pause) show(lines.current)
                      }}
                    >
                      {pause ? 'Tiếp tục' : 'Tạm dừng'}
                    </button>
                    <button
                      onClick={() => {
                        lines.current = []
                        show([])
                      }}
                    >
                      Xóa log
                    </button>
                    <button onClick={() => download('serial.txt', new Blob([text]))}>Xuất log</button>
                    <label>
                      Tự cuộn
                      <input type="checkbox" checked={auto} onChange={(e) => scroll(e.target.checked)} />
                    </label>
                  </div>
                  <form
                    className="flex gap-2"
                    onSubmit={async (e) => {
                      e.preventDefault()
                      const data = new FormData(e.currentTarget)
                      try {
                        await port.current?.send(String(data.get('text')) + line)
                      } catch (err) {
                        note(errorText(err))
                      }
                    }}
                  >
                    <input name="text" placeholder="Nhập lệnh" required />
                    <div>
                      <select
                        aria-label="Kết thúc dòng"
                        value={line}
                        onChange={(e) => ending(e.target.value)}
                      >
                        {['', '\n', '\r', '\r\n'].map((v, i) => (
                          <option key={v} value={v}>
                            {['Không', 'LF', 'CR', 'CRLF'][i]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button>Gửi</button>
                  </form>
                </>
              )}
            </>
          )}
          {result.current && (
            <button className="primary" onClick={() => apply(result.current!)}>
              Mở {result.current.data.length} mẫu {result.current.incomplete ? '(chưa đủ)' : ''}
            </button>
          )}
        </>
      )}
    </Modal>
  )
}
