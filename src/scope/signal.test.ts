import { expect, it } from 'vitest'
import { defaults, sample, shapes, metrics } from './signal'
it.each(shapes)('đo cả thành phần DC, sóng %s', (shape) => {
  const c = { ...defaults[0], shape, duty: 23 }
  const data = Array.from({ length: 10000 }, (_, i) => sample(c, (i + 0.5) / 10000 / c.frequency))
  expect(metrics(c).rms).toBeCloseTo(Math.sqrt(data.reduce((s, x) => s + x * x, 0) / data.length), 5)
  expect(metrics(c).vpp).toBeCloseTo(Math.max(...data) - Math.min(...data), 2)
  expect(sample(c, -0.00062)).toBeCloseTo(sample(c, 0.00038))
})
