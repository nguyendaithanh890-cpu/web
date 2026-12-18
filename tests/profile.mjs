import { chromium } from 'playwright'
import { createServer } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'
import { freemem } from 'node:os'
const server = await createServer({ server: { host: '127.0.0.1', port: 4196, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--enable-precise-memory-info'],
})
const output = process.env.PROFILE || 'profile.json'
const rows = []
async function free() {
  const value = async (k) =>
    Number(await readFile('/sys/fs/cgroup/memory.' + k, 'utf8').catch(() => NaN))
  return Math.min(freemem(), (await value('max')) - (await value('current')) || Infinity)
}
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:4196/')
  const run = (n) =>
    page.evaluate(async (n) => {
      const { buildIndex } = await import('/src/logic/capture/indexing.ts')
      const { parseFile, defaults } = await import('/src/logic/capture/files.ts')
      const { draw, pad } = await import('/src/logic/view/render.ts')
      const { uart } = await import('/src/logic/decode/uart.ts')
      const { defaultConfig: cfg } = await import('/src/logic/decode/types.ts')
      const { matches, initialTrigger } = await import('/src/logic/capture/trigger.ts')
      const { measure } = await import('/src/logic/capture/measure.ts')
      const rate = 24e6,
        tile = new Uint8Array(2400)
      // 0x55 at 115200 baud on CH0. Other channels exercise dense and sparse edges.
      for (let i = 0; i < tile.length; i++) {
        const bit = Math.floor(((i - 100) * 115200) / rate)
        tile[i] = (bit < 0 || bit >= 9 ? 1 : bit % 2) | ((i * 2) & 126) | (i === 996 ? 128 : 0)
      }
      const src = new Uint8Array(n)
      for (let i = 0; i < n; i += tile.length) src.set(tile.subarray(0, n - i), i)
      const file = new File([src], 'mixed.bin')
      const canvas = document.createElement('canvas')
      canvas.width = 1100
      canvas.height = pad + 43 * 8
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      const metrics = { n }
      let t = performance.now()
      function lap(name) {
        const now = performance.now()
        metrics[name] = +(now - t).toFixed(3)
        t = now
      }
      const { record: r } = await parseFile(file, { ...defaults, rate, limit: 128 })
      lap('import')
      const index = buildIndex(r.data)
      lap('index')
      const words = uart(r.data, rate, cfg.uart)
      lap('decode')
      const trigger = matches(r.data, initialTrigger)
      lap('trigger')
      const m = measure(r.data, rate, 0)
      lap('measure')
      if (
        m.rise !== trigger.count ||
        words.length !== Math.floor(n / 2400) + Number(n % 2400 > 100) ||
        words.some((w) => w.bits === 8 && w.value !== 85)
      )
        throw Error('wrong result ' + n)
      const render = (start, span) => {
        draw(ctx, 1100, r, { start, span }, index, 43, words, 10, 80, 100, [], false)
        ctx.getImageData(0, 0, 1, 1)
      }
      t = performance.now()
      render(0, n)
      lap('draw')
      render(n / 2, n / 10)
      lap('zoom')
      render(n * 0.6, n / 10)
      lap('pan')
      const bin = new Blob([r.data])
      await bin.arrayBuffer()
      lap('export')
      const url = URL.createObjectURL(
        new Blob(['onmessage=e=>postMessage(e.data.byteLength)'], { type: 'text/javascript' }),
      )
      const worker = new Worker(url)
      const send = (buf) =>
        new Promise((resolve, reject) => {
          worker.onmessage = (e) => resolve(e.data)
          worker.onerror = reject
          worker.postMessage(buf, [buf])
        })
      await send(new ArrayBuffer(1))
      t = performance.now()
      const copy = r.data.slice()
      lap('copy')
      if ((await send(copy.buffer)) !== n) throw Error('transfer')
      lap('transfer')
      worker.terminate()
      URL.revokeObjectURL(url)
      metrics.heap = +(performance.memory.usedJSHeapSize / 1048576).toFixed(2)
      metrics.words = words.length
      return metrics
    }, n)
  await run(10000)
  for (const n of [1e4, 1e5, 1e6, 5e6, 1e7, 24e6, 32e6, 50e6, 100e6]) {
    for (let i = 0; i < 3; i++) {
      if ((await free()) < n * 12 + 2 ** 30) throw Error('Insufficient headroom')
      rows.push(await run(n))
    }
    console.log(n, rows.at(-1))
    await writeFile(output, JSON.stringify(rows, null, 2) + '\n')
  }
} finally {
  await browser.close()
  await server.close()
}
