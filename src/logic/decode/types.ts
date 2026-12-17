import { check } from '../capture/model'
export const protocols = ['UART', 'SPI', 'I2C'] as const
export type Protocol = (typeof protocols)[number]
export const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, '0')
export const defaultConfig = {
  proto: 'UART' as Protocol,
  uart: { tx: 0, rx: -1, bits: 8, baud: 115200, stop: 1, parity: 'none', invert: false },
  spi: { mosi: 0, miso: 3, sck: 1, cs: 2, activeHigh: false, mode: 0, lsb: false, bits: 8 },
  i2c: { sda: 0, scl: 1 },
}
export type Config = typeof defaultConfig
export type Word = {
  at: number
  end: number
  value: number
  bits: number
  info: string
  error?: string
  direction?: string
  miso?: number
  transaction?: number
  clock?: number
  event?: boolean
}
export const maxWords = 50000
export function mapping(...pins: number[]) {
  const used = pins.filter((p) => p !== -1)
  check(
    used.length > 0 &&
      used.every((p) => Number.isInteger(p) && p >= 0 && p < 8) &&
      new Set(used).size === used.length,
    'Kiểm tra kênh trùng hoặc ngoài CH0–CH7.',
  )
}
