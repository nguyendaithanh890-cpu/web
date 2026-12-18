import { check } from '../capture/model'
import { mapping, maxWords, type Word, type Config } from './types'
export function spi(s: Uint8Array, rate: number, c: Config['spi'], invert = 0) {
  mapping(c.mosi, c.miso, c.cs, c.sck)
  check(
    c.sck >= 0 &&
      c.mosi >= 0 &&
      Number.isInteger(c.bits) &&
      c.bits >= 4 &&
      c.bits <= 32 &&
      [0, 1, 2, 3].includes(c.mode),
    'Cấu hình SPI không hợp lệ.',
  )
  const words: Word[] = []
  const select = (v: number) => c.cs === -1 || Boolean(v & (1 << c.cs)) === c.activeHigh
  // CPOL XOR CPHA selects falling edge. Mode 0 and 3 sample rising.
  const rising = c.mode === 0 || c.mode === 3
  const clock = 1 << c.sck
  let active = select(s[0] ^ invert),
    transaction = Number(active),
    partial = active && c.cs !== -1
  let bits = 0,
    at = 0,
    last = 0,
    value = 0,
    miso = 0
  function flush(error?: string) {
    if (!bits) return
    const w: Word = { at, end: last + 1, value, bits, transaction, info: 'MOSI' }
    if (c.miso >= 0) w.miso = miso
    if (bits > 1) w.clock = (rate * (bits - 1)) / (last - at)
    if (error || partial)
      w.error = [partial ? 'CS đã bật khi bắt đầu' : '', error].filter(Boolean).join(', ')
    words.push(w)
    bits = 0
    value = 0
    miso = 0
  }
  for (let i = 1; i < s.length && words.length < maxWords; i++) {
    const v = s[i] ^ invert
    if (active !== select(v)) {
      if (active) {
        flush('CS đổi giữa word')
        partial = false
      } else transaction++
      active = !active
      continue
    }
    if (!active || !((s[i] ^ s[i - 1]) & clock) || Boolean(v & clock) !== rising) continue
    if (!bits) at = i
    last = i
    const add = (acc: number, pin: number) => {
      const bit = (v >> pin) & 1
      return (c.lsb ? acc | (bit << bits) : (acc << 1) | bit) >>> 0
    }
    value = add(value, c.mosi)
    if (c.miso >= 0) miso = add(miso, c.miso)
    if (++bits === c.bits) flush()
  }
  if (words.length === maxWords) return words
  if (bits) flush('Thiếu bit')
  else if (active && c.cs !== -1 && words.at(-1)?.transaction === transaction) {
    const lastWord = words.at(-1)!
    lastWord.error = [lastWord.error, 'Thiếu nhả CS'].filter(Boolean).join(', ')
  }
  return words
}
