import { it, expect } from 'vitest'
import { generate, protocols, decode, edge } from './protocol'
it.each(protocols)('giải mã mẫu %s và phát hiện bit thay đổi', (proto) => {
  const data = [0xa0, 0xff, 0, 1, 0x58]
  const s = generate(proto, data)
  expect(decode(proto, s).map((w) => w.value)).toEqual(data)
  const firstBit = proto === 'UART' ? 24 : proto === 'SPI' ? 16 : 20
  for (let i = firstBit; i < firstBit + 8; i++) s[i] ^= 1
  expect(decode(proto, s)[0].value).toBe(data[0] ^ (proto === 'UART' ? 1 : 128))
})
it('trigger theo kênh và hướng', () => {
  const s = Uint8Array.of(0, 1, 2, 3, 1)
  expect(edge(s, 1, true)).toBe(2)
  expect(edge(s, 1, false)).toBe(4)
  expect(edge(s, 7, true)).toBe(-1)
})
it('lấy địa chỉ 7 bit, hướng truyền và ACK từ SDA', () => {
  const capture = generate('I2C', [0xa1, 0x41])
  expect(decode('I2C', capture)[0].info).toBe('Địa chỉ 0x50 · Đọc · ACK')
  capture[20 + 8 * 8 + 4] |= 1
  expect(decode('I2C', capture)[0].info).toContain('NACK')
})
