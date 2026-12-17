import { protocols, hex, defaultConfig, type Protocol } from './decode/types'
import { uart } from './decode/uart'
import { spi } from './decode/spi'
import { i2c } from './decode/i2c'
export { protocols, hex, type Protocol }
export const pins = { UART: ['TX'], SPI: ['MOSI', 'SCK', 'CS'], I2C: ['SDA', 'SCL'] }
export const rates = { UART: 115200 * 8, SPI: 1000000 * 8, I2C: 100000 * 8 }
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
// Compatibility API for M01 demo sources.
export function decode(proto: Protocol, s: Uint8Array) {
  const cfg = defaultConfig
  if (proto === 'UART') return uart(s, rates.UART, cfg.uart)
  if (proto === 'SPI') return spi(s, rates.SPI, cfg.spi)
  return i2c(s, cfg.i2c).filter((w) => !w.event)
}
export function edge(s: Uint8Array, ch: number, rising: boolean) {
  const mask = 1 << ch
  return s.findIndex(
    (v, i) => i > 0 && Boolean(v & mask) === rising && Boolean(s[i - 1] & mask) !== rising,
  )
}
