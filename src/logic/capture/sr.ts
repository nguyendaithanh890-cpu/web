import { capacity, capture, check } from './model'
const table = Uint32Array.from({ length: 256 }, (_, v) => {
  for (let i = 0; i < 8; i++) v = (v >>> 1) ^ (v & 1 ? 0xedb88320 : 0)
  return v
})
export function crc(data: Uint8Array) {
  let x = -1
  for (let i = 0; i < data.length; i++) x = table[(x ^ data[i]) & 255] ^ (x >>> 8)
  return ~x >>> 0
}
export function sampleRate(text: string) {
  const m = /^(\d+(?:\.\d+)?)\s*([kmg]?)\s*(?:hz|s\/s)$/i.exec(text)
  check(m, 'Không đọc được samplerate: ' + text)
  return Number(m[1]) * 1000 ** ['', 'k', 'm', 'g'].indexOf(m[2].toLowerCase())
}
// Restrict ZIP input to a single logic device. Check central directory before inflation,
// then independently limit the actual stream and verify each CRC.
export async function sr(buffer: ArrayBuffer, name: string, limit: number, order = '') {
  const dv = new DataView(buffer),
    text = new TextDecoder('utf8', { fatal: true })
  const u = (i: number) => dv.getUint32(i, true),
    h = (i: number) => dv.getUint16(i, true)
  const end = buffer.byteLength - 22
  check(
    end >= 0 && u(end) === 0x06054b50 && !h(end + 20) && !u(end + 4),
    'Cần ZIP chuẩn không phân đĩa, không chú thích.',
  )
  let p = u(end + 16),
    sum = 0
  const count = h(end + 10)
  check(count > 2 && count <= 512 && p + u(end + 12) === end, 'Số mục hoặc thư mục ZIP không hợp lệ.')
  const entries = new Map<string, { size: number; read: () => Promise<Uint8Array> }>()
  for (let i = 0; i < count; i++) {
    check(p + 46 <= end && u(p) === 0x02014b50 && !(h(p + 8) & 1), 'Mục ZIP bị lỗi hoặc mã hóa.')
    const method = h(p + 10),
      checksum = u(p + 16),
      compressed = u(p + 20),
      size = u(p + 24),
      len = h(p + 28),
      local = u(p + 42)
    const key = text.decode(new Uint8Array(buffer, p + 46, len))
    check(
      !entries.has(key) && /^(metadata|version|logic-1(?:-[1-9]\d*)?)$/.test(key),
      'Mục .sr không hỗ trợ: ' + key.slice(0, 64),
    )
    check(
      (method === 0 || method === 8) &&
        u(local) === 0x04034b50 &&
        h(local + 8) === method &&
        text.decode(new Uint8Array(buffer, local + 30, h(local + 26))) === key,
      'Sai header ZIP.',
    )
    const offset = local + 30 + h(local + 26) + h(local + 28)
    check(offset + compressed <= u(end + 16) && size > 0, 'Kích thước ZIP không hợp lệ.')
    if (key.startsWith('logic')) capacity((sum += size), 1, limit)
    else check(size <= 65536, 'Metadata quá lớn.')
    entries.set(key, {
      size,
      read: async () => {
        const bytes = new Uint8Array(buffer, offset, compressed)
        let result: Uint8Array = bytes
        if (method === 8) {
          const reader = new Blob([bytes])
            .stream()
            .pipeThrough(new DecompressionStream('deflate-raw'))
            .getReader()
          result = new Uint8Array(size)
          let n = 0
          try {
            for (;;) {
              const chunk = await reader.read()
              if (chunk.done) break
              check(n + chunk.value.length <= size, 'Giải nén vượt giới hạn.')
              result.set(chunk.value, n)
              n += chunk.value.length
            }
          } finally {
            await reader.cancel()
          }
          check(n === size, 'Dữ liệu nén bị thiếu.')
        }
        check(result.length === size && crc(result) === checksum, 'Lỗi CRC hoặc kích thước ' + key)
        return result
      },
    })
    p += 46 + len + h(p + 30) + h(p + 32)
  }
  check(p === end && entries.has('version') && entries.has('metadata'), 'Thiếu metadata hoặc version.')
  const version = text.decode(await entries.get('version')!.read()).trim()
  check(version === '2' || version === '1', 'Chỉ hỗ trợ sigrok v1/v2, nhận ' + version.slice(0, 16))
  const meta = text.decode(await entries.get('metadata')!.read())
  check(
    meta.match(/^\[device .+\]/gm)?.length === 1 && meta.includes('[device 1]'),
    'Cần đúng một thiết bị logic.',
  )
  const fields = new Map(
    meta
      .split('[device 1]')[1]
      .split('[')[0]
      .split(/\r?\n/)
      .map((row) => row.split('=').map((x) => x.trim()) as [string, string]),
  )
  check(
    fields.get('capturefile') === 'logic-1' && ['1', '2'].includes(fields.get('unitsize') || ''),
    'Cần logic-1, unitsize 1 hoặc 2.',
  )
  const channels = Number(fields.get('total probes')),
    rate = sampleRate(fields.get('samplerate') || '')
  const stride = Number(fields.get('unitsize'))
  check(
    Number.isInteger(channels) && channels > 0 && channels <= stride * 8 && sum % stride === 0,
    'Sai số kênh hoặc unitsize.',
  )
  const map = order
    ? order.split(',').map((x) => Number(x))
    : Array.from({ length: channels }, (_, i) => i + 1)
  check(
    map.length <= 8 &&
      new Set(map).size === map.length &&
      map.every((n) => Number.isInteger(n) && n > 0 && n <= channels),
    'Chọn tối đa 8 probe (ví dụ 1,2,3 cho file 16 kênh).',
  )
  const data = new Uint8Array(sum)
  let at = 0
  for (let i = 1; i <= count - 2; i++) {
    const entry = entries.get(count === 3 && entries.has('logic-1') ? 'logic-1' : 'logic-1-' + i)
    check(entry, 'Thiếu chunk logic-1-' + i)
    data.set(await entry.read(), at)
    at += entry.size
  }
  if (order || stride > 1)
    for (let i = 0; i < sum; i += stride) {
      let out = 0
      for (let j = 0; j < map.length; j++) {
        const bit = map[j] - 1
        out |= ((data[i + (bit >> 3)] >> (bit % 8)) & 1) << j
      }
      data[i / stride] = out
    }
  return capture(
    stride === 1 ? data : data.slice(0, sum / stride),
    rate,
    name,
    'IMPORTED_FILE',
    map.map((i) => fields.get('probe' + i) || ''),
    map.length,
  )
}
