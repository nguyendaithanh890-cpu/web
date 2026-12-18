import { capacity, capture, check, mib, type Capture } from './model'
import { sampleRate, sr } from './sr'
import { deserialize, fresh } from './session'
import { vcd } from './vcd'
import Papa from 'papaparse'
export const defaults = {
  format: 'auto',
  rate: 1e6,
  delimiter: ',',
  time: 'auto',
  unit: 1,
  reverse: false,
  events: false,
  order: '',
  limit: 64,
}
export type Options = typeof defaults
export function raw(bytes: Uint8Array, name: string, o: Options) {
  capacity(bytes.length, o.rate, o.limit)
  if (o.reverse) {
    bytes = bytes.slice()
    for (let i = 0; i < bytes.length; i++) {
      let b = bytes[i]
      b = ((b & 85) << 1) | ((b >> 1) & 85)
      b = ((b & 51) << 2) | ((b >> 2) & 51)
      bytes[i] = (b << 4) | (b >> 4)
    }
  }
  return capture(bytes, o.rate, name, 'IMPORTED_FILE')
}
export function csv(text: string, name: string, o: Options) {
  check(text.length <= 64 * mib, 'CSV tối đa 64 MiB.')
  capacity(1, 1, o.limit)
  let data = new Uint8Array(Math.min(o.limit * mib, Math.max(1024, Math.floor(text.length / 2) + 1)))
  let unit = o.unit,
    rate = o.rate,
    n = 0,
    columns = 0,
    ts = -1,
    index = -1,
    first = 0,
    prev = 0,
    width = 0
  let names: string[] = [],
    map: number[] = [],
    labels: string[] = []
  let lineNo = 0,
    offset = 0
  while (offset < text.length) {
    let end = text.indexOf('\n', offset)
    if (end < 0) end = text.length
    lineNo++
    check(end - offset <= 8192, 'Dòng quá dài: ' + lineNo)
    const line = text.slice(offset, end).trim()
    offset = end + 1
    if (!line) continue
    if (
      line.startsWith('#') ||
      (line.startsWith(';') && (o.delimiter !== ';' || /^;\s+[a-z]/i.test(line)))
    ) {
      const meta = /^;\s*Samplerate:\s*(.+)$/i.exec(line)
      if (meta) rate = sampleRate(meta[1])
      const list = /^;\s*Channels .*?:\s*(.+)$/i.exec(line)
      if (list) labels = list[1].split(',').map((s) => s.trim())
      continue
    }
    const error = 'Dòng ' + lineNo + ': '
    const parsed = line.includes('"') ? Papa.parse<string[]>(line, { delimiter: o.delimiter }) : null
    check(!parsed?.errors.length, error + 'sai dấu nháy.')
    const row = (parsed ? parsed.data[0] : line.split(o.delimiter)).map((s) => s.trim())
    if (!columns) {
      columns = row.length
      const header = row.some((x) => /[a-z_]/i.test(x) && !Number.isFinite(Number(x)))
      if (header) index = row.findIndex((x) => /^sample$/i.test(x))
      ts =
        o.time === 'first'
          ? 0
          : o.time === 'none'
            ? -1
            : header
              ? row.findIndex((x) =>
                  /^(time|timestamp|seconds|milliseconds|microseconds|nanoseconds)(\b|_)/i.test(x),
                )
              : -1
      if (ts === index) index = -1
      if (ts >= 0 && header && o.time === 'auto' && unit === 1) {
        const suffix = row[ts].toLowerCase()
        if (/milliseconds|_ms/.test(suffix)) unit = 1e-3
        if (/microseconds|_us/.test(suffix)) unit = 1e-6
        if (/nanoseconds|_ns/.test(suffix)) unit = 1e-9
      }
      const ids = row.map((_, i) => i).filter((i) => i !== ts && i !== index)
      map = o.order ? o.order.split(',').map((v) => Number(v) - 1) : ids
      check(
        map.length >= 1 &&
          map.length <= 8 &&
          new Set(map).size === map.length &&
          map.every((i) => ids.includes(i)),
        'Chọn 1–8 cột kênh khác nhau, đánh số từ 1.',
      )
      const native = index === 0 && row[1] === 'time_s'
      names = map.map((i, j) => {
        if (!header) return labels[j] || 'CH' + j
        const prefix = 'D' + (i - 2) + ' '
        return native && row[i].startsWith(prefix) ? row[i].slice(prefix.length) : row[i]
      })
      check(
        names.every((n) => n.length <= 128),
        'Tên kênh quá dài.',
      )
      if (header) continue
    }
    check(row.length === columns, error + 'sai số cột.')
    let mask = 0
    for (let ch = 0; ch < map.length; ch++) {
      const v = row[map[ch]]
      check(v === '0' || v === '1', error + 'cột ' + (map[ch] + 1) + ' phải là 0 hoặc 1.')
      mask |= Number(v) << ch
    }
    if (index >= 0)
      check(row[index] !== '' && Number(row[index]) === n, error + 'sample index phải liên tiếp từ 0.')
    let target = n
    if (ts >= 0) {
      const stamp = Number(row[ts]) * unit
      check(
        row[ts] !== '' && Number.isFinite(stamp) && (!n || stamp > prev),
        error + 'timestamp trùng hoặc giảm.',
      )
      if (!n) first = stamp
      else if (o.events) {
        target = Math.round((stamp - first) * rate)
        check(
          target >= n && Math.abs((stamp - first) * rate - target) < 0.01,
          error + 'thời điểm lệch lưới mẫu.',
        )
      } else {
        if (n === 1) {
          width = stamp - first
          rate = 1 / width
        }
        check(
          Math.abs((stamp - first) / width - n) < 0.01,
          error + 'timestamp không đều. Kiểm tra đơn vị hoặc chọn chế độ sự kiện.',
        )
      }
      prev = stamp
    }
    capacity(target + 1, rate, o.limit)
    if (target >= data.length) {
      const more = new Uint8Array(Math.min(o.limit * mib, Math.max(target + 1, data.length * 2)))
      more.set(data)
      data = more
    }
    if (target > n) data.fill(data[n - 1], n, target)
    data[target] = mask
    n = target + 1
  }
  check(n, 'CSV không có dữ liệu.')
  return capture(data.slice(0, n), rate, name, 'IMPORTED_FILE', names, names.length)
}
export async function parseFile(file: File, o: Options) {
  capacity(1, 1, o.limit)
  const type = o.format === 'auto' ? file.name.split('.').at(-1)?.toLowerCase() : o.format
  check(['sr', 'csv', 'bin', 'raw', 'vcd', 'xax', 'json'].includes(type || ''), 'Chọn định dạng tệp.')
  check(file.size > 0 && file.size <= Math.min(257, o.limit + 1) * mib, 'Tệp rỗng hoặc vượt giới hạn.')
  if (type === 'vcd') {
    check(file.size <= 16 * mib, 'VCD tối đa 16 MiB.')
    return fresh(vcd(await file.text(), file.name, o.rate, o.limit))
  }
  if (type === 'csv') {
    check(file.size <= 64 * mib, 'CSV tối đa 64 MiB.')
    return fresh(csv(await file.text(), file.name, o))
  }
  const buffer = await file.arrayBuffer()
  if (type === 'xax' || type === 'json') return deserialize(buffer, type === 'json', o.limit)
  return fresh(
    type === 'sr'
      ? await sr(buffer, file.name, o.limit, o.order)
      : raw(new Uint8Array(buffer), file.name, o),
  )
}
export function exportCsv(r: Capture) {
  check(r.data.length <= 2e6, 'CSV tối đa 2 triệu mẫu. Dùng .bin hoặc .xax cho bản ghi lớn.')
  const names = r.lines
    .slice()
    .sort((a, b) => a.index - b.index)
    .slice(0, r.count)
    .map((c) => 'D' + c.index + ' ' + c.name)
  const rows = [Papa.unparse([['sample', 'time_s', ...names]]) + '\r\n']
  const suffix = Array.from(
    { length: 256 },
    (_, b) => names.map((_, i) => ',' + ((b >> i) & 1)).join('') + '\r\n',
  )
  let block = ''
  for (let i = 0; i < r.data.length; i++) {
    block += i + ',' + i / r.rate + suffix[r.data[i]]
    if (i % 8192 === 8191) {
      rows.push(block)
      block = ''
    }
  }
  return new Blob([...rows, block], { type: 'text/csv' })
}
