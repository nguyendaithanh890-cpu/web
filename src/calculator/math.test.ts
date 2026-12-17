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
