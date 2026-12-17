import { expect, it } from 'vitest'
import { importParts, exportParts, total } from './data'
const p = { id: 'a', name: 'Tụ, "A"', code: 'C1', qty: 3, price: 2000, location: 'Kệ 1' }
it('giữ nguyên ký tự đặc biệt khi xuất và nhập kho', () => {
  const csv = exportParts([p])
  expect(importParts(csv, [])[0]).toMatchObject({ name: p.name, qty: 3, code: p.code })
  expect(() => importParts(csv, [p])).toThrow()
  expect(() => importParts(exportParts([p, { ...p, code: 'C2', qty: -1 }]), [])).toThrow()
})
it('tính chi phí BOM theo số lượng yêu cầu', () => {
  expect(total({ items: { a: 8 }, id: '1', name: 'test', updated: 0 }, [p])).toBe(16000)
})
it('ngăn công thức trong ô CSV', () => {
  expect(exportParts([{ ...p, name: '=2+2' }])).toContain("'=2+2")
})
