// One byte per block of 64, then 16x coarser levels. A bit is set when
// any transition occurs in the block, including its left boundary.
export type Levels = Uint8Array[]
export function buildIndex(data: Uint8Array) {
  const first = new Uint8Array(Math.ceil(data.length / 64))
  // A block changes iff at least one byte differs from the preceding level.
  for (let b = 0; b < first.length; b++) {
    const start = b * 64,
      end = Math.min(data.length, start + 64)
    const level = data[start ? start - 1 : 0]
    let changed = 0
    for (let i = start; i < end; i++) changed |= data[i] ^ level
    first[b] = changed
  }
  const levels = [first]
  let last = first
  while (last.length > 16) {
    const next = new Uint8Array(Math.ceil(last.length / 16))
    for (let i = 0; i < last.length; i++) next[i >> 4] |= last[i]
    levels.push(next)
    last = next
  }
  return levels
}
export function activity(data: Uint8Array, levels: Levels, start: number, end: number) {
  let i = start,
    mask = 0
  while (i < end) {
    let block = 64,
      level = -1
    while (level + 1 < levels.length && i % block === 0 && i + block <= end) {
      level++
      block *= 16
    }
    if (level < 0) {
      if (i) mask |= data[i] ^ data[i - 1]
      i++
    } else {
      block /= 16
      mask |= levels[level][i / block]
      i += block
    }
    if (mask === 255) return mask
  }
  return mask
}
export function nearest(s: Uint8Array, levels: Levels, pos: number, ch: number) {
  const mask = 1 << ch
  let best = pos,
    distance = Infinity
  // Descend nonempty blocks near the requested sample first.
  function visit(level: number, start: number, end: number) {
    const unit = level < 0 ? 1 : 64 * 16 ** level
    const pivot = Math.max(start, Math.min(end - 1, Math.floor(pos / unit)))
    for (let d = 0; d < end - start; d++) {
      if ((d - 1) * unit > distance) break
      for (const i of d ? [pivot - d, pivot + d] : [pivot]) {
        if (i < start || i >= end) continue
        if (level < 0) {
          if (i && (s[i] ^ s[i - 1]) & mask && Math.abs(i - pos) < distance) {
            distance = Math.abs(i - pos)
            best = i
          }
        } else if (levels[level][i] & mask) {
          const stride = level ? 16 : 64
          visit(
            level - 1,
            i * stride,
            Math.min((i + 1) * stride, level ? levels[level - 1].length : s.length),
          )
        }
      }
    }
  }
  if (levels.length) visit(levels.length - 1, 0, levels.at(-1)!.length)
  return best
}
