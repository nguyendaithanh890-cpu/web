import Papa from 'papaparse'
import type { Tool } from '../tools'

export type Part = {
  id: string
  name: string
  code: string
  qty: number
  price: number
  location: string
}
export type Project = { id: string; name: string; updated: number; items: Record<string, number> }
export type Lab = {
  parts: Part[]
  projects: Project[]
  stars: Tool[]
  light: boolean
  collapsed: boolean
}
export type Store = { lab: Lab; save: (patch: Partial<Lab>) => void }
export const empty: Lab = { parts: [], projects: [], stars: [], light: false, collapsed: false }
export const low = 5
// Also works on a LAN development server outside a secure context.
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
export function validPart(p: Part) {
  return (
    p.name.trim() &&
    p.code.trim() &&
    Number.isSafeInteger(p.qty) &&
    p.qty >= 0 &&
    Number.isFinite(p.price) &&
    p.price >= 0 &&
    Number.isSafeInteger(Math.ceil(p.qty * p.price))
  )
}
const headers = ['Mã', 'Tên', 'Số lượng', 'Đơn giá', 'Vị trí']
export function exportParts(parts: Part[]) {
  return Papa.unparse(
    { fields: headers, data: parts.map((p) => [p.code, p.name, p.qty, p.price, p.location]) },
    { escapeFormulae: true },
  )
}
export function importParts(text: string, existing: Part[]) {
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: 'greedy', delimiter: ',' })
  const [head, ...rows] = parsed.data
  if (parsed.errors.length || !rows.length || JSON.stringify(head) !== JSON.stringify(headers))
    throw Error('CSV cần dòng đầu “' + headers.join(',') + '” và dữ liệu phân cách bằng dấu phẩy.')
  const codes = new Set(existing.map((p) => p.code.toLowerCase()))
  return rows.map((row, i) => {
    const [code, name, q, price, location] = row.map((s) => s.trim())
    const p = { id: newId(), code, name, qty: Number(q), price: Number(price), location }
    if (row.length !== 5 || !q || !price || !validPart(p) || codes.has(code.toLowerCase()))
      throw Error('Dòng ' + (i + 2) + ' sai dữ liệu hoặc trùng mã. Chưa nhập dòng nào.')
    codes.add(code.toLowerCase())
    return p
  })
}
export function projectParts(project: Project, parts: Part[]) {
  return parts.filter((p) => project.items[p.id]).map((p) => ({ ...p, count: project.items[p.id] }))
}
export function total(project: Project, parts: Part[]) {
  return projectParts(project, parts).reduce((a, p) => a + p.count * p.price, 0)
}
export const money = (v: number) => v.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' ₫'
