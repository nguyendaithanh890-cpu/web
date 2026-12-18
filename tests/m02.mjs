import { testSerial } from './serial.mjs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'
// Deliver a byte-distinct copy of the built worker for the update lifecycle check.
let upgrade = false
const sw = await readFile('dist/sw.js', 'utf8')
const server = await preview({
  plugins: [
    {
      name: 'test-worker-update',
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if (!upgrade || req.url !== '/web/sw.js') return next()
          res.setHeader('Content-Type', 'application/javascript')
          res.setHeader('Cache-Control', 'no-store')
          res.end(sw + '\n// update test')
        })
      },
    },
  ],
  base: '/web/',
  preview: { host: '127.0.0.1', port: 4187, strictPort: true },
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const out = process.env.SCREENSHOTS
const button = (name) => page.getByRole('button', { name, exact: true })
const label = (name) => page.getByLabel(name, { exact: true })
const text = (name) => page.getByText(name, { exact: true }).first().waitFor()
const close = () => page.keyboard.press('Escape')
const wave = page.locator('.wavegrid canvas')
const settled = () => page.locator('.acq-status .green').waitFor()
async function shot(name, fullPage = true) {
  if (!out) return
  await mkdir(out, { recursive: true })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(230)
  await page.screenshot({ path: join(out, name + '.png'), fullPage })
}
const upload = async (name, buffer) => {
  await page
    .locator('dialog input[type=file]')
    .setInputFiles({ name, mimeType: 'application/octet-stream', buffer })
  await button('Xem trước').click()
}
async function readStore(write = false) {
  return page.evaluate(
    async (write) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('keyval-store')
        req.onsuccess = () => {
          const store = req.result.transaction('keyval', 'readwrite').objectStore('keyval')
          const get = store.get('xax-v1')
          get.onsuccess = () => {
            if (write)
              store.put(
                {
                  ...get.result,
                  parts: [{ id: 'r', code: 'R7', name: 'R', price: 1, qty: 4, location: 'A' }],
                  projects: [{ id: 'b', name: 'M01', updated: 42, items: { r: 2 } }],
                },
                'xax-v1',
              )
            store.transaction.oncomplete = () => {
              req.result.close()
              resolve(get.result)
            }
          }
          get.onerror = reject
        }
      }),
    write,
  )
}
try {
  page.setDefaultTimeout(15000)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'usb', { value: undefined })
  })
  await page.goto('http://127.0.0.1:4187/web/#logic')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await settled()
  await page.getByTitle('Giao diện sáng').click()
  await page.getByTitle('Giao diện tối').click()
  await readStore(true)
  await page.reload()
  await settled()
  const before = await readStore()
  await label('Mở mô phỏng').selectOption('1')
  await page.locator('.record-name strong').filter({ hasText: 'ESP32 boot log' }).waitFor()
  await label('Baud rate').fill('9600')
  await text('96.000')
  await label('TX').selectOption('1')
  await label('TX').selectOption('0')
  await button('Dùng 115200 baud').click()
  assert.equal(await label('Baud rate').inputValue(), '115200')
  await button('0x45 · 8N1').first().waitFor()
  await shot('uart')
  await page.getByTitle('Phóng to', { exact: true }).click()
  const start = await wave.getAttribute('data-start')
  const box = await wave.boundingBox()
  await page.mouse.move(box.x + box.width * 0.4, box.y + 140)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.55, box.y + 140, { steps: 5 })
  await page.mouse.up()
  assert.notEqual(await wave.getAttribute('data-start'), start)
  await label('Mẫu A').fill('77')
  await label('Mẫu B').fill('888')
  await page.getByText(/Δ 811 mẫu/).waitFor()
  await button('0x45 · 8N1').first().click()
  assert.equal(+(await wave.getAttribute('data-start')), 0)
  await button('Đo lường').click()
  await text('Xung dương TB')
  await shot('measurement')
  await button('Giải mã').click()
  await label('Mở mô phỏng').selectOption('7')
  await text('0x9F · MOSI')
  await text('MISO 0xC3')
  await shot('spi')
  await label('Mở mô phỏng').selectOption('11')
  await text('RESTART')
  await shot('i2c')
  await button('Terminal').click()
  await button('ASCII').click()
  await label('Tìm kết quả').fill('75')
  await page.locator('mark').waitFor()
  await button('Dữ liệu giải mã').click()
  console.log('OK UART SPI I2C, pan, zoom, A/B, measurements, search')
  await button('Nhập tệp').click()
  await upload('bad.csv', Buffer.from('a,b\n1,7'))
  await page.getByRole('alert').filter({ hasText: 'Dòng 2' }).waitFor()
  await upload('slow.csv', Buffer.from('1,0\n'.repeat(800000)))
  await button('Hủy nhập').click()
  await upload('trace.csv', Buffer.from('time_s,A,B\n0,0,1\n0.000001,1,0\n0.000002,1,1'))
  await button('Mở bản ghi').waitFor()
  await shot('import', false)
  await button('Mở bản ghi').click()
  await text('trace.csv')
  await settled()
  await button('Xuất').click()
  const [outCsv] = await Promise.all([page.waitForEvent('download'), button('Xuất CSV').click()])
  assert((await readFile(await outCsv.path(), 'utf8')).includes('0,0,0,1'))
  await close()
  await button('Nhập tệp').click()
  await upload('raw.bin', Buffer.from([1, 0, 1, 0, 0, 0, 0, 1]))
  await button('Mở bản ghi').click()
  await text('raw.bin')
  await button('Phiên đo').click()
  await label('Tên phiên').fill('Dữ liệu thử')
  await button('Lưu phiên mới').click()
  await button('Nhân bản').click()
  await text('Dữ liệu thử (bản sao)')
  await shot('sessions', false)
  page.once('dialog', (d) => d.accept())
  await button('Xóa phiên').first().click()
  await page.waitForFunction(() => document.querySelectorAll('.session-row').length === 1)
  await page.reload()
  await button('Phiên đo').click()
  await button('Mở phiên').click()
  await page.locator('.record-name strong').filter({ hasText: 'Dữ liệu thử' }).waitFor()
  assert.equal(await wave.getAttribute('data-span'), '8')
  assert.deepEqual(await readStore(), before)
  await button('Thiết bị').click()
  await shot('devices', false)
  await button('WebUSB').click()
  await text('Trình duyệt không hỗ trợ WebUSB.')
  await close()
  console.log(
    'OK bad file, cancellation, rapid CSV then raw, export, session duplicate/delete, reopen, M01 storage, USB fallback',
  )
  if (process.env.SIGROK_FIXTURES) {
    await button('Nhập tệp').click()
    await upload('spi.sr', await readFile(join(process.env.SIGROK_FIXTURES, 'spi.sr')))
    await button('Mở bản ghi').click()
    await text('spi.sr')
    assert.equal(await wave.getAttribute('data-span'), '500')
  }
  await button('Nhập tệp').click()
  await page.locator('dialog input[type=file]').evaluate((el) => {
    const bytes = new Uint8Array(24000000)
    bytes[6000000] = 1
    const dt = new DataTransfer()
    dt.items.add(new File([bytes], 'large.bin'))
    el.files = dt.files
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await button('Xem trước').click()
  await button('Mở bản ghi').click()
  await text('large.bin')
  await settled()
  assert.equal(await wave.getAttribute('data-span'), '24000000')
  await page.getByTitle('Bám cạnh CH0').click()
  await label('Mẫu A').fill('100')
  assert.equal(await label('Mẫu A').inputValue(), '6000000')
  console.log('OK 24M worker import, analysis, edge snap')
  await testSerial(page)
  upgrade = true
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    const previous = navigator.serviceWorker.controller
    const changed = new Promise((resolve, reject) => {
      const expiry = setTimeout(() => reject(Error('No service worker upgrade')), 8000)
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        () => {
          clearTimeout(expiry)
          if (!navigator.serviceWorker.controller || previous === navigator.serviceWorker.controller)
            reject(Error('Worker unchanged'))
          else resolve()
        },
        { once: true },
      )
    })
    await Promise.all([reg.update(), changed])
  })
  assert.deepEqual(await readStore(), before)
  console.log('OK service worker update and M01 IndexedDB')
  await context.setOffline(true)
  page.once('dialog', (d) => d.accept())
  await page.reload()
  await settled()
  await text('0x48 · 8N1')
  await shot('analyzer')
  for (const light of [false, true]) {
    if (light) await page.getByTitle('Giao diện sáng').click()
    for (const [width, height] of [
      [360, 800],
      [390, 844],
      [430, 932],
      [768, 1024],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height })
      await page.waitForTimeout(120)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0)
      if (width === 390 || width === 1366 || (!light && width === 768))
        await shot('logic-' + width + (light ? '-light' : ''))
      if (width <= 390) {
        assert(await page.locator('.layout-actions > button svg').first().isVisible())
      }
      if (width === 390) {
        await page.getByTitle('Bảng điều khiển').click()
        await page.locator('dialog').getByText('Đo lường', { exact: true }).click()
        await page.locator('dialog').getByText('Xung dương TB', { exact: true }).waitFor()
        await close()
      }
    }
  }
  await button('Nhập tệp').click()
  await upload('offline.bin', Buffer.from([0, 1, 0]))
  await button('Mở bản ghi').click()
  await text('offline.bin')
  await settled()
  assert.equal(page.workers().filter((w) => w.url().includes('analysis.worker')).length, 1)
  const closed = page.workers().map((w) => w.waitForEvent('close', { timeout: 6000 }))
  await page.evaluate(() => {
    location.hash = 'home'
  })
  await Promise.all(closed)
  assert.equal(page.workers().length, 0)
  console.log('OK dedicated workers released on exit')
  assert.deepEqual(errors, [])
  console.log('OK /web/ offline workers, both themes, mobile drawer, 16 layouts, no console errors')
} catch (e) {
  console.log(errors)
  await shot('failure', false)
  throw e
} finally {
  await browser.close()
  await server.close()
}
