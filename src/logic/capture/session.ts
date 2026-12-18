import { createStore, promisifyRequest, get, keys } from 'idb-keyval'
import { newId } from '../../inventory/data'
import { capacity, check, sources, type Capture, type View, mib } from './model'
import { initialTrigger, detector, type Trigger } from './trigger'
import { crc } from './sr'
import { defaultConfig, protocols, type Config } from '../decode/types'
export type Settings = {
  config: Config
  trigger: Trigger
  view: View
  a: number
  b: number
  markers: number[]
  notes: string
}
export type Session = { version: 1; record: Capture; settings: Settings }
export function fresh(record: Capture, config = structuredClone(defaultConfig)): Session {
  const n = record.data.length
  return {
    version: 1,
    record,
    settings: {
      config,
      trigger: initialTrigger,
      view: { start: 0, span: n },
      a: Math.floor(n * 0.25),
      b: Math.floor(n * 0.75),
      markers: [],
      notes: '',
    },
  }
}
function matchesSchema(actual: unknown, shape: unknown): boolean {
  if (shape === null) return actual === null
  if (typeof shape === 'object')
    return (
      !!actual &&
      typeof actual === 'object' &&
      Object.entries(shape).every(([key, v]) =>
        matchesSchema((actual as Record<string, unknown>)[key], v),
      )
    )
  return typeof shape === typeof actual && (typeof actual !== 'number' || Number.isFinite(actual))
}
export function validate(session: Session, limit = 256) {
  check(session.version === 1, 'Phiên bản XAX chưa hỗ trợ.')
  const { record: r, settings: s } = session
  check(r.data instanceof Uint8Array, 'Dữ liệu phiên phải là mẫu 8 bit.')
  const n = capacity(r.data.length, r.rate, limit)
  const bad = 'Cấu hình phiên bị hỏng.'
  check(
    sources.includes(r.source) &&
      typeof r.id === 'string' &&
      !!r.id &&
      (r.replay === undefined || typeof r.replay === 'boolean') &&
      typeof r.name === 'string' &&
      r.name.length <= 256 &&
      Number.isFinite(r.created) &&
      typeof r.incomplete === 'boolean' &&
      Number.isInteger(r.count) &&
      r.count >= 1 &&
      r.count <= 8,
    bad,
  )
  check(
    Array.isArray(r.lines) &&
      r.lines.length === 8 &&
      new Set(r.lines.map((c) => c.index)).size === 8 &&
      r.lines.every(
        (c) =>
          Number.isInteger(c.index) &&
          c.index >= 0 &&
          c.index < 8 &&
          typeof c.name === 'string' &&
          c.name.length <= 128 &&
          typeof c.enabled === 'boolean' &&
          typeof c.inverted === 'boolean' &&
          /^#[\da-f]{6}$/i.test(c.color),
      ),
    bad,
  )
  check(
    matchesSchema(s, fresh(r).settings) &&
      protocols.includes(s.config.proto) &&
      s.notes.length <= 10000 &&
      Array.isArray(s.markers) &&
      s.markers.length <= 128,
    bad,
  )
  detector(s.trigger)
  const { uart: u, spi: p, i2c: i } = s.config
  check(
    [5, 6, 7, 8, 9].includes(u.bits) &&
      [1, 1.5, 2].includes(u.stop) &&
      ['none', 'even', 'odd'].includes(u.parity) &&
      u.baud > 0 &&
      u.baud <= 1e9 &&
      Number.isInteger(p.bits) &&
      p.bits >= 4 &&
      p.bits <= 32 &&
      [0, 1, 2, 3].includes(p.mode) &&
      [u.tx, u.rx, p.miso, p.cs].every((n) => Number.isInteger(n) && n >= -1 && n < 8) &&
      [p.sck, p.mosi, i.sda, i.scl].every((n) => Number.isInteger(n) && n >= 0 && n < 8),
    bad,
  )
  check(r.lines.some((c) => c.enabled) && r.lines.every((c) => c.index < r.count || !c.enabled), bad)
  check(
    Number.isSafeInteger(s.view.span) &&
      s.view.span >= 1 &&
      s.view.start + s.view.span <= n &&
      [s.a, s.b, s.view.start, ...s.markers].every((v) => Number.isInteger(v) && v >= 0 && v < n),
    bad,
  )
  return session
}
export function serialize(session: Session, json = false) {
  const { record, settings, version } = validate(session)
  const { data, ...meta } = record
  const header = { version, record: meta, settings, length: data.length, crc: crc(data) }
  if (json) {
    check(data.length <= 100000, 'JSON tối đa 100.000 mẫu. Hãy dùng .xax.')
    return new Blob([JSON.stringify({ ...header, data: [...data] })], { type: 'application/json' })
  }
  const head = new TextEncoder().encode(JSON.stringify(header))
  const prefix = new DataView(new ArrayBuffer(12))
  prefix.setUint32(0, 0x58415831)
  prefix.setUint32(4, head.length)
  prefix.setUint32(8, crc(head))
  return new Blob([prefix.buffer, head, data as Uint8Array<ArrayBuffer>])
}
export function deserialize(buffer: ArrayBuffer, json = false, limit = 128): Session {
  const text = new TextDecoder('utf8', { fatal: true })
  let offset = 0
  if (json) check(buffer.byteLength <= mib, 'JSON quá lớn.')
  else {
    const v = new DataView(buffer)
    check(buffer.byteLength >= 12 && v.getUint32(0) === 0x58415831, 'Thiếu XAX1.')
    offset = 12 + v.getUint32(4)
    check(
      offset <= buffer.byteLength &&
        offset <= 256 * 1024 &&
        crc(new Uint8Array(buffer, 12, offset - 12)) === v.getUint32(8),
      'Sai header XAX.',
    )
  }
  const h = JSON.parse(text.decode(json ? buffer : new Uint8Array(buffer, 12, offset - 12)))
  check(h.version === 1, 'Phiên bản XAX chưa hỗ trợ.')
  capacity(h.length, h.record.rate, limit)
  if (json)
    check(
      Array.isArray(h.data) &&
        h.data.length <= 100000 &&
        h.data.every((n: number) => Number.isInteger(n) && n >= 0 && n <= 255),
      'Mẫu JSON không hợp lệ.',
    )
  const data = json ? Uint8Array.from(h.data as number[]) : new Uint8Array(buffer, offset)
  check(data.length === h.length && crc(data) === h.crc, 'Dữ liệu XAX hỏng hoặc sai CRC.')
  return validate(
    { version: 1, record: { ...h.record, id: newId(), data, replay: true }, settings: h.settings },
    limit,
  )
}
// Separate store, no upgrade transaction on the M01 database.
const storeV1 = createStore('xax-captures-v1', 'sessions')
export type Summary = Pick<Capture, 'id' | 'name' | 'created' | 'source' | 'rate'> & { bytes: number }
async function commitSession(id: string, expected: Summary | undefined, session?: Session) {
  if (session) validate(session)
  await storeV1('readwrite', (store) => {
    const done = promisifyRequest(store.transaction)
    const read = store.get('info:' + id)
    let conflict = false
    read.onsuccess = () => {
      if (JSON.stringify(read.result) !== JSON.stringify(expected)) {
        conflict = true
        store.transaction.abort()
        return
      }
      if (session) {
        const { name, created, source, rate, data } = session.record
        store.put({ id, name, created, source, rate, bytes: data.length }, 'info:' + id)
        store.put(session, 'data:' + id)
      } else {
        store.delete('info:' + id)
        store.delete('data:' + id)
      }
    }
    return done.catch((error) => {
      if (conflict) throw Error('Phiên đã thay đổi. Đóng và mở lại danh sách phiên.')
      throw error
    })
  })
}
export function saveSession(s: Session, expected?: Summary) {
  return commitSession(s.record.id, expected, s)
}
export function removeSession(expected: Summary) {
  return commitSession(expected.id, expected)
}
export async function sessions() {
  const store = storeV1
  return (
    await Promise.all(
      (await keys<string>(store))
        .filter((k) => k.startsWith('info:'))
        .map((k) => get<Summary>(k, store)),
    )
  ).filter((s): s is Summary => {
    if (!s) return false
    check(
      typeof s.name === 'string' &&
        typeof s.id === 'string' &&
        sources.includes(s.source) &&
        Number.isSafeInteger(s.bytes) &&
        s.bytes > 0 &&
        Number.isFinite(s.created),
      'Thông tin phiên không hợp lệ.',
    )
    return true
  })
}
export async function loadSession(id: string) {
  const s = await get<Session>('data:' + id, storeV1)
  check(s, 'Phiên không còn tồn tại.')
  check(s.record.id === id, 'Mã phiên không khớp.')
  return validate(s)
}
