export const protocols = ['UART', 'SPI', 'I2C'] as const
export type Protocol = (typeof protocols)[number]
export const pins = { UART: ['TX'], SPI: ['MOSI', 'SCK', 'CS'], I2C: ['SDA', 'SCL'] }
export const rates = { UART: 115200 * 8, SPI: 1000000 * 8, I2C: 100000 * 8 }
export const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, '0')
export function generate(proto: Protocol, bytes: number[]) {
  const samples: number[] = []
  function push(values: number, n: number) {
    for (let i = 0; i < n; i++) {
      let mask = values
      for (let ch = pins[proto].length; ch < 8; ch++) {
        mask |= (Math.floor(samples.length / (3 + ch * 3)) % 2) << ch
      }
      samples.push(mask)
    }
  }
  if (proto === 'UART') {
    push(1, 16)
    for (const b of bytes) {
      push(0, 8)
      for (let j = 0; j < 8; j++) push((b >> j) & 1, 8)
      push(1, 16)
    }
  } else {
    const i2c = proto === 'I2C'
    push(i2c ? 3 : 4, 16)
    if (i2c) push(2, 4)
    for (const b of bytes) {
      for (let j = 7; j >= 0; j--) {
        const bit = (b >> j) & 1
        push(bit, 4)
        push(bit | 2, 4)
      }
      if (i2c) {
        push(0, 4)
        push(2, 4)
      }
    }
    push(0, 4)
    if (i2c) push(2, 4)
    push(i2c ? 3 : 4, 16)
  }
  return Uint8Array.from(samples)
}
export type Word = { at: number; value: number; info: string }
export function decode(proto: Protocol, s: Uint8Array) {
  const words: Word[] = []
  if (proto === 'UART') {
    for (let i = 1; i + 79 < s.length; i++) {
      if (!(s[i - 1] & 1) || s[i] & 1) continue
      let value = 0
      if (s[i + 4] & 1) continue
      for (let bit = 0; bit < 8; bit++) value |= (s[i + 12 + 8 * bit] & 1) << bit
      words.push({ at: i, value, info: s[i + 76] & 1 ? '8N1' : 'Lỗi bit dừng' })
      i += 79
    }
  } else {
    let value = 0,
      count = 0,
      at = 0,
      active = false,
      address = false
    for (let i = 1; i < s.length; i++) {
      const prev = s[i - 1],
        now = s[i]
      if (proto === 'SPI') {
        if (now & 4) {
          count = 0
          value = 0
          continue
        }
      } else {
        if (prev & now & 2 && (prev ^ now) & 1) {
          active = !(now & 1)
          address = active
          count = 0
          value = 0
        }
        if (!active) continue
      }
      if (prev & 2 || !(now & 2)) continue
      if (!count) at = i
      if (count === 8) {
        const ack = now & 1 ? 'NACK' : 'ACK'
        const info = address
          ? 'Địa chỉ 0x' + hex(value >> 1) + ' · ' + (value & 1 ? 'Đọc' : 'Ghi') + ' · ' + ack
          : ack
        words.push({ at, value, info })
        address = false
        value = 0
        count = 0
      } else {
        value = (value << 1) | (now & 1)
        count++
        if (proto === 'SPI' && count === 8) {
          words.push({ at, value, info: 'MOSI' })
          count = 0
          value = 0
        }
      }
    }
  }
  return words
}
export function edge(s: Uint8Array, ch: number, rising: boolean) {
  const mask = 1 << ch
  return s.findIndex(
    (v, i) => i > 0 && Boolean(v & mask) === rising && Boolean(s[i - 1] & mask) !== rising,
  )
}
