import { expect, it } from 'vitest'
import { capacity } from './model'
import { matches, initialTrigger, Ring, type Trigger } from './trigger'
import { measure } from './measure'
const data = Uint8Array.of(0, 1, 0, 1, 1, 1, 0, 1)
it.each([
  ['rise', [1, 3, 7]],
  ['fall', [2, 6]],
  ['edge', [1, 2, 3, 6, 7]],
  ['long', [6]],
  ['short', [2]],
  ['pattern', [0, 2, 6]],
  ['high', [1, 3, 7]],
  ['manual', [0]],
  ['off', []],
] as const)('trigger %s', (kind, items) => {
  expect(matches(data, { ...initialTrigger, kind, width: 2, pattern: 'XXXXXXX0' }).items).toEqual(items)
})
it('paging, holdoff, no edge', () => {
  expect(matches(data, { ...initialTrigger, ch: 3 }).count).toBe(0)
  expect(matches(data, { ...initialTrigger, holdoff: 2 }).items).toEqual([1, 7])
  expect(
    matches(
      Uint8Array.from({ length: 70 }, (_, i) => i % 2),
      initialTrigger,
      1,
    ).items,
  ).toEqual([65, 67, 69])
})
it('pre/post trigger across chunks and wraparound', () => {
  const r = new Ring(5, 1e6, { ...initialTrigger, pre: 50 })
  r.push(Uint8Array.of(0, 2, 4, 6, 8))
  expect(r.push(Uint8Array.of(1, 2, 3, 4))).toBe(true)
  expect([...r.read()]).toEqual([6, 8, 1, 2, 3])
  const c = new Ring(3, 1, { ...initialTrigger, kind: 'off' } as Trigger, true)
  c.push(data)
  expect([...c.read()]).toEqual([1, 0, 1])
})
it('measures full periods and ignores partial pulses', () => {
  const m = measure(data, 1000, 0)
  expect(m.period).toBe(0.003)
  expect(m.duty).toBeCloseTo((100 * 4) / 6)
  expect(m.frequency).toBeCloseTo(1000 / 3)
  expect(m.edges).toBe(5)
  expect(measure(Uint8Array.of(0, 1, 0), 3, 0).positive).toBe(1 / 3)
  for (const v of [0, 1]) expect(measure(Uint8Array.of(v, v), 10, 0).frequency).toBeNull()
})
it('guards allocation and rates', () => {
  expect(capacity(240000000, 24e6, 256)).toBe(240000000)
  for (const n of [0, NaN, Infinity, 2 ** 32]) expect(() => capacity(n, 1)).toThrow()
  expect(() => capacity(1, 0)).toThrow()
})
it('handles boundaries in paginated trigger results and pulse truncation', () => {
  const d = Uint8Array.of(1, 1, 1, 0, 1, 1)
  expect(matches(d, { ...initialTrigger, kind: 'long', width: 1 }).count).toBe(0)
  expect(matches(d, { ...initialTrigger, kind: 'manual', manual: 5 }).items).toEqual([5])
  expect(() => matches(d, { ...initialTrigger, kind: 'pattern', pattern: 'XXX' })).toThrow()
})
