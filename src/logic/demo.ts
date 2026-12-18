import { capture } from './capture/model'
import { defaultConfig, type Protocol } from './decode/types'
import { rates, pins, generate } from './protocol'
export const samples = { UART: '58 41 58 20 4C 41 42', SPI: '9F 00 1A B2 C3', I2C: 'A0 01 58 41 58' }
export const demos = [
  'Hello World',
  'ESP32 boot log',
  '00 FF 55 AA',
  'Parity error',
  'Framing error',
  'UART thiếu frame',
  'SPI mode 0',
  'SPI mode 1',
  'SPI mode 2',
  'SPI mode 3',
  'I²C ghi 0x3C',
  'I²C đọc cảm biến',
  'PWM · jitter · xung ngắn',
]
export function demo(id: number, proto: Protocol = 'UART', hex = samples[proto]) {
  const config = structuredClone(defaultConfig)
  const name = demos[id] || proto + ' · HEX'
  let data: Uint8Array
  let names: string[]
  if (id < 0) {
    data = generate(
      proto,
      hex
        .trim()
        .split(/\s+/)
        .map((v) => parseInt(v, 16)),
    )
    names = pins[proto]
    if (proto === 'SPI') config.spi.miso = -1
  } else if (id < 6) {
    proto = 'UART'
    names = ['TX', 'RX']
    const bytes =
      id === 2
        ? [0, 255, 85, 170]
        : [
            ...new TextEncoder().encode(
              id === 1 ? 'ESP32 boot\r\nReady\r\n' : id === 0 ? 'Hello World' : 'AX',
            ),
          ]
    data = generate(proto, bytes)
    for (let i = 0; i < data.length; i++) data[i] |= 2
    if (id === 3) {
      config.uart.parity = 'even'
      // Both demo bytes have even parity. Use the first idle bit as bad parity.
      data.fill(2, 16 + 88 + 72, 16 + 88 + 80)
    }
    if (id === 4) data.fill(2, 88, 96)
    if (id === 5) data = data.slice(0, -40)
  } else if (id < 10) {
    proto = 'SPI'
    names = ['MOSI', 'SCLK', 'CS', 'MISO']
    const mode = id - 6,
      activeHigh = mode % 2 === 1
    Object.assign(config.spi, { mode, activeHigh })
    const idle = mode >= 2 ? 2 : 0
    const a: number[] = []
    const pulse = (v: number) => {
      for (let i = 0; i < 4; i++) a.push(v)
    }
    for (const byte of [0x9f, 0xa5, 0x55]) {
      pulse(idle + (activeHigh ? 0 : 4))
      for (let j = 7; j >= 0; j--) {
        const d = (activeHigh ? 4 : 0) | ((byte >> j) & 1) | (((0xc3 >> j) & 1) << 3)
        if (mode % 2) {
          if (j === 7) pulse(idle + (activeHigh ? 4 : 0))
          pulse(d | (idle ^ 2))
          pulse(d | idle)
        } else {
          pulse(d | idle)
          pulse(d | (idle ^ 2))
        }
      }
      pulse(idle + (activeHigh ? 4 : 0))
      pulse(idle + (activeHigh ? 0 : 4))
    }
    data = Uint8Array.from(a)
  } else if (id <= 11) {
    proto = 'I2C'
    names = pins.I2C
    const a: number[] = []
    const p = (v: number, n = 4) => {
      for (let i = 0; i < n; i++) a.push(v)
    }
    function word(v: number, nack = 0) {
      for (let j = 7; j >= -1; j--) {
        const bit = j < 0 ? nack : (v >> j) & 1
        p(bit, j === 3 ? 14 : 4)
        p(bit | 2)
      }
    }
    p(3)
    p(2)
    if (id === 10) {
      word(0x78)
      word(0)
      word(0xaf)
    } else {
      word(0xd0)
      word(0x75)
      p(1)
      p(3)
      p(2)
      word(0xd1)
      word(0x68, 1)
    }
    p(0)
    p(2)
    p(3)
    data = Uint8Array.from(a)
  } else {
    proto = 'UART'
    names = ['PWM 50%', 'PWM 25%', 'PWM 75%', 'Xung đơn', 'Jitter', 'HIGH', 'LOW', 'Bất định']
    data = Uint8Array.from(
      { length: 2048 },
      (_, i) =>
        32 |
        Number(i % 128 < 64) |
        (2 * Number(i % 128 < 32)) |
        (4 * Number(i % 128 < 96)) |
        (8 * Number(i === 895)) |
        (16 * Number((i + Math.round(6 * Math.sin(i / 120))) % 99 < 50)) |
        (128 * Number((i * i) % 133 < 43)),
    )
  }
  config.proto = proto
  return { record: capture(data, id === 12 ? 1e6 : rates[proto], name, 'SIMULATION', names), config }
}
