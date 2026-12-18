import { check } from '../capture/model'
import { mapping, maxWords, type Word, type Config } from './types'
export function uart(s: Uint8Array, rate: number, c: Config['uart'], invert = 0) {
  mapping(c.tx, c.rx)
  check(
    Number.isFinite(c.baud) && c.baud > 0 && Number.isFinite(rate) && rate > 0,
    'Baud rate hoặc sample rate không hợp lệ.',
  )
  check(
    [5, 6, 7, 8, 9].includes(c.bits) &&
      [1, 1.5, 2].includes(c.stop) &&
      ['none', 'even', 'odd'].includes(c.parity),
    'Sai định dạng UART.',
  )
  const spb = rate / c.baud
  check(spb >= 2, 'Dưới 2 mẫu/bit, không thể giải mã UART tin cậy.')
  const parity = Number(c.parity !== 'none'),
    stop = 1 + c.bits + parity
  const result: Word[] = []
  for (const [direction, pin] of [
    ['TX', c.tx],
    ['RX', c.rx],
  ] as const) {
    if (pin < 0) continue
    const mask = 1 << pin
    const low = (invert & mask) ^ (c.invert ? mask : 0)
    const bit = (i: number) => Number((s[i] & mask) !== low)
    let emitted = 0
    for (let at = 1; at < s.length && emitted < maxWords; at++) {
      if ((s[at] & mask) !== low || (s[at - 1] & mask) === low) continue
      // All centers refer to this start edge, even at fractional samples per bit.
      const pos = (b: number) => at + Math.floor(b * spb)
      if (pos(0.5) < s.length && bit(pos(0.5))) continue
      const end = Math.min(s.length, at + Math.round((stop + c.stop) * spb))
      let value = 0,
        xor = 0,
        bits = 0
      const errors: string[] = []
      for (; bits < c.bits && pos(bits + 1.5) < s.length; bits++) {
        const v = bit(pos(bits + 1.5))
        value |= v << bits
        xor ^= v
      }
      if (
        parity &&
        pos(stop - 0.5) < s.length &&
        bit(pos(stop - 0.5)) !== (xor ^ Number(c.parity === 'odd'))
      )
        errors.push('Parity')
      const stops = c.stop === 1 ? [0.5] : [0.5, c.stop === 2 ? 1.5 : 1.25]
      if (stops.some((offset) => pos(stop + offset) >= s.length)) errors.push('Thiếu frame')
      if (stops.some((offset) => pos(stop + offset) < s.length && !bit(pos(stop + offset))))
        errors.push('Framing')
      const w: Word = {
        at,
        end,
        value,
        bits,
        direction,
        info: c.bits + c.parity[0].toUpperCase() + c.stop,
      }
      if (!value && errors.includes('Framing')) {
        let i = at
        while (i < s.length && !bit(i)) i++
        if (i - at >= Math.floor((stop + c.stop) * spb)) {
          errors.push('Break')
          w.end = i
        }
      }
      if (errors.length) w.error = errors.join(', ')
      // The next start may precede the nominal end if the transmitter runs fast.
      const previous = result.at(-1)
      if (previous?.direction === direction && previous.end > at) previous.end = at
      result.push(w)
      emitted++
      at = errors.includes('Break') ? w.end - 1 : pos(stop + stops.at(-1)!)
    }
  }
  return result.sort((a, b) => a.at - b.at).slice(0, maxWords)
}
