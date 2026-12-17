import { capacity, capture, check, mib } from './model'
// Scalar, two-state VCD. Event times must lie on the selected sampling grid.
// Do not synthesize initial values or convert unknown/high impedance to LOW.
export function vcd(text: string, name: string, rate: number, limit: number) {
  check(text.length <= 16 * mib, 'VCD tối đa 16 MiB.')
  const parts = text.split(/\$enddefinitions\s+\$end/)
  check(parts.length === 2, 'Thiếu enddefinitions trong VCD.')
  const [head, body] = parts
  const scale = /\$timescale\s+(1|10|100)\s*(s|ms|us|ns|ps|fs)\s+\$end/.exec(head)
  check(scale, 'Thiếu timescale hợp lệ.')
  const unit = Number(scale[1]) * 10 ** (-3 * ['s', 'ms', 'us', 'ns', 'ps', 'fs'].indexOf(scale[2]))
  const ids = new Map<string, number>(),
    names: string[] = []
  for (const decl of head.matchAll(/\$var\s+([^\n]+?)\s+\$end/g)) {
    const [, width, id, label] = decl[1].trim().split(/\s+/)
    check(
      width === '1' && label && label.length <= 128 && !ids.has(id) && names.length < 8,
      'Chỉ hỗ trợ 1–8 tín hiệu scalar độc lập.',
    )
    ids.set(id, names.length)
    names.push(label)
  }
  check(names.length, 'Không tìm thấy tín hiệu số.')
  const tokens = body.replace(/\$comment[\s\S]*?\$end/g, '').matchAll(/\S+/g)
  let known = 0,
    mask = 0,
    time = 0,
    at = 0,
    data = new Uint8Array(1024)
  for (const [token] of tokens) {
    if (token === '$dumpvars' || token === '$end') continue
    if (/^#\d+$/.test(token)) {
      const tick = Number(token.slice(1))
      check(Number.isSafeInteger(tick) && tick >= time, 'Mốc VCD không tăng.')
      if (tick === time) continue
      check(known === (1 << ids.size) - 1, 'VCD thiếu mức ban đầu tại t=0.')
      const t = tick * unit * rate
      const next = Math.round(t)
      capacity(next + 1, rate, limit)
      check(next > at && Math.abs(next - t) < 0.001, 'Sự kiện VCD lệch lưới. Chọn tốc độ lấy mẫu khác.')
      if (next >= data.length) {
        const more = new Uint8Array(Math.min(limit * mib, Math.max(next + 1, data.length * 2)))
        more.set(data)
        data = more
      }
      data.fill(mask, at, next)
      at = next
      time = tick
    } else {
      const index = ids.get(token.slice(1))
      check(
        index !== undefined && /^[01]/.test(token),
        'Sự kiện VCD không hỗ trợ: ' + token.slice(0, 32),
      )
      known |= 1 << index
      mask = token[0] === '0' ? mask & ~(1 << index) : mask | (1 << index)
    }
  }
  check(known === (1 << ids.size) - 1, 'Thiếu trạng thái kênh.')
  data[at] = mask
  return capture(data.slice(0, at + 1), rate, name, 'IMPORTED_FILE', names, names.length)
}
