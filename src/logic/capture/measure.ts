import { check } from './model'
export function measure(s: Uint8Array, rate: number, ch: number, invert = 0, idleHigh = true) {
  check(
    Number.isFinite(rate) && rate > 0 && Number.isInteger(ch) && ch >= 0 && ch < 8,
    'Sai kênh hoặc tốc độ',
  )
  const bit = 1 << ch
  let prev = -1,
    lastRise = -1,
    high = 0,
    rise = 0,
    fall = 0,
    min = Infinity,
    max = 0,
    sum = 0,
    pos = 0,
    neg = 0,
    posN = 0,
    negN = 0
  let cycleSamples = 0,
    cycleHigh = 0,
    cycles = 0,
    highAtRise = 0,
    lastGap = 0
  for (let i = 0; i < s.length; i++) {
    const cur = (s[i] ^ invert) & bit
    if (i && cur !== ((s[i - 1] ^ invert) & bit)) {
      if (prev >= 0) {
        const width = i - prev
        min = Math.min(min, width)
        max = Math.max(max, width)
        sum += width
        lastGap = width
        if (cur) {
          neg += width
          negN++
        } else {
          pos += width
          posN++
        }
      }
      if (cur) {
        rise++
        if (lastRise >= 0) {
          cycles++
          cycleSamples += i - lastRise
          cycleHigh += high - highAtRise
        }
        lastRise = i
        highAtRise = high
      } else fall++
      prev = i
    }
    if (cur) high++
  }
  const span = cycles ? cycleSamples / cycles : 0
  const avg = (n: number, d = 1) => (d > 0 ? n / d / rate : null)
  return {
    frequency: span ? rate / span : null,
    period: span ? avg(span) : null,
    duty: cycleSamples ? (100 * cycleHigh) / cycleSamples : null,
    positive: avg(pos, posN),
    negative: avg(neg, negN),
    rise,
    fall,
    edges: rise + fall,
    min: max ? avg(min) : null,
    max: max ? avg(max) : null,
    average: avg(sum, posN + negN),
    high: avg(high),
    low: avg(s.length - high),
    idle: avg(idleHigh ? high : s.length - high),
    gap: lastGap ? avg(lastGap) : null,
    warning: !!span && span < 8,
  }
}
