import { check } from '../capture/model'
import { hex, mapping, maxWords, type Word, type Config } from './types'
export function i2c(s: Uint8Array, c: Config['i2c'], invert = 0) {
  mapping(c.sda, c.scl)
  check(c.sda >= 0 && c.scl >= 0, 'Cần SDA và SCL')
  const da = 1 << c.sda,
    cl = 1 << c.scl
  const words: Word[] = []
  let active = false,
    address = false,
    transaction = 0,
    at = 0,
    bits = 0,
    value = 0,
    changes = 0
  function event(i: number, info: string, error?: string) {
    words.push({ at: i, end: i + 1, transaction, value: 0, bits: 0, event: true, info, error })
  }
  function truncated(i: number) {
    words.push({
      at,
      end: i,
      value,
      bits,
      info: address ? 'Địa chỉ' : 'DATA',
      transaction,
      error: bits === 8 ? 'Thiếu ACK' : 'Thiếu byte',
    })
  }
  for (let i = 1; i < s.length && words.length < maxWords; i++) {
    const v = s[i] ^ invert,
      prev = s[i - 1] ^ invert,
      diff = prev ^ v
    changes |= diff
    if (diff & da && prev & v & cl) {
      const start = !(v & da)
      // One rising edge after ACK can be the setup for STOP or repeated START.
      if (active && bits > 1) truncated(i)
      const invalid = active && (address || bits > 1)
      if (start) {
        if (!active) transaction++
        event(i, active ? 'RESTART' : 'START', invalid ? 'START bất thường' : undefined)
      } else event(i, 'STOP', !active ? 'Thiếu START' : invalid ? 'STOP sớm' : undefined)
      active = start
      address = start
      bits = value = 0
      continue
    }
    if (!(diff & cl) || !(v & cl)) continue
    if (!active) {
      if (!words.length) event(i, 'SCL', 'Capture giữa giao dịch hoặc thiếu START')
      continue
    }
    if (!bits) at = i
    if (bits < 8) {
      value = (value << 1) | Number(!!(v & da))
      bits++
      continue
    }
    const ack = v & da ? 'NACK' : 'ACK'
    const info = address
      ? 'Địa chỉ 0x' + hex(value >> 1) + ' · ' + (value & 1 ? 'Đọc' : 'Ghi') + ' · ' + ack
      : ack
    words.push({ at, end: i + 1, transaction, value, bits, info, direction: address ? 'ADDR' : 'DATA' })
    address = false
    bits = value = 0
  }
  if (words.length >= maxWords) return words
  if (active) {
    if (bits) truncated(s.length)
    event(s.length - 1, 'Kết thúc', 'Thiếu STOP')
  }
  if (!(changes & (da | cl)) && ((s[0] ^ invert) & (da | cl)) === (da | cl)) event(0, 'Bus rỗi')
  else
    for (const [mask, name] of [
      [da, 'SDA'],
      [cl, 'SCL'],
    ] as const)
      if (!(changes & mask)) event(0, name, 'Không đổi mức ' + Number(!!((s[0] ^ invert) & mask)))
  return words
}
