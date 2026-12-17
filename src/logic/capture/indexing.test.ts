import { it, expect } from 'vitest'
import { buildIndex, nearest, activity } from './indexing'
it('subpixel activity and nearest transitions across blocks', () => {
  const d = new Uint8Array(100000)
  d[65000] = 128
  const l = buildIndex(d)
  expect(activity(d, l, 3, 90000)).toBe(128)
  expect(activity(d, l, 3, 65000)).toBe(0)
  expect(nearest(d, l, 22, 7)).toBe(65000)
  expect(nearest(d, l, 90000, 7)).toBe(65001)
  expect(nearest(d, l, 500, 0)).toBe(500)
})
