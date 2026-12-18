import { update } from 'idb-keyval'
import { all } from '../tools'
import { empty, validPart, type Lab } from './data'

export function readLab(data: Lab | undefined): Lab {
  if (data === undefined) return empty
  const bad = () => {
    throw Error('Dữ liệu phòng lab không hợp lệ. Đã khóa ghi để bảo vệ bản gốc.')
  }
  if (
    !data ||
    !Array.isArray(data.parts) ||
    !Array.isArray(data.projects) ||
    !Array.isArray(data.stars) ||
    typeof data.light !== 'boolean' ||
    typeof data.collapsed !== 'boolean' ||
    data.stars.some((id) => !all.includes(id))
  )
    bad()
  const parts = new Set<string>(),
    codes = new Set<string>(),
    projects = new Set<string>()
  for (const p of data.parts) {
    if (
      !p ||
      !p.id ||
      typeof p.id !== 'string' ||
      typeof p.code !== 'string' ||
      typeof p.name !== 'string' ||
      typeof p.location !== 'string' ||
      !validPart(p) ||
      parts.has(p.id) ||
      codes.has(p.code.toLowerCase())
    )
      bad()
    parts.add(p.id)
    codes.add(p.code.toLowerCase())
  }
  for (const p of data.projects) {
    if (
      !p ||
      !p.id ||
      typeof p.id !== 'string' ||
      typeof p.name !== 'string' ||
      !p.name.trim() ||
      !Number.isFinite(p.updated) ||
      projects.has(p.id) ||
      !p.items ||
      typeof p.items !== 'object' ||
      Array.isArray(p.items)
    )
      bad()
    projects.add(p.id)
    for (const [id, n] of Object.entries(p.items))
      if (!parts.has(id) || !Number.isSafeInteger(n) || n <= 0) bad()
  }
  return data
}
export class Conflict extends Error {}

// Compare inside IndexedDB's readwrite transaction, including legacy snapshots
// that have no revision field. Only a committed write may advance the baseline.
export function labWriter(initial: Lab) {
  let committed = initial
  let queue = Promise.resolve()
  return (next: Lab) => {
    const attempt = queue.then(async () => {
      await update<Lab>('xax-v1', (stored) => {
        if (JSON.stringify(readLab(stored)) !== JSON.stringify(committed)) throw new Conflict()
        return readLab(next)
      })
      committed = next
    })
    queue = attempt.catch(() => {})
    return attempt
  }
}
