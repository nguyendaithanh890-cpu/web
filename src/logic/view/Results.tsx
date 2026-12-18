import { useState, useMemo } from 'react'
import { Copy, Download } from 'lucide-react'
import Papa from 'papaparse'
import { download, Modal } from '../../ui'
import { hex, type Word, type Protocol } from '../decode/types'
import { seconds, errorText, type Capture } from '../capture/model'
import { type Session, serialize } from '../capture/session'
import { exportCsv } from '../capture/files'
import { format } from '../../calculator/math'
import { type Analysis, labels } from './Panels'
const ascii = (v: number) => (v >= 32 && v < 127 ? String.fromCharCode(v) : '·')
export function Results({
  words,
  r,
  proto,
  focus,
  logs,
}: {
  words: Word[]
  r: Capture
  proto: Protocol
  focus: (w: Word) => void
  logs: string[]
}) {
  const [tab, pick] = useState(0),
    [q, query] = useState(''),
    [page, go] = useState(0)
  const [errors, filter] = useState(false),
    [asHex, mode] = useState(false),
    [copied, note] = useState('')
  const rows = useMemo(
    () => words.map((w, id) => ({ w, id })).filter(({ w }) => !errors || w.error),
    [words, errors],
  )
  const search = q.trim().toLowerCase()
  const matches = useMemo(
    () =>
      tab === 0 && search
        ? rows.filter(({ w }) =>
            [
              w.info,
              w.direction,
              w.value,
              w.error,
              '0x' + hex(w.value),
              ascii(w.value),
              w.miso === undefined ? '' : '0x' + hex(w.miso),
            ]
              .join(' ')
              .toLowerCase()
              .includes(search),
          )
        : rows,
    [rows, tab, search],
  )
  const total = Math.max(1, Math.ceil(matches.length / 100)),
    current = Math.min(page, total - 1)
  const text = useMemo(
    () =>
      tab === 1
        ? rows
            .filter(({ w }) => !w.event)
            .map(({ w }) =>
              asHex
                ? hex(w.value)
                : [10, 13].includes(w.value)
                  ? String.fromCharCode(w.value)
                  : ascii(w.value),
            )
            .join(asHex ? ' ' : '')
        : '',
    [rows, tab, asHex],
  )
  const pos = text.toLowerCase().indexOf(search)
  return (
    <section className="panel output">
      <div className="flex gap-3 items-center flex-wrap">
        {['Dữ liệu giải mã', 'Terminal', 'Nhật ký'].map((s, i) => (
          <button
            className={tab === i ? 'bare cyan' : 'bare'}
            key={s}
            onClick={() => {
              pick(i)
              query('')
              go(0)
            }}
          >
            {s}
          </button>
        ))}
        {tab !== 2 && (
          <>
            <input
              type="search"
              placeholder="Tìm kết quả…"
              aria-label="Tìm kết quả"
              value={q}
              onChange={(e) => {
                query(e.target.value)
                go(0)
              }}
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={errors}
                onChange={(e) => {
                  filter(e.target.checked)
                  go(0)
                }}
              />
              Chỉ lỗi
            </label>
          </>
        )}
      </div>
      {tab === 0 ? (
        <div className="overflow-auto">
          <table>
            <thead>
              <tr>
                {[
                  '#',
                  'Thời gian',
                  proto,
                  'Nội dung',
                  'Lỗi',
                  'Mẫu đầu',
                  'Cuối (mở)',
                  'Độ dài',
                  'Bit',
                  'DEC',
                  'BIN',
                  'ASCII',
                  'Giao dịch',
                  'Clock TB',
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matches.slice(current * 100, current * 100 + 100).map(({ w, id }) => (
                <tr key={id} onClick={() => focus(w)}>
                  <td>{id}</td>
                  <td>{seconds(w.at / r.rate)}</td>
                  <td>
                    <button
                      className="bare cyan"
                      aria-label={w.event ? w.info : '0x' + hex(w.value) + ' · ' + w.info}
                    >
                      {w.event ? w.info : '0x' + hex(w.value) + ' · ' + w.info}
                    </button>
                  </td>
                  <td>
                    {w.miso !== undefined ? (
                      <span className="green">MISO 0x{hex(w.miso)}</span>
                    ) : (
                      w.direction || '—'
                    )}
                  </td>
                  <td className={w.error ? 'danger' : 'muted'}>{w.error ? '! ' + w.error : '—'}</td>
                  <td>{w.at}</td>
                  <td>{w.end}</td>
                  <td>{seconds((w.end - w.at) / r.rate)}</td>
                  <td>{w.bits}</td>
                  <td>{w.event ? '—' : w.value}</td>
                  <td>{w.event ? '—' : w.value.toString(2).padStart(w.bits, '0')}</td>
                  <td>{w.event ? '—' : ascii(w.value)}</td>
                  <td>{w.transaction ?? '—'}</td>
                  <td>{w.clock ? format(w.clock, 'Hz') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!matches.length && <p className="p-4">Không có kết quả phù hợp.</p>}
          {total > 1 && (
            <div className="pager">
              <button disabled={!current} onClick={() => go(current - 1)}>
                Trước
              </button>{' '}
              {current + 1}/{total}{' '}
              <button disabled={current === total - 1} onClick={() => go(current + 1)}>
                Sau
              </button>
            </div>
          )}
        </div>
      ) : tab === 1 ? (
        <div className="p-4">
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <button onClick={() => mode(!asHex)}>{asHex ? 'HEX' : 'ASCII'}</button>
            <button
              onClick={() =>
                (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
                  .then(() => note('Đã chép'))
                  .catch(() => note('Không thể sao chép'))
              }
            >
              <Copy />
              Sao chép
            </button>
            <button onClick={() => download('terminal.txt', new Blob([text]))}>
              <Download />
              Xuất log
            </button>
            {copied}
          </div>
          <pre className="terminal">
            {search && pos >= 0 ? (
              <>
                {text.slice(0, pos)}
                <mark>{text.slice(pos, pos + search.length)}</mark>
                {text.slice(pos + search.length)}
              </>
            ) : (
              text
            )}
          </pre>
          {search && pos === -1 && <p>Không tìm thấy chuỗi.</p>}
        </div>
      ) : (
        <pre className="terminal">{logs.join('\n')}</pre>
      )}
    </section>
  )
}
export function Export({
  session,
  result,
  close,
  channel,
}: {
  session: Session
  result?: Analysis
  close: () => void
  channel: number
}) {
  const [msg, note] = useState('')
  const { record: r } = session
  function file(name: string, make: () => Blob) {
    try {
      download(name, make())
      note('')
    } catch (e) {
      note(errorText(e))
    }
  }
  return (
    <Modal title="Xuất dữ liệu" close={close}>
      <p>Tệp thô dùng bit gốc. Bảng giải mã và phép đo dùng cấu hình đang xem.</p>
      <button onClick={() => file('samples.csv', () => exportCsv(r))}>Xuất CSV</button>
      <button onClick={() => file('samples.bin', () => new Blob([r.data as Uint8Array<ArrayBuffer>]))}>
        Nhị phân · BIN
      </button>
      <button
        disabled={!result}
        onClick={() =>
          file(
            'decoded.csv',
            () =>
              new Blob([
                Papa.unparse(
                  {
                    fields: [
                      'index',
                      'time_s',
                      'start',
                      'end_exclusive',
                      'transaction',
                      'direction',
                      'value',
                      'miso',
                      'bits',
                      'clock_hz',
                      'info',
                      'error',
                    ],
                    data: result!.words.map((w, i) => [
                      i,
                      w.at / r.rate,
                      w.at,
                      w.end,
                      w.transaction,
                      w.direction,
                      w.event ? '' : w.value,
                      w.miso,
                      w.bits,
                      w.clock,
                      w.info,
                      w.error,
                    ]),
                  },
                  { escapeFormulae: true },
                ),
              ]),
          )
        }
      >
        CSV giải mã {session.settings.config.proto}
      </button>
      <button
        disabled={!result}
        onClick={() =>
          file(
            'measure.txt',
            () =>
              new Blob([
                r.name +
                  ' · CH' +
                  channel +
                  ' · ' +
                  r.rate +
                  ' Hz\n' +
                  Object.entries(labels(result!.metrics))
                    .map((pair) => pair.join(' = '))
                    .join('\n'),
              ]),
          )
        }
      >
        Báo cáo đo CH{channel}
      </button>
      <button onClick={() => file('session.xax', () => serialize(session))}>Phiên nhị phân · XAX</button>
      <button onClick={() => file('session.json', () => serialize(session, true))}>
        Phiên JSON · ≤ 100.000 mẫu
      </button>
      {msg && (
        <p role="alert" className="danger">
          {msg}
        </p>
      )}
    </Modal>
  )
}
