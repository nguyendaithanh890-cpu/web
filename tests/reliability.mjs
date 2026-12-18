import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'

const current = resolve('dist')
const start = (outDir) =>
  preview({
    configFile: false,
    base: '/web/',
    build: { outDir },
    preview: { host: '127.0.0.1', port: 4198, strictPort: true },
  })
const url = 'http://127.0.0.1:4198/web/'
let server = await start(process.env.OLD_DIST ? resolve(process.env.OLD_DIST) : current)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
})
const errors = []
context.on('page', (p) => {
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  p.setDefaultTimeout(25000)
})
const page = await context.newPage()
const shot = async (name) => {
  if (process.env.SCREENSHOTS)
    await page.screenshot({ path: process.env.SCREENSHOTS + '/' + name + '.png', fullPage: true })
}
const b = (name) => page.getByRole('button', { name, exact: true })
const title = (name) => page.getByTitle(name, { exact: true })
const label = (name) => page.getByLabel(name, { exact: true })
const stable = () => page.locator('.acq-status .green').waitFor()
const saved = (p) => p.locator('.storage svg.green').waitFor({ state: 'attached' })
const store = (p, patch) =>
  p.evaluate(
    (patch) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('keyval-store')
        req.onsuccess = () => {
          const db = req.result
          const tx = db.transaction('keyval', 'readwrite'),
            s = tx.objectStore('keyval')
          const get = s.get('xax-v1')
          get.onsuccess = () => {
            if (patch) s.put({ ...get.result, ...patch }, 'xax-v1')
          }
          tx.oncomplete = () => {
            db.close()
            resolve(get.result)
          }
          tx.onabort = () => reject(tx.error)
        }
        req.onerror = () => reject(req.error)
      }),
    patch,
  )
try {
  await page.goto(url + '#logic')
  await stable()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await title('Giao diện sáng').click()
  await saved(page)
  await store(page, {
    parts: [{ id: 'a', code: 'R1', name: 'test', qty: 3, price: 5, location: 'B' }],
    projects: [{ id: 'p', name: 'BOM', updated: 5, items: { a: 2 } }],
  })
  await page.reload()
  await stable()
  const legacy = await store(page)
  await b('Phiên đo').click()
  await label('Tên phiên').fill('Phiên cũ')
  await b('Lưu phiên mới').click()
  await page.getByText('Đã lưu phiên mới.').waitFor()
  await page.keyboard.press('Escape')
  if (process.env.OLD_DIST) {
    const before = await page.evaluate(() => document.querySelector('script[type=module]').src)
    await server.close()
    server = await start(current)
    await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready
      const changed = new Promise((yes, no) => {
        const timeout = setTimeout(() => no(Error('worker upgrade timeout')), 15000)
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          () => {
            clearTimeout(timeout)
            yes()
          },
          { once: true },
        )
      })
      await Promise.all([reg.update(), changed])
    })
    await context.setOffline(true)
    await page.reload()
    await stable()
    assert.notEqual(
      await page.evaluate(() => document.querySelector('script[type=module]').src),
      before,
    )
    await context.setOffline(false)
    console.log('OK two distinct production bundles upgraded and booted offline')
  }
  assert.deepEqual(await store(page), legacy)
  const other = await context.newPage()
  await other.goto(url + '#logic')
  await other.locator('.acq-status .green').waitFor()
  await b('Phiên đo').click()
  await other.getByRole('button', { name: 'Phiên đo', exact: true }).click()
  await other.getByText('Phiên cũ', { exact: true }).waitFor()
  page.once('dialog', (d) => d.accept('Mới'))
  await title('Đổi tên').click()
  await page.locator('.session-row b').filter({ hasText: 'Mới' }).waitFor()
  other.once('dialog', (d) => d.accept())
  await other.getByTitle('Xóa phiên').click()
  await other.getByText(/Phiên đã thay đổi/).waitFor()
  await other.keyboard.press('Escape')
  await b('Mở phiên').click()
  await page.locator('.record-name strong').filter({ hasText: 'Mới' }).waitFor()
  await title('Giao diện tối').click()
  await saved(page)
  const next = await store(page)
  assert.equal(next.light, false)
  await other.getByTitle('Giao diện tối').click()
  await other.getByRole('alert').filter({ hasText: 'tab khác' }).waitFor()
  assert.deepEqual(await store(other), next)
  await other.close()
  console.log('OK atomic session rename, stale delete, stale tab write, preserved BOM')
  await b('Bản ghi').click()
  await page.locator('.ins-body textarea').fill('Giữ bản ghi')
  await page.locator('.acq-status').filter({ hasText: 'Chưa lưu' }).waitFor()
  page.once('dialog', (d) => d.dismiss())
  await label('Mở mô phỏng').selectOption('7')
  assert.equal(await page.locator('.ins-body textarea').inputValue(), 'Giữ bản ghi')
  await page.goto(url + '#ohm')
  await b('Tìm R').click()
  await label('V').fill('1,5e1')
  await page.getByText('750 Ω', { exact: true }).waitFor()
  await page.goto(url + '#logic')
  await stable()
  assert.equal(await page.locator('.record-name strong').innerText(), 'Mới')
  await b('Bản ghi').click()
  assert.equal(await page.locator('.ins-body textarea').inputValue(), 'Giữ bản ghi')
  await title('Bố cục làm việc').click()
  await label('Chiều rộng bảng điều khiển').fill('330')
  await shot('layout')
  await b('Xong').click()
  await title('Toàn màn hình').click()
  assert.equal(await page.locator('header').isVisible(), false)
  await page.keyboard.press('Escape')
  await page.goto(url + '#ohm')
  await label('V').waitFor()
  assert.equal(await label('V').inputValue(), '1,5e1')
  await page.goto(url + '#logic')
  await stable()
  assert.equal(Math.round((await page.locator('.inspector').boundingBox()).width), 330)
  await title('Bố cục làm việc').click()
  await b('Khôi phục bố cục').click()
  await b('Xong').click()
  await page.goto(url + '#scope')
  await label('Biên độ').fill('0')
  await label('Biên độ').press('Enter')
  await page.getByText('0.00 V', { exact: true }).first().waitFor()
  await title('Bảng điều khiển').click()
  assert(!(await page.locator('.controls').isVisible()))
  await title('Bảng điều khiển').click()
  console.log('OK notes, draft, layout, fullscreen, decimal comma, 0 V')
  // Hold a file read across navigation. An edit made meanwhile must survive.
  await page.goto(url + '#stock')
  await title('Sửa R1').waitFor()
  await page.evaluate(() => {
    const original = File.prototype.text
    File.prototype.text = async function () {
      File.prototype.text = original
      await new Promise((resolve) => {
        window.finishRead = resolve
      })
      return original.call(this)
    }
  })
  await page.locator('input[type=file]').setInputFiles({
    name: 'delayed.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Mã,Tên,Số lượng,Đơn giá,Vị trí\nR2,Test,1,5,B'),
  })
  await page.waitForFunction(() => !!window.finishRead)
  await page.goto(url + '#home')
  await page.getByRole('heading', { name: 'Tổng quan', exact: true }).waitFor()
  await page.goto(url + '#stock')
  await title('Sửa R1').click()
  await label('Số lượng').fill('11')
  await b('Lưu linh kiện').click()
  await saved(page)
  await page.evaluate(() => window.finishRead())
  await title('Sửa R2').waitFor()
  await saved(page)
  const updated = await store(page)
  assert.equal(updated.parts.find((p) => p.code === 'R1').qty, 11)
  assert.deepEqual(updated.projects, legacy.projects)
  assert.equal(updated.parts.length, 2)
  console.log('OK delayed CSV across navigation preserves edits and BOM')

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  mobile.on('pageerror', (e) => errors.push(e.message))
  await mobile.goto(url + '#logic')
  await mobile.locator('.acq-status .green').waitFor({ state: 'attached' })
  const canvas = mobile.locator('.wavegrid canvas')
  const number = async (name) => Number(await canvas.getAttribute('data-' + name))
  const total = await number('span')
  await canvas.press('=')
  assert((await number('span')) < total)
  await canvas.press('Home')
  assert.equal(await number('span'), total)
  await canvas.scrollIntoViewIfNeeded()
  await mobile.waitForTimeout(350)
  const box = await canvas.boundingBox()
  const client = await mobile.context().newCDPSession(mobile)
  const touch = (type, ...positions) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: positions.map((x, id) => ({ x: box.x + box.width * x, y: box.y + 108, id })),
    })
  const scroll = await mobile.evaluate(() => window.scrollY)
  await touch('touchStart', 0.4, 0.6)
  await touch('touchMove', 0.15, 0.85)
  await touch('touchEnd')
  await mobile.waitForFunction(
    (total) => +document.querySelector('.wavegrid canvas').dataset.span < total,
    total,
  )
  const origin = await number('start')
  await touch('touchStart', 0.75)
  await touch('touchMove', 0.45)
  await touch('touchEnd')
  await mobile.waitForFunction(
    (x) => +document.querySelector('.wavegrid canvas').dataset.start !== x,
    origin,
  )
  assert.equal(await mobile.evaluate(() => window.scrollY), scroll)
  await touch('touchStart', 0.45)
  await mobile.locator('dialog[open]').waitFor({ timeout: 3000 })
  await touch('touchEnd')
  await mobile.keyboard.press('Escape')
  await mobile.locator('dialog[open]').waitFor({ state: 'detached' })
  await mobile.close()
  console.log('OK keyboard zoom, touch pinch, pan, long press at DPR 2')
  const broken = await context.newPage()
  await broken.goto(url + '#home')
  await broken.locator('h1').waitFor()
  await store(broken, { projects: [{ id: 'x', items: null }] })
  const damaged = await store(broken)
  await broken.reload()
  await broken.getByRole('alert').waitFor()
  await broken.getByTitle('Giao diện sáng').click()
  assert.deepEqual(await store(broken), damaged)
  await broken.close()
  for (const reason of ['unavailable', 'quota', 'abort']) {
    const isolated = await browser.newPage()
    isolated.on('pageerror', (e) => errors.push(e.message))
    console.log('Storage scenario', reason)
    await isolated.addInitScript((mode) => {
      if (mode === 'unavailable')
        indexedDB.open = () => {
          throw new DOMException('Unavailable', 'InvalidStateError')
        }
      else {
        const put = IDBObjectStore.prototype.put
        IDBObjectStore.prototype.put = function (...args) {
          if (mode === 'quota') throw new DOMException('Quota', 'QuotaExceededError')
          const req = put.apply(this, args)
          this.transaction.abort()
          return req
        }
      }
    }, reason)
    await isolated.goto(url + '#home')
    await isolated.getByTitle('Giao diện sáng').click()
    await isolated.getByRole('alert').waitFor()
    if (reason !== 'unavailable') assert.equal(await store(isolated), undefined)
    await isolated.close()
  }
  assert.deepEqual(errors, [])
  console.log('OK corrupt data, unavailable IndexedDB, quota rejection, transaction abort')
} catch (e) {
  console.log(
    errors,
    await page
      .locator('body')
      .innerText()
      .then((t) => t.slice(0, 350)),
  )
  throw e
} finally {
  await browser.close()
  await server.close()
}
