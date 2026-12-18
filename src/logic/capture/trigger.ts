import { check, capacity } from './model'
export const modes = {
  rise: 'Cạnh lên',
  fall: 'Cạnh xuống',
  edge: 'Mọi cạnh',
  high: 'Mức cao',
  low: 'Mức thấp',
  long: 'Xung cao dài hơn',
  short: 'Xung cao ngắn hơn',
  pattern: 'Mẫu 8 bit',
  manual: 'Thủ công',
  off: 'Tắt',
}
export type Trigger = {
  kind: keyof typeof modes
  ch: number
  pattern: string
  width: number
  manual: number
  holdoff: number
  pre: number
}
export const initialTrigger: Trigger = {
  kind: 'rise',
  ch: 0,
  pattern: 'X10XX011',
  width: 5,
  manual: 0,
  holdoff: 0,
  pre: 25,
}
// One hit per entry into a level/pattern. Width hits are emitted at the trailing edge.
export function detector(t: Trigger) {
  check(
    Object.hasOwn(modes, t.kind) && Number.isInteger(t.ch) && t.ch >= 0 && t.ch < 8,
    'Cấu hình trigger không hợp lệ',
  )
  check(t.kind !== 'pattern' || /^[01X]{8}$/.test(t.pattern), 'Mẫu cần 8 ký tự 0, 1, X.')
  for (const n of [t.width, t.manual, t.holdoff, t.pre])
    check(Number.isSafeInteger(n) && n >= 0, 'Thông số trigger phải là số nguyên không âm.')
  check(t.pre <= 100, 'Pre-trigger tối đa 100%')
  const bit = 1 << t.ch
  let mask = bit,
    value = t.kind === 'low' ? 0 : bit
  if (t.kind === 'pattern') {
    mask = parseInt(t.pattern.replace(/0/g, '1').replaceAll('X', '0'), 2)
    value = parseInt(t.pattern.replaceAll('X', '0'), 2)
  }
  let last = -1,
    up = -1,
    next = 0
  return (v: number, i: number) => {
    const change = last === -1 ? 0 : (last ^ v) & bit
    const rise = change && v & bit,
      fall = change && !(v & bit)
    if (rise) up = i
    const hit =
      t.kind === 'off'
        ? false
        : t.kind === 'manual'
          ? i === t.manual
          : t.kind === 'edge'
            ? change
            : t.kind === 'rise'
              ? rise
              : t.kind === 'fall'
                ? fall
                : t.kind === 'short' || t.kind === 'long'
                  ? fall && up >= 0 && (t.kind === 'long' ? i - up > t.width : i - up < t.width)
                  : (v & mask) === value && (last < 0 || (last & mask) !== value)
    last = v
    if (hit && i >= next) {
      next = i + t.holdoff + 1
      return true
    }
    return false
  }
}
export const pageSize = 32
export function matches(s: Uint8Array, t: Trigger, page = 0, invert = 0) {
  const hit = detector(t),
    items: number[] = []
  let count = 0
  if (t.kind === 'off') return { count, items }
  if (t.kind === 'manual') {
    count = Number(t.manual < s.length)
    if (count && !page) items.push(t.manual)
    return { count, items }
  }
  // Edge search can skip holdoff samples. The first eligible edge still
  // compares with its actual predecessor, including across skipped ranges.
  if (t.kind === 'rise' || t.kind === 'fall' || t.kind === 'edge') {
    const mask = 1 << t.ch,
      either = t.kind === 'edge'
    const target = (t.kind === 'rise' ? mask : 0) ^ (invert & mask)
    const start = page * pageSize
    for (let i = 1; i < s.length; i++) {
      if (!((s[i] ^ s[i - 1]) & mask) || (!either && (s[i] & mask) !== target)) continue
      if (count >= start && items.length < pageSize) items.push(i)
      count++
      i += t.holdoff
    }
    return { count, items }
  }
  for (let i = 0; i < s.length; i++)
    if (hit(s[i] ^ invert, i)) {
      if (count >= page * pageSize && items.length < pageSize) items.push(i)
      count++
    }
  return { count, items }
}
export class Ring {
  private bytes: Uint8Array
  private hit: ReturnType<typeof detector>
  private seen = 0
  private pre: number
  private stop = Infinity
  trigger = -1
  constructor(
    n: number,
    rate: number,
    t: Trigger,
    private circular = false,
    limit = 128,
    private invert = 0,
  ) {
    this.bytes = new Uint8Array(capacity(n, rate, limit))
    this.hit = detector(t)
    this.pre = Math.round(((n - 1) * t.pre) / 100)
    if (t.kind === 'off' && !circular) this.stop = n
  }
  push(block: Uint8Array) {
    for (const b of block) {
      if (this.done) break
      if (this.trigger < 0 && this.hit(b ^ this.invert, this.seen) && this.seen >= this.pre) {
        this.trigger = this.seen
        this.stop = this.seen + this.bytes.length - this.pre
      }
      this.bytes[this.seen++ % this.bytes.length] = b
    }
    return this.done
  }
  get done() {
    return this.seen >= this.stop
  }
  get continuous() {
    return this.circular
  }
  get count() {
    return Math.min(this.seen, this.bytes.length)
  }
  read() {
    const start = (this.seen - this.count) % this.bytes.length
    const out = new Uint8Array(this.count)
    out.set(this.bytes.subarray(start, start + this.count))
    if (start) out.set(this.bytes.subarray(0, start), this.bytes.length - start)
    return out
  }
}
