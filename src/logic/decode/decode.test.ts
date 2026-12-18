import { estimateBaud } from './baud'
import { it, expect } from 'vitest'
import { defaultConfig as cfg } from './types'
import { demo } from '../demo'
import { uart } from './uart'
import { spi } from './spi'
import { i2c } from './i2c'
function stream(bits: string, spb: number) {
  return Uint8Array.from({ length: Math.ceil(bits.length * spb) }, (_, i) =>
    Number(bits[Math.floor(i / spb)]),
  )
}
it.each([
  [1e6, 9600],
  [1e6, 115200],
  [8e6, 115200],
  [12e6, 115200],
  [24e6, 115200],
  [24e6, 230400],
  [24e6, 921600],
])('UART %i / %i', (rate, baud) => {
  const data = stream(
    '11' + '0000000001' + '0111111111' + '111' + '0101010101' + '0010101011',
    rate / baud,
  )
  const result = uart(data, rate, { ...cfg.uart, baud })
  expect(result.map((w) => w.value)).toEqual([0, 255, 85, 170])
  expect(result.every((w) => !w.error)).toBe(true)
})
it('rejects noise, handles idle LOW, two directions, parity, break and truncation', () => {
  const data = stream('11010101010111', 8)
  data[2] = 0
  expect(uart(data, 921600, cfg.uart)[0].value).toBe(85)
  expect(
    uart(
      data.map((x) => (x ? 0 : 3)),
      921600,
      { ...cfg.uart, invert: true, rx: 1 },
    ).map((w) => w.direction),
  ).toEqual(['TX', 'RX'])
  for (const [id, flag] of [
    [3, 'Parity'],
    [4, 'Framing'],
    [5, 'Thiếu frame'],
  ] as const) {
    const d = demo(id)
    expect(
      uart(d.record.data, d.record.rate, d.config.uart).some((w) => w.error?.includes(flag)),
    ).toBe(true)
  }
  expect(uart(stream('1000000000000', 8), 921600, cfg.uart)[0].error).toContain('Break')
  expect(() => uart(data, 1, cfg.uart)).toThrow()
  expect(() => uart(data, 1e6, { ...cfg.uart, baud: 0 })).toThrow()
})
it.each([0, 1, 2, 3])('SPI mode %i MOSI/MISO and CS', (mode) => {
  const d = demo(6 + mode),
    words = spi(d.record.data, 8e6, d.config.spi)
  expect(words.map((w) => [w.value, w.miso, w.transaction])).toEqual([
    [159, 195, 1],
    [165, 195, 2],
    [85, 195, 3],
  ])
  expect(words.every((w) => !w.error)).toBe(true)
})
it.each([8, 16, 32])('SPI %i unsigned, no CS and partial', (bits) => {
  const s = Uint8Array.from([
    0,
    ...Array.from({ length: bits }, (_, i) => (i ? [0, 2] : [1, 3])).flat(),
  ])
  const c = { ...cfg.spi, cs: -1, bits }
  expect(spi(s, 10, c)[0].value).toBe(2 ** (bits - 1))
  expect(spi(s, 10, { ...c, lsb: true })[0].value).toBe(1)
  expect(spi(s.slice(0, -2), 10, c)[0].error).toBeTruthy()
  expect(() => spi(s, 10, { ...c, sck: 0 })).toThrow()
  expect(spi(Uint8Array.of(4, 0, 3, 4), 10, cfg.spi)[0].error).toContain('CS')
})
it('I²C stretching, repeated START, NACK, truncated and missing STOP', () => {
  const s = demo(11).record.data
  expect(i2c(s, cfg.i2c).map((w) => w.info)).toEqual([
    'START',
    'Địa chỉ 0x68 · Ghi · ACK',
    'ACK',
    'RESTART',
    'Địa chỉ 0x68 · Đọc · ACK',
    'NACK',
    'STOP',
  ])
  expect(i2c(s.slice(0, 40), cfg.i2c).map((w) => w.error)).toContain('Thiếu byte')
  expect(i2c(s.slice(0, -8), cfg.i2c).at(-1)?.error).toContain('STOP')
  expect(i2c(Uint8Array.of(3, 3), cfg.i2c)[0].info).toBe('Bus rỗi')
})
it.each([5, 6, 7, 8, 9])('odd parity and 2 stops for %i data bits', (bits) => {
  const d = stream('110' + '1'.repeat(bits) + (bits % 2 ? '0' : '1') + '11', 16)
  const w = uart(d, 115200 * 16, { ...cfg.uart, parity: 'odd', bits, stop: 2 })[0]
  expect(w.error).toBeUndefined()
  expect(w.value).toBe(2 ** bits - 1)
})
it('recovers after bad stop and handles 1.5 stops', () => {
  const d = stream('110101010100110111111111', 16)
  const words = uart(d, 115200 * 16, cfg.uart)
  expect(words[0].error).toBe('Framing')
  expect(words[1].value).toBe(255)
  expect(
    uart(stream('1101111111', 8), 921600, { ...cfg.uart, bits: 5, stop: 1.5 })[0].error,
  ).toBeUndefined()
})

it.each([
  [1e6, 9600],
  [1e6, 115200],
  [24e6, 921600],
  [24e6, 1e6],
])('estimates baud at %i / %i', (rate, baud) => {
  const signal = stream('11' + '00101110110110100101'.repeat(12), rate / baud)
  expect(estimateBaud(signal, rate, 0)?.baud).toBe(baud)
  expect(estimateBaud(signal, rate, 1)).toBeUndefined()
})
it('declines baud estimation for ambiguous clocks, idle and short traces', () => {
  for (const bits of ['10'.repeat(40), '101010001110001', '1'.repeat(100)]) {
    expect(estimateBaud(stream(bits, 8), 921600, 0)).toBeUndefined()
  }
})
