import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'
const server = await createServer({ server: { host: '127.0.0.1', port: 4195, strictPort: true } })
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--enable-precise-memory-info'],
})
try {
  const page = await browser.newPage()
  await page.goto('http://127.0.0.1:4195/')
  const run = async (n, kind) =>
    page.evaluate(
      async ({ n, kind }) => {
        const { buildIndex, nearest } = await import('/src/logic/capture/indexing.ts')
        const { raw, defaults } = await import('/src/logic/capture/files.ts')
        const { draw, pad } = await import('/src/logic/view/render.ts')
        const { uart } = await import('/src/logic/decode/uart.ts')
        const { spi } = await import('/src/logic/decode/spi.ts')
        const { defaultConfig } = await import('/src/logic/decode/types.ts')
        const { generate } = await import('/src/logic/protocol.ts')
        const canvas = document.createElement('canvas')
        canvas.width = 1100
        canvas.height = pad + 43 * 8
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        const times = []
        let start = performance.now()
        function lap() {
          const now = performance.now()
          times.push(now - start)
          start = now
        }
        const bytes = new Uint8Array(n)
        let seed = 1
        if (kind === 'UART' || kind === 'SPI') {
          const base = generate(kind, new Array(256).fill(0x55))
          const pattern = kind === 'SPI' ? base.slice(16, -20) : base
          for (let j = 0; j < n; j += pattern.length) bytes.set(pattern.subarray(0, n - j), j)
        } else if (kind === 'sparse') {
          for (let j = 0; j < n; j += 997) bytes[j] = 255
        } else if (kind === 'dense') {
          for (let j = 0; j < n; j++) bytes[j] = j
        } else if (kind === 'random') {
          for (let j = 0; j < n; j++) {
            seed = (Math.imul(seed, 1664525) + 1013904223) | 0
            bytes[j] = seed >>> 24
          }
        } else for (let j = 0; j < n; j++) bytes[j] = j % 2 ? 255 : 0
        lap()
        const file = new Blob([bytes])
        const r = raw(new Uint8Array(await file.arrayBuffer()), 'bench', { ...defaults, rate: 24e6 })
        lap()
        const levels = buildIndex(r.data)
        lap()
        for (let i = 0; i < 100; i++) nearest(r.data, levels, Math.floor((i * n) / 100), 0)
        lap()
        const words =
          kind === 'SPI'
            ? spi(r.data, r.rate, { ...defaultConfig.spi, cs: -1 })
            : uart(r.data, r.rate, { ...defaultConfig.uart, baud: kind === 'UART' ? 3e6 : 115200 })
        lap()
        for (const [from, factor] of [
          [0, 1],
          [0.5, 0.1],
          [0.65, 0.1],
        ]) {
          draw(
            ctx,
            1100,
            r,
            { start: Math.floor(n * from), span: Math.floor(n * factor) },
            levels,
            43,
            words,
            12,
            103,
            30,
            [],
            false,
          )
          ctx.getImageData(0, 0, 1, 1)
          lap()
        }
        const bin = new Blob([r.data])
        await bin.arrayBuffer()
        lap()
        return [...times, performance.memory?.usedJSHeapSize / 1048576 || 0, words.length]
      },
      { n, kind },
    )
  await run(10000, 'UART')
  const results = []
  for (const n of [10000, 100000, 1e6, 5e6, 1e7, 24e6, 32e6]) {
    for (const kind of ['sparse', 'dense', 'alternating', 'random', 'UART', 'SPI']) {
      const rows = []
      for (let i = 0; i < 3; i++) rows.push(await run(n, kind))
      const med = rows[0].map(
        (_, j) =>
          +rows
            .map((r) => r[j])
            .sort((a, b) => a - b)[1]
            .toFixed(3),
      )
      console.log(n, kind, med.join(' '))
      results.push([n, kind, ...med])
    }
  }
  await writeFile(
    'docs/m02/benchmark.csv',
    'bytes,pattern,generate_ms,import_ms,index_ms,nearest100_ms,decode_ms,draw_ms,zoom_ms,pan_ms,export_ms,heap_MiB,records\n' +
      results.map((row) => row.join(',')).join('\n') +
      '\n',
  )
} finally {
  await browser.close()
  await server.close()
}
