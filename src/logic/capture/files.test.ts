import { it, expect } from 'vitest'
import { csv, raw, defaults, exportCsv, parseFile } from './files'
import { serialize, deserialize, fresh } from './session'
import { crc, sr } from './sr'
const sample = 'time_s,TX,RX\n0,0,1\n0.001,1,0'
it('valid CSV, mapping, time unit and raw round trips', async () => {
  const r = csv(sample, 'csv', defaults)
  expect([...r.data]).toEqual([2, 1])
  expect(r.rate).toBe(1000)
  expect([...csv(await exportCsv(r).text(), 'csv', defaults).data]).toEqual([2, 1])
  expect(csv('0;1\n1;1', 'x', { ...defaults, delimiter: ';' }).data[0]).toBe(2)
  expect(csv(sample, 'x', { ...defaults, unit: 0.001, order: '3,2' }).data[0]).toBe(1)
  const b = raw(Uint8Array.of(128, 255), 'test', { ...defaults, reverse: true })
  expect([...b.data]).toEqual([1, 255])
  expect((await parseFile(new File([b.data.slice()], 'test.bin'), defaults)).record.data).toEqual(b.data)
})
it.each([
  '',
  'a,b',
  '1,2',
  '0,1\n0',
  '1,\n',
  'time,TX\n0,1\n0,0',
  'time,TX\n1,0\n0,1',
  sample + '\n0.005,0,0',
])('rejects invalid CSV %s', (text) => expect(() => csv(text, 'test', defaults)).toThrow())
it('event conversion is opt in', () =>
  expect(csv(sample + '\n0.005,0,0', 'x', { ...defaults, events: true, rate: 1000 }).data.length).toBe(
    6,
  ))
it.each([true, false])('session round trip, corrupt data and version %s', async (json) => {
  const session = fresh(csv(sample, 'a', defaults))
  const b = await serialize(session, json).arrayBuffer()
  const parsed = deserialize(b, json)
  expect(parsed.record.data).toEqual(session.record.data)
  expect(parsed.settings).toEqual(session.settings)
  new Uint8Array(b)[b.byteLength - 1] ^= 1
  expect(() => deserialize(b, json)).toThrow()
  expect(() => deserialize(new TextEncoder().encode('{"version":2}').buffer, true)).toThrow()
})
it('ZIP guard and CRC32 test vector', async () => {
  expect(crc(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  await expect(sr(new ArrayBuffer(300), 'bad', 128)).rejects.toThrow()
})
it('scalar VCD preserves transitions, refuses unknown levels and off-grid times', async () => {
  const input =
    '$timescale 1 ns $end\n$var wire 1 ! tx $end\n$enddefinitions $end\n$dumpvars 0! $end #1000 1! #4000 0!'
  const read = (v: string) => parseFile(new File([v], 'data.vcd'), defaults)
  expect([...(await read(input)).record.data]).toEqual([0, 1, 1, 1, 0])
  await expect(read(input.replace('1!', 'x!'))).rejects.toThrow()
  await expect(read(input.replace('#1000', '#100'))).rejects.toThrow()
})
it('handles labels from sigrok, rejects empty fields and oversized input', async () => {
  expect(csv('; Samplerate: 1 MHz\nmicroseconds,D0\n0,0\n1,1', 'demo', defaults).rate).toBe(1e6)
  expect(() => csv('1;0\n;0', 'bad', { ...defaults, delimiter: ';' })).toThrow()
  await expect(
    parseFile(new File([new Uint8Array(2 * 1048576 + 1)], 'a.bin'), { ...defaults, limit: 1 }),
  ).rejects.toThrow()
})
it('rejects truncated or invalid binary session headers', () => {
  const d = new Uint8Array(15)
  expect(() => deserialize(d.buffer)).toThrow()
  d.set([88, 65, 88, 49, 255, 255, 255, 255])
  expect(() => deserialize(d.buffer)).toThrow()
})
