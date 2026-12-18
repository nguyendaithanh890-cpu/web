import { expect, it } from 'vitest'
import { defaults, sample, shapes, metrics } from './signal'
it.each(shapes)('đo cả thành phần DC, sóng %s', (shape) => {
  const c = { ...defaults[0], shape, duty: 23 }
  const data = Array.from({ length: 10000 }, (_, i) => sample(c, (i + 0.5) / 10000 / c.frequency))
  expect(metrics(c).rms).toBeCloseTo(Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length), 5)
  expect(metrics(c).vpp).toBeCloseTo(Math.max(...data) - Math.min(...data), 2)
  expect(sample(c, -0.00062)).toBeCloseTo(sample(c, 0.00038))
})
it('PWM AC, total RMS and DC match independent two-level formulas', () => {
  for (const duty of [0, 0.01, 1, 25, 50, 99, 99.99, 100]) {
    const c = { ...defaults[0], shape: 'PWM' as const, offset: -7, amplitude: 3, duty }
    const p = duty / 100,
      m = metrics(c)
    expect(m.dc).toBeCloseTo(-4 * p - 10 * (1 - p), 12)
    expect(m.rms).toBeCloseTo(Math.sqrt(16 * p + 100 * (1 - p)), 12)
    expect(m.ac).toBeCloseTo(Math.hypot((-4 - m.dc) * Math.sqrt(p), (-10 - m.dc) * Math.sqrt(1 - p)), 12)
    expect(m.vpp).toBe(duty === 0 || duty === 100 ? 0 : 6)
  }
})
it('zero amplitude stays at DC at low and high frequency', () => {
  for (const shape of shapes)
    for (const frequency of [1, 10000]) {
      const c = { ...defaults[0], shape, frequency, amplitude: 0, offset: -10 }
      expect(metrics(c)).toMatchObject({ rms: 10, ac: 0, dc: -10, vpp: 0, period: 1 / frequency })
      expect(sample(c, -0.25 / frequency)).toBe(-10)
    }
})
it('matches reference phases with offset and gain, including negative time', () => {
  const phases = [-0.25, 0, 0.25, 0.5, 0.75, 1]
  for (const [shape, expected] of [
    ['Sin', [-1, 0, 1, 0, -1, 0]],
    ['Vuông', [-1, 1, 1, -1, -1, 1]],
    ['Tam giác', [0, -1, 0, 1, 0, -1]],
    ['PWM', [-1, 1, -1, -1, -1, 1]],
  ] as const) {
    const c = { ...defaults[0], shape, frequency: 1024, duty: 25, amplitude: 2, offset: 9 }
    phases.forEach((p, i) => expect(sample(c, p / 1024)).toBeCloseTo(9 + 2 * expected[i], 12))
  }
})
