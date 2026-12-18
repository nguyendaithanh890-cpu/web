import { expect, it } from 'vitest'
import { Parser, SerialLink } from './serial'
import { UsbAdapter, type Transport } from './usb'
import { crc } from '../capture/sr'
function packet(n: number) {
  const b = new Uint8Array(25),
    v = new DataView(b.buffer)
  b.set([88, 65, 1, 1, n, 0, 0, 0, 2, 0, 64, 66, 15, 0, 8])
  v.setUint32(15, crc(b.subarray(0, 15)), true)
  b.set([n, 255], 19)
  v.setUint32(21, crc(b.subarray(19, 21)), true)
  return b
}
it('fragmentation, corruption, missing sequence, resync', () => {
  const p = new Parser(),
    b = packet(2)
  b[19]++
  expect(p.push(packet(1).slice(0, 10))).toHaveLength(0)
  const records = p.push(Uint8Array.from([...packet(1).slice(10), ...b, ...packet(3), ...packet(4)]))
  expect(records.map((x) => [x.data[0], x.gap])).toEqual([
    [1, false],
    [3, true],
    [4, false],
  ])
  expect(p.errors).toBe(1)
})
class FakeTransport implements Transport {
  async select() {
    return { vendorId: 0, productId: 0 }
  }
  rates() {
    return [100]
  }
  async open() {}
  async configure() {}
  async start() {}
  async stop() {}
  async close() {}
}
it('USB permissions, state and double acquisition', async () => {
  const usb = new UsbAdapter(new FakeTransport())
  await expect(usb.startCapture()).rejects.toThrow()
  await usb.requestDevice()
  for (let i = 0; i < 2; i++) {
    await usb.connect()
    await usb.configure(100)
    await usb.startCapture()
    await expect(usb.startCapture()).rejects.toThrow()
    await usb.disconnect()
    expect(usb.state).toBe('DISCONNECTED')
  }
  await usb.dispose()
  expect(new UsbAdapter().state).toBe('UNSUPPORTED')
})
it('serial port releases reader after unplug, no automatic writes', async () => {
  let writes = 0,
    closes = 0
  const port = {
    async open() {},
    async close() {
      closes++
    },
    readable: new ReadableStream<Uint8Array>({
      start(c) {
        c.close()
      },
    }),
    writable: new WritableStream<Uint8Array>({
      write() {
        writes++
      },
    }),
  }
  const link = new SerialLink(port)
  await link.connect({ baudRate: 115200, dataBits: 8, stopBits: 1, parity: 'none', flowControl: 'none' })
  await expect(link.read(() => {})).rejects.toThrow()
  await Promise.all([link.close(), link.close()])
  expect([port.readable.locked, closes, writes]).toEqual([false, 1, 0])
})

it('refuses a second concurrent port open and closes exactly once on cancel', async () => {
  let opens = 0,
    closes = 0
  const port = {
    async open() {
      opens++
    },
    async close() {
      closes++
    },
    readable: null,
    writable: null,
  }
  const link = new SerialLink(port)
  const opts = { baudRate: 115200, dataBits: 8, stopBits: 1, parity: 'none', flowControl: 'none' }
  const outcomes = await Promise.allSettled([link.connect(opts), link.connect(opts)])
  expect(outcomes.map((x) => x.status)).toEqual(['fulfilled', 'rejected'])
  await link.close()
  expect([opens, closes]).toEqual([1, 1])
})
it('never opens a device with no confirmed USB capabilities', async () => {
  const transport = new FakeTransport()
  transport.rates = () => []
  let opened = false
  transport.open = async () => {
    opened = true
  }
  const dev = new UsbAdapter(transport)
  await dev.requestDevice()
  await expect(dev.connect()).rejects.toThrow('descriptor')
  expect(opened).toBe(false)
  await dev.dispose()
})
