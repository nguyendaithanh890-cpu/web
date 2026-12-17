import { useEffect, useRef, useState } from 'react'
import { FileUp } from 'lucide-react'
import { Modal } from '../../ui'
import { defaults } from '../capture/files'
import { presets, seconds, size } from '../capture/model'
import { type Session } from '../capture/session'
export function Rate({ value, change }: { value: number; change: (n: number) => void }) {
  return (
    <label>
      Tốc độ lấy mẫu (Hz)
      <input type="number" list="rates" value={value} onChange={(e) => change(+e.target.value)} />
      <datalist id="rates">
        {presets.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </datalist>
    </label>
  )
}
export function Import({ apply, close }: { apply: (s: Session) => void; close: () => void }) {
  const [o, set] = useState(defaults),
    [file, pick] = useState<File>()
  const job = useRef<Worker | null>(null),
    preview = useRef<Session | null>(null)
  const [msg, note] = useState(''),
    [busy, wait] = useState(false)
  function cancel() {
    job.current?.terminate()
    job.current = null
    preview.current = null
    wait(false)
    note('')
  }
  useEffect(
    () => () => {
      job.current?.terminate()
      job.current = null
    },
    [],
  )
  function choose(f?: File) {
    if (f) {
      cancel()
      pick(f)
    }
  }
  function parse() {
    if (!file) return
    cancel()
    wait(true)
    const worker = new Worker(new URL('../capture/files.worker.ts', import.meta.url), { type: 'module' })
    job.current = worker
    const finish = (error: string, session?: Session) => {
      if (job.current !== worker) return
      cancel()
      preview.current = session || null
      note(error || 'Đã đọc')
    }
    worker.onmessage = (e) => finish(e.data.error, e.data.session)
    worker.onerror = (e) => finish(e.message || 'Lỗi đọc tệp')
    worker.postMessage({ file, options: o })
  }
  const r = preview.current?.record
  const fmt = o.format === 'auto' ? file?.name.split('.').at(-1)?.toLowerCase() : o.format
  return (
    <Modal title="Nhập bản ghi" close={close}>
      <label
        className="dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          choose(e.dataTransfer.files[0])
        }}
      >
        <FileUp />
        {file ? file.name + ' · ' + size(file.size) : 'Kéo tệp vào đây hoặc nhấn để chọn'}
        <input type="file" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />
      </label>
      <fieldset className="fields" onChangeCapture={cancel}>
        <label>
          Định dạng
          <select value={o.format} onChange={(e) => set({ ...o, format: e.target.value })}>
            {['auto', 'csv', 'bin', 'sr', 'vcd', 'xax', 'json'].map((v) => (
              <option key={v} value={v}>
                {v === 'auto' ? 'Tự nhận diện' : v.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          Giới hạn (MiB)
          <input
            type="number"
            min={1}
            max={256}
            value={o.limit}
            onChange={(e) => set({ ...o, limit: +e.target.value })}
          />
        </label>
        {['csv', 'raw', 'bin', 'vcd'].includes(fmt || '') && (
          <Rate value={o.rate} change={(rate) => set({ ...o, rate })} />
        )}
        {['raw', 'bin'].includes(fmt || '') && (
          <label>
            Thứ tự bit
            <select value={+o.reverse} onChange={(e) => set({ ...o, reverse: !!+e.target.value })}>
              <option value={0}>CH0 = LSB</option>
              <option value={1}>CH0 = MSB</option>
            </select>
          </label>
        )}
        {fmt === 'csv' && (
          <>
            <label>
              Phân cách
              <select value={o.delimiter} onChange={(e) => set({ ...o, delimiter: e.target.value })}>
                <option value=",">Dấu phẩy</option>
                <option value=";">Chấm phẩy</option>
                <option value={'\t'}>Tab</option>
              </select>
            </label>
            <label>
              Thời gian
              <select value={o.time} onChange={(e) => set({ ...o, time: e.target.value })}>
                <option value="auto">Theo tiêu đề</option>
                <option value="first">Cột đầu</option>
                <option value="none">Không có</option>
              </select>
            </label>
            <label>
              Đơn vị thời gian
              <select value={o.unit} onChange={(e) => set({ ...o, unit: +e.target.value })}>
                {['s', 'ms', 'µs', 'ns'].map((s, i) => (
                  <option key={s} value={10 ** (-3 * i)}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="wide">
              <span>
                <input
                  type="checkbox"
                  checked={o.events}
                  onChange={(e) => set({ ...o, events: e.target.checked })}
                />{' '}
                CSV sự kiện · giữ mức giữa các mốc theo tốc độ đã chọn
              </span>
            </label>
          </>
        )}
        {(fmt === 'sr' || fmt === 'csv') && (
          <label className="wide">
            Cột hoặc probe theo CH0 → CH7, từ 1
            <input
              placeholder="Trống để giữ thứ tự, ví dụ 2,1"
              value={o.order}
              onChange={(e) => set({ ...o, order: e.target.value })}
            />
          </label>
        )}
      </fieldset>
      {fmt === 'vcd' && (
        <p>
          VCD nhị phân scalar. Giữ mức giữa các sự kiện theo tốc độ đã chọn, tính cả mẫu tại mốc cuối.
        </p>
      )}
      {busy ? (
        <>
          <progress aria-label="Đang đọc" />
          <button onClick={cancel}>Hủy nhập</button>
        </>
      ) : r ? (
        <>
          <div className="result">
            {r.count} kênh · {r.rate} Hz · {r.data.length} mẫu · {seconds(r.data.length / r.rate)}
            <p>
              {r.lines
                .slice(0, r.count)
                .map((c) => 'CH' + c.index + ' ' + c.name)
                .join(' · ')}
            </p>
            <div className="break-all mt-3">
              {[...r.data.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join(' ')}
            </div>
          </div>
          <p>Mở bản ghi này sẽ thay nội dung đang xem. Phiên đã lưu vẫn được giữ.</p>
          <button className="primary" onClick={() => apply(preview.current!)}>
            Mở bản ghi
          </button>
        </>
      ) : (
        <>
          {msg && (
            <p role="alert" className="danger">
              {msg}
            </p>
          )}
          <button disabled={!file} className="primary" onClick={parse}>
            Xem trước
          </button>
        </>
      )}
    </Modal>
  )
}
