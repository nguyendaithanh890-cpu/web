// Test-only serial transport. Exercise the built UI without accessing any OS port.
import assert from 'node:assert/strict'
import { crc32 } from 'node:zlib'
export async function testSerial(page) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.evaluate(() => {
    const state = (window.testSerial = { opens: 0, closes: 0, sent: [] })
    Object.defineProperty(navigator, 'serial', {
      configurable: true,
      value: {
        requestPort: async () => ({
          async open() {
            state.opens++
          },
          readable: new ReadableStream({
            start(c) {
              state.reader = c
            },
          }),
          writable: new WritableStream({
            write(d) {
              state.sent.push(new TextDecoder().decode(d))
            },
          }),
          async close() {
            state.closes++
          },
        }),
      },
    })
  })
  await button('Thiết bị').click()
  await button('Chọn và mở cổng').click()
  await button('Ngắt kết nối').waitFor()
  assert.equal(await page.evaluate(() => window.testSerial.sent.length), 0)
  await page.evaluate(() => window.testSerial.reader.enqueue(new TextEncoder().encode('line one')))
  await page.locator('.terminal').filter({ hasText: 'line one' }).waitFor()
  await page.getByPlaceholder('Nhập lệnh').fill('test')
  await button('Gửi').click()
  assert.deepEqual(await page.evaluate(() => window.testSerial.sent), ['test\n'])
  await page.getByLabel('Sức chứa (mẫu)').fill('8')
  await button('Thu mẫu XAX v1').click()
  const bytes = Buffer.from([
    88, 65, 1, 1, 0, 0, 0, 0, 8, 0, 64, 66, 15, 0, 8, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 0, 0, 0, 0,
  ])
  bytes.writeUInt32LE(crc32(bytes.subarray(0, 15)), 15)
  bytes.writeUInt32LE(crc32(bytes.subarray(19, 27)), 27)
  await page.evaluate(
    (data) => {
      const c = window.testSerial.reader
      c.enqueue(Uint8Array.from(data.slice(0, 11)))
      c.enqueue(Uint8Array.from(data.slice(11)))
    },
    [...bytes],
  )
  await button('Mở 8 mẫu').click()
  await page.waitForFunction(() => window.testSerial.closes === 1)
  assert.equal(await page.locator('.wavegrid canvas').getAttribute('data-span'), '8')
  assert.equal(await page.locator('.analyzer .sim').count(), 0)
  console.log('OK Web Serial simulated streams, no automatic write, fragmented packet and close')
}
