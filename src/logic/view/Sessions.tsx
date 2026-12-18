import { useEffect, useState } from 'react'
import { Copy, Download, Trash2, Pencil } from 'lucide-react'
import { download, Modal } from '../../ui'
import {
  sessions,
  saveSession,
  removeSession,
  loadSession,
  serialize,
  type Session,
  type Summary,
} from '../capture/session'
import { errorText, size } from '../capture/model'
import { newId } from '../../inventory/data'
export function Sessions({
  session,
  saved,
  apply,
  close,
}: {
  session: Session
  saved: () => void
  apply: (s: Session) => void
  close: () => void
}) {
  const [list, show] = useState<Summary[]>([]),
    [sort, order] = useState('time'),
    [q, search] = useState('')
  const [msg, note] = useState(''),
    [quota, usage] = useState('')
  const [name, type] = useState(session.record.name),
    [busy, wait] = useState(false)
  useEffect(() => {
    sessions()
      .then(show)
      .catch((e) => note(errorText(e)))
    navigator.storage
      ?.estimate?.()
      .then((s) => usage(size(s.usage || 0) + ' trên ' + size(s.quota || 0)))
      .catch(() => {})
  }, [])
  async function action(op: () => Promise<void>) {
    wait(true)
    note('')
    try {
      await op()
      show(await sessions())
    } catch (e) {
      note(errorText(e))
    } finally {
      wait(false)
    }
  }
  return (
    <Modal title="Phiên đo" close={close}>
      <fieldset className="grid gap-4" disabled={busy}>
        <label>
          Tên phiên
          <input value={name} maxLength={160} onChange={(e) => type(e.target.value)} />
        </label>
        <button
          className="primary"
          disabled={!name.trim()}
          onClick={() =>
            action(async () => {
              await saveSession({
                ...session,
                record: { ...session.record, id: newId(), created: Date.now(), name: name.trim() },
              })
              saved()
              note('Đã lưu phiên mới.')
            })
          }
        >
          Lưu phiên mới
        </button>
        <p role="status">{msg}</p>
        <div className="fields">
          <input
            aria-label="Tìm phiên"
            placeholder="Tìm phiên…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select aria-label="Sắp xếp phiên" value={sort} onChange={(e) => order(e.target.value)}>
            <option value="time">Mới nhất</option>
            <option value="name">Tên</option>
            <option value="size">Dung lượng</option>
          </select>
        </div>
        {list
          .filter((i) => i.name.toLowerCase().includes(q.toLowerCase()))
          .sort((a, b) =>
            sort === 'time'
              ? b.created - a.created
              : sort === 'size'
                ? b.bytes - a.bytes
                : a.name.localeCompare(b.name),
          )
          .map((i) => (
            <div key={i.id} className="session-row">
              <b>{i.name}</b>
              <p>
                {new Date(i.created).toLocaleString('vi-VN')} · {i.source} · {i.bytes} B
              </p>
              <div className="flex gap-2">
                <button onClick={() => action(async () => apply(await loadSession(i.id)))}>
                  Mở phiên
                </button>
                <button
                  title="Đổi tên"
                  onClick={() =>
                    action(async () => {
                      const v = prompt('Tên mới', i.name)?.trim()
                      if (v) {
                        const s = await loadSession(i.id)
                        s.record.name = v.slice(0, 160)
                        await saveSession(s, i)
                      }
                    })
                  }
                >
                  <Pencil />
                </button>
                <button
                  title="Nhân bản"
                  onClick={() =>
                    action(async () => {
                      const s = await loadSession(i.id)
                      s.record = {
                        ...s.record,
                        name: i.name.slice(0, 150) + ' (bản sao)',
                        id: newId(),
                        created: Date.now(),
                      }
                      await saveSession(s)
                    })
                  }
                >
                  <Copy />
                </button>
                <button
                  title="Xuất phiên"
                  onClick={() =>
                    action(async () => download('capture.xax', serialize(await loadSession(i.id))))
                  }
                >
                  <Download />
                </button>
                <button
                  title="Xóa phiên"
                  onClick={() => {
                    if (confirm('Xóa phiên ' + i.name + '?')) void action(() => removeSession(i))
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            </div>
          ))}
        <p>
          {list.length} phiên · {size(list.reduce((n, i) => n + i.bytes, 0))} dữ liệu mẫu
        </p>
        {quota && <p>Dung lượng trang khi mở cửa sổ · {quota}</p>}
      </fieldset>
    </Modal>
  )
}
