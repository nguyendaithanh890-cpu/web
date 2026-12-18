import { expect, it } from 'vitest'
import { divider, led, ohm, parallel, rc, resistor, series } from './math'
it('đọc 4, 5, 6 vòng kể cả hệ số âm', () => {
  expect(resistor([4, 7, 2, 10])).toMatchObject({ value: 4700, error: 5 })
  expect(resistor([1, 0, 2, 11, 1]).value).toBeCloseTo(1.02)
  expect(resistor([2, 2, 0, 3, 2, 6])).toMatchObject({ value: 220000, error: 2, temperature: 10 })
  expect(() => resistor([0, 7, 2, 1])).toThrow()
})
it('giải ba dạng định luật Ohm', () => {
  expect(ohm('V', 0.02, 100)).toBe(2)
  expect(ohm('R', 2, 0.02)).toBe(100)
  expect(ohm('I', 2, 100)).toBe(0.02)
})
it('chia áp không tải', () => expect(divider(12, 2000, 1000)).toBe(4))
it('tổng trực tiếp và tổng nghịch đảo', () => {
  expect(series([1, 2, 3])).toBe(6)
  expect(parallel([100, 200])).toBeCloseTo(66.6667)
  expect(parallel([1e-6, 1e-6])).toBeCloseTo(5e-7, 12)
  expect(series([1e-6, 2e-6])).toBeCloseTo(3e-6, 12)
})
it('hạn dòng LED', () => expect(led(5, 2, 0.02)).toBe(150))
it('tần số cắt RC', () => expect(rc(1e3, 1e-6)).toBeCloseTo(159.155))
it('loại đầu vào không hợp lệ', () => {
  for (const run of [
    () => led(2, 3, 1),
    () => series([]),
    () => rc(0, 1),
    () => parallel([NaN]),
    () => divider(1, -1, 2),
    () => ohm('I', Infinity, 2),
  ])
    expect(run).toThrow()
})
it('normalizes extreme yet representable ratios without intermediate overflow', () => {
  expect(parallel([1e-310, 1e-310])).toBe(5e-311)
  expect(divider(10, 1e308, 1e308)).toBe(5)
  expect(divider(1e300, 1e300, 1e-40)).toBe(1e-40)
  expect(rc(1e308, 1e-308)).toBeCloseTo(0.15915494309189535, 14)
})
it('decimal input, exponent, kV, display units and rejection of malformed values', async () => {
  const { quantity, format } = await import('./math')
  expect(quantity('1,25e-3', 1000)).toBe(1.25)
  expect(quantity(' .75 ', 1)).toBe(0.75)
  for (const s of ['', '-1', '0', '1,2.3', '0xff', 'NaN', '1e9999', 'Infinity'])
    expect(() => quantity(s, 1)).toThrow()
  for (const [u, prefixes] of [
    ['F', ['p', 'n', 'µ', 'm', '']],
    ['A', ['µ', 'm', '']],
    ['V', ['m', '', 'k']],
    ['Ω', ['', 'k', 'M']],
    ['Hz', ['', 'k', 'M']],
    ['W', ['m', '']],
  ] as const) {
    for (const prefix of prefixes) {
      const power = ['p', 'n', 'µ', 'm', '', 'k', 'M'].indexOf(prefix) - 4
      expect(format(2 * 10 ** (power * 3), u)).toBe('2 ' + prefix + u)
    }
  }
  expect(format(999.99999, 'Hz')).toBe('1 kHz')
  expect(format(NaN, 'Hz')).toBe('—')
})
it('recovers a subnormal cutoff when the time constant exceeds MAX_VALUE', () => {
  expect(rc(1e308, 2) * 1e308).toBeCloseTo(0.07957747154594767, 14)
})
it('avoids an overflowing voltage-to-resistance ratio at a subnormal divider tap', () => {
  const tiny = Number.MIN_VALUE
  expect(divider(1e308, 1e-8, tiny)).toBeCloseTo((1e308 * tiny) * 1e8, 19)
})
