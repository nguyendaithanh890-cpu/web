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
export type Store = { lab: Lab; save: (patch: Partial<Lab> | ((current: Lab) => Partial<Lab>)) => void }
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
export function projectParts(project: Project, parts: Part[]) {
  return parts.filter((p) => project.items[p.id]).map((p) => ({ ...p, count: project.items[p.id] }))
}
export function total(project: Project, parts: Part[]) {
  return projectParts(project, parts).reduce((a, p) => a + p.count * p.price, 0)
}
export const money = (v: number) => v.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' ₫'
