import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const out = process.env.SCREENSHOTS || 'playwright-report'
await mkdir(out, { recursive: true })
const server = await preview({
  base: '/web/',
  preview: { host: '127.0.0.1', port: 4197, strictPort: true },
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const client = await page.context().newCDPSession(page)
const result = { errors: [], frames: [], memory: [], overflow: [], themes: [] }
page.on('pageerror', (e) => result.errors.push(e.message))
page.on('console', (e) => {
  if (e.type() === 'error') result.errors.push(e.text())
})
page.setDefaultTimeout(12000)
const b = (name) => page.getByRole('button', { name, exact: true })
const label = (name) => page.getByLabel(name, { exact: true })
const title = (name) => page.getByTitle(name, { exact: true })
const close = () => page.keyboard.press('Escape')
const settled = () => page.locator('.acq-status .green').waitFor()
const viewport = async (width, height) => {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(130)
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (extra > 0) result.overflow.push([width, height, extra])
}
async function shot(name) {
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    return document.fonts.ready
  })
  await page.waitForTimeout(320)
  await page.screenshot({ path: out + '/' + name + '.png', fullPage: true })
}
async function route(k) {
  await page.goto('http://127.0.0.1:4197/web/#' + k)
  await page.waitForFunction(
    (k) => document.querySelector('h1')?.textContent === k,
    {
      stock: 'Kho linh kiện',
      bom: 'Dự án & BOM',
      home: 'Tổng quan',
      logic: 'Phân tích logic',
      scope: 'Máy hiện sóng',
      ohm: 'Máy tính điện tử',
    }[k],
  )
}
async function memory() {
  await page.waitForTimeout(250)
  await client.send('HeapProfiler.collectGarbage')
  const { usedSize, backingStorageSize } = await client.send('Runtime.getHeapUsage')
  const { jsEventListeners, nodes } = await client.send('Memory.getDOMCounters')
  result.memory.push({
    usedSize,
    backingStorageSize,
    jsEventListeners,
    nodes,
    workers: page.workers().length,
  })
}
try {
  await page.addInitScript(() => {
    window.tasks = []
    new PerformanceObserver((list) =>
      window.tasks.push(...list.getEntries().map((e) => Math.round(e.duration))),
    ).observe({ type: 'longtask', buffered: true })
  })
  await route('stock')
  await shot('inventory-empty')
  await route('bom')
  await shot('bom-empty')
  await route('logic')
  await settled()
  await b('Kênh').click()
  await shot('settings')
  await close()
  await b('Nhập tệp').click()
  await page
    .locator('dialog input[type=file]')
    .setInputFiles({ name: 'bad.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b\n1,x') })
  await b('Xem trước').click()
  await page.locator('dialog [role=alert]').waitFor()
  await shot('invalid')
  await close()
  await viewport(844, 390)
  await shot('landscape')
  await viewport(320, 568)
  await shot('narrow')
  for (const [w, h] of [
    [320, 568],
    [360, 800],
    [390, 844],
    [412, 915],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await viewport(w, h)
    await viewport(h, w)
  }
  await viewport(1440, 900)
  for (let i = 0; i < 4; i++) {
    await route('logic')
    await settled()
    for (const id of [1, 7, 11, 0]) await label('Mở mô phỏng').selectOption(String(id))
    await settled()
    await label('Cạnh').selectOption(i % 2 ? 'edge' : 'rise')
    await label('Mẫu A').fill(String(120 + i))
    await title('Bảng điều khiển').click()
    await title('Bảng điều khiển').click()
    const startTheme = await page.evaluate(() => performance.now())
    await title('Giao diện sáng').click()
    await title('Giao diện tối').click()
    result.themes.push(Math.round((await page.evaluate(() => performance.now())) - startTheme))
    await b('Nhập tệp').click()
    await page.locator('dialog input[type=file]').evaluate((el, i) => {
      const bytes = new Uint8Array(1e6)
      for (let j = 0; j < bytes.length; j++) bytes[j] = j % 32 < 16 ? 255 : 0
      const dt = new DataTransfer()
      dt.items.add(new File([bytes], 'stress' + i + '.bin'))
      el.files = dt.files
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }, i)
    await b('Xem trước').click()
    await b('Mở bản ghi').click()
    await settled()
    await b('Phiên đo').click()
    await b('Lưu phiên mới').click()
    await page.getByText('Đã lưu phiên mới.').waitFor()
    await b('Mở phiên').first().click()
    await page
      .locator('.record-name strong')
      .filter({ hasText: 'stress' + i + '.bin' })
      .waitFor()
    await settled()
    await title('Phóng to').click()
    const frames = await page.evaluate(async () => {
      const el = document.querySelector('.wavegrid canvas'),
        x = el.getBoundingClientRect().left + 100
      let prev = performance.now()
      const deltas = []
      for (let j = 0; j < 32; j++) {
        await new Promise(requestAnimationFrame)
        const t = performance.now()
        if (j > 1) deltas.push(+(t - prev).toFixed(2))
        prev = t
        el.dispatchEvent(
          new WheelEvent('wheel', {
            clientX: x,
            deltaX: 4,
            deltaY: j % 2 ? -5 : 5,
            cancelable: true,
          }),
        )
      }
      return deltas
    })
    result.frames.push(...frames)
    await viewport(1366, 768)
    await viewport(1440, 900)
    await route('home')
    await memory()
    console.log(i, result.memory.at(-1))
  }
  result.longTasks = await page.evaluate(() => window.tasks)
  console.log('overflow', result.overflow, 'errors', result.errors)
  assert.deepEqual(result.errors, [])
  assert(result.memory.every((m) => m.workers === 0))
  if (!process.env.BASELINE) assert.deepEqual(result.overflow, [])
} finally {
  await writeFile(out + '/stability.json', JSON.stringify(result, null, 2) + '\n')
  await browser.close()
  await server.close()
}
