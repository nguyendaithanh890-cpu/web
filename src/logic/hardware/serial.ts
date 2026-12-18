import { crc } from '../capture/sr'
import { check } from '../capture/model'
export type PortOptions = {
  baudRate: number
  dataBits: number
  stopBits: number
  parity: string
  flowControl: string
}
export interface Port {
  open(options: PortOptions): Promise<void>
  readable: ReadableStream<Uint8Array> | null
  writable: WritableStream<Uint8Array> | null
  close(): Promise<void>
}
export function serialApi() {
  return (navigator as Navigator & { serial?: { requestPort(): Promise<Port> } }).serial
}
export class SerialLink {
  private reader?: ReadableStreamDefaultReader<Uint8Array>
  private writing?: Promise<void>
  private closing?: Promise<void>
  private open = false
  private opening?: Promise<void>
  constructor(private port: Port) {}
  async connect(options: PortOptions) {
    check(!this.open && !this.opening && !this.closing, 'Cổng đang mở hoặc đã đóng.')
    check(Number.isSafeInteger(options.baudRate) && options.baudRate > 0, 'Baud không hợp lệ.')
    try {
      this.opening = this.port.open(options)
      await this.opening
      this.open = true
    } finally {
      this.opening = undefined
    }
  }
  async read(receive: (bytes: Uint8Array) => void) {
    check(this.open && !this.reader && this.port.readable, 'Không có luồng đọc.')
    const reader = (this.reader = this.port.readable.getReader())
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) {
          check(this.closing, 'Thiết bị đã ngắt.')
          break
        }
        receive(value)
      }
    } finally {
      reader.releaseLock()
      this.reader = undefined
    }
  }
  async send(text: string) {
    check(
      this.open && !this.closing && !this.writing && this.port.writable,
      'Cổng bận hoặc không thể ghi.',
    )
    const writer = this.port.writable.getWriter()
    try {
      await (this.writing = writer.write(new TextEncoder().encode(text)))
    } finally {
      this.writing = undefined
      writer.releaseLock()
    }
  }
  close() {
    if (!this.closing)
      this.closing = Promise.resolve().then(async () => {
        await this.opening?.catch(() => {})
        if (!this.open) return
        await this.reader?.cancel().catch(() => {})
        await this.writing?.catch(() => {})
        await this.port.close()
        this.open = false
      })
    return this.closing
  }
}
export type Packet = { data: Uint8Array; rate: number; sequence: number; gap: boolean }
export class Parser {
  private tail = new Uint8Array()
  private next?: number
  errors = 0
  get pending() {
    return this.tail.length
  }
  push(chunk: Uint8Array) {
    const bytes = new Uint8Array(this.tail.length + chunk.length)
    bytes.set(this.tail)
    bytes.set(chunk, this.tail.length)
    const v = new DataView(bytes.buffer),
      out: Packet[] = []
    let p = 0
    while (p + 2 <= bytes.length) {
      if (bytes[p] !== 0x58 || bytes[p + 1] !== 0x41) {
        p++
        continue
      }
      if (p + 19 > bytes.length) break
      const length = v.getUint16(p + 8, true),
        rate = v.getUint32(p + 10, true)
      // Header CRC prevents waiting for a bogus length after corruption.
      if (
        bytes[p + 2] !== 1 ||
        bytes[p + 3] !== 1 ||
        bytes[p + 14] !== 8 ||
        !length ||
        length > 4096 ||
        !rate ||
        rate > 1e9 ||
        crc(bytes.subarray(p, p + 15)) !== v.getUint32(p + 15, true)
      ) {
        p++
        this.errors++
        continue
      }
      const end = p + 19 + length
      if (end + 4 > bytes.length) break
      const data = bytes.subarray(p + 19, end)
      if (crc(data) !== v.getUint32(end, true)) {
        this.errors++
        p++
        continue
      }
      const sequence = v.getUint32(p + 4, true)
      out.push({ data, rate, sequence, gap: this.next !== undefined && sequence !== this.next })
      this.next = (sequence + 1) >>> 0
      p = end + 4
    }
    this.tail = bytes.slice(p)
    return out
  }
}
