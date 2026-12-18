import { readFileSync } from 'node:fs'
import { it, expect } from 'vitest'
import { sr } from './capture/sr'
import { uart } from './decode/uart'
import { spi } from './decode/spi'
import { i2c } from './decode/i2c'
import { defaultConfig as cfg } from './decode/types'
const path = process.env.SIGROK_FIXTURES
it.runIf(path)('independent sigrok-dumps captures', async () => {
  const read = (name: string, order = '') =>
    sr(Uint8Array.from(readFileSync(path + '/' + name + '.sr')).buffer, name, 64, order)
  const u = await read('uart', '1,2,3'),
    a = await read('spi'),
    b = await read('i2c')
  const values = uart(u.data, u.rate, { ...cfg.uart, baud: 19200, rx: 1 })
  const words = spi(a.data, a.rate, { ...cfg.spi, mosi: 2, miso: 3, sck: 4, cs: 5 })
  const frames = i2c(b.data, { sda: 1, scl: 0 })
  console.log(
    values.slice(0, 6).map((w) => [w.direction, w.value]),
    words.slice(0, 2),
    frames.slice(0, 4),
  )
  expect(words[0].error).toContain('CS')
  expect(words[1]).toMatchObject({ value: 0x35, bits: 8 })
  expect(
    values.every((w, i) => w.direction === 'TX' && !w.error && w.value === (128 + i) % 256),
  ).toBe(true)
  expect(new Set(values.map((w) => w.value)).size).toBe(256)
  expect(frames.slice(0, 4)).toMatchObject([
    { info: 'START' },
    { value: 0xa2, info: 'Địa chỉ 0x51 · Ghi · ACK' },
    { value: 0x55, direction: 'DATA' },
    { value: 0x66, direction: 'DATA' },
  ])
  expect(values.length).toBeGreaterThan(100)
})
