import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const server = await preview({
  base: '/web/',
  preview: { host: '127.0.0.1', port: 4183, strictPort: true },
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
try {
  const url = 'http://127.0.0.1:4183/web/'
  const errors = []
  const out = process.env.SCREENSHOTS
  if (out) await mkdir(out, { recursive: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  page.setDefaultTimeout(4500)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const title = (name) => page.getByTitle(name, { exact: true })
  const input = (name) => page.getByLabel(name, { exact: true })
  const text = (name) => page.getByText(name, { exact: true }).first().waitFor()
  async function route(id) {
    await page.goto(url + '#' + id)
    await page.waitForFunction(
      (k) => document.querySelector('h1')?.textContent === k,
      {
        scope: 'Máy hiện sóng',
        home: 'Tổng quan',
        logic: 'Phân tích logic',
        stock: 'Kho linh kiện',
        bom: 'Dự án & BOM',
      }[id] || 'Máy tính điện tử',
    )
  }
  async function shot(name) {
    if (!out) return
    await page.evaluate(() => {
      window.scrollTo(0, 0)
      return document.fonts.ready
    })
    await page.waitForTimeout(350)
    await page.screenshot({ path: join(out, name + '.png'), fullPage: true })
  }
  async function download(btn) {
    const [file] = await Promise.all([page.waitForEvent('download'), btn.click()])
    return readFile(await file.path())
  }
  await page.goto(url)
  await page.waitForSelector('canvas')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await shot('desktop')
  await button('Dừng').click()
  const png = await download(title('Lưu ảnh PNG'))
  assert.equal(png.subarray(1, 4).toString(), 'PNG')
  const canvas = page.locator('canvas')
  const trace = () => canvas.evaluate((c) => c.toDataURL())
  const frame = await trace()
  await page.waitForTimeout(90)
  assert.equal(frame, await trace())
  await button('PWM').click()
  await input('Duty cycle').fill('25')
  await input('Duty cycle').press('Enter')
  assert.notEqual(frame, await trace())
  await button('CH2').click()
  await input('Tần số').fill('750')
  await input('Tần số').press('Enter')
  await text('750 Hz')
  await input('Hiện CH2').click()
  await text('—')
  await input('Volt/div').selectOption('2')
  await input('Time/div').selectOption('0.001')
  await title('Kéo con trỏ A và B để đo').click()
  const before = await page.locator('.cursor-read').textContent()
  await canvas.click({ position: { x: 160, y: 100 } })
  assert.notEqual(before, await page.locator('.cursor-read').textContent())
  await title('Phóng to').click()
  await page.keyboard.press('Escape')
  await button('Đặt lại').click()
  await text('2 kHz')
  await title('Thu gọn thanh bên').click()
  await title('Mở thanh bên').click()
  await title('Giao diện sáng').click()
  await shot('light')
  await title('Giao diện tối').click()
  console.log('OK scope, cursors, PNG, theme, navigation')
  await page.keyboard.press('Control+k')
  await input('Tìm kiếm').fill('dinh luat')
  await input('Tìm kiếm').press('Enter')
  await button('Tìm R').click()
  await input('V').fill('10')
  await text('500 Ω')
  await input('I').fill('0')
  await page.locator('.result .danger').waitFor()
  await route('colors')
  await button('6 vòng').click()
  await input('Chữ số 1').selectOption('1')
  await text('1.7 kΩ ±1%')
  await shot('calculator')
  await title('Yêu thích phép tính').click()
  await route('led')
  await text('150 Ω')
  await route('cap')
  await button('Nối tiếp').click()
  await text('50 µF')
  await button('Thêm linh kiện').click()
  await text('33.3333 µF')
  console.log('OK shortcuts, formulas, invalid inputs, favorites')
  await route('logic')
  await button('I2C').click()
  await input('Dữ liệu HEX (1–32 byte)').fill('A0 50')
  await button('Tạo tín hiệu').click()
  await text('0xA0 · Địa chỉ 0x50 · Ghi · ACK')
  await button('0x50 · ACK').click()
  // The former fixed 4× zoom clipped part of this 65-sample frame.
  const viewport=await page.locator('.wavegrid canvas').evaluate(c=>({start:+c.dataset.start,span:+c.dataset.span}))
  assert(viewport.span<184&&viewport.start<=96&&viewport.start+viewport.span>=161)
  await input('Cạnh').selectOption('fall')
  await page.locator('button').filter({ hasText: 'Tới ' }).click()
  await button('Xuất').click()
  const csv = await download(button('Xuất CSV'))
  await page.keyboard.press('Escape')
  assert(csv.toString().includes('D0 SDA,D1 SCL'))
  assert(csv.toString().split('\n').length > 140)
  await button('SPI').click()
  await button('Tạo tín hiệu').click()
  await text('0x9F · MOSI')
  await shot('logic')
  console.log('OK protocols, trigger, zoom, CSV')
  await route('stock')
  await button('Thêm linh kiện').click()
  await input('Tên linh kiện').fill('Điện trở 1k')
  await input('Mã linh kiện').fill('R1')
  await input('Số lượng').fill('3')
  await input('Đơn giá (₫)').fill('500')
  await button('Lưu linh kiện').click()
  await title('Sửa R1').click()
  await input('Vị trí lưu trữ').fill('A2')
  await button('Lưu linh kiện').click()
  await text('A2')
  await input('Lọc kho').selectOption('ok')
  await text('Không có linh kiện phù hợp.')
  await input('Lọc kho').selectOption('low')
  await input('Tìm linh kiện').fill('dien tro')
  await text('R1')
  const stock = await download(button('Xuất CSV'))
  assert(stock.toString().includes('R1,Điện trở 1k,3,500,A2'))
  await page
    .locator('input[type=file]')
    .setInputFiles({
      name: 'sample.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(stock.toString().replace('R1', 'R2')),
    })
  await text('R2')
  await title('Xóa R2').click()
  await button('Xác nhận xóa').click()
  await route('bom')
  await page.getByText('Tạo dự án', { exact: true }).click()
  await input('Tên dự án').fill('Bo kiểm thử')
  await button('Lưu dự án').click()
  await input('Số lượng').fill('7')
  await button('Thêm vào BOM').click()
  await text('3 · Thiếu 4')
  await text('Tổng 3.500 ₫')
  await input('Cần R1').fill('9')
  await input('Cần R1').press('Enter')
  await text('Tổng 4.500 ₫')
  assert((await download(button('Xuất BOM'))).toString().includes('R1,Điện trở 1k,9,500,4500'))
  await route('home')
  await text('1.500 ₫')
  await shot('dashboard')
  await page.reload()
  await page.locator('main a[href="#colors"]').waitFor()
  await page.getByRole('link', { name: /Bo kiểm thử.*4.500/ }).waitFor()
  await route('stock')
  await title('Xóa R1').click()
  await page
    .locator('dialog')
    .getByText(/Hãy gỡ/)
    .waitFor()
  await page.keyboard.press('Escape')
  console.log('OK stock, import/export, BOM, persistence, deletion guard')
  await context.setOffline(true)
  await page.reload()
  await text('R1')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('stock-mobile')
  await title('Mở menu').click()
  await page.locator('nav a[href="#scope"]').click()
  await button('Dừng').click()
  await button('Đặt lại').click()
  await page.reload()
  await page.waitForSelector('canvas')
  await shot('mobile')
  for (const width of [320, 390, 768, 820, 1024, 1280]) {
    await page.setViewportSize({ width, height: 844 })
    for (const id of ['scope', 'logic', 'stock', 'bom', 'home', 'colors', 'divider']) {
      await route(id)
      await page.waitForTimeout(60)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.equal(overflow, 0, id + ' overflow ' + overflow + ' at ' + width)
    }
  }
  assert.deepEqual(errors, [])
  console.log('OK offline reload under /web/, mobile menu, 42 viewport/route checks')
} finally {
  await browser.close()
  await server.close()
}
