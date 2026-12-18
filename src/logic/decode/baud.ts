// Match transition intervals to a bit grid, allowing one sample of quantization error.
export const baudRates = [
  1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600, 1e6,
]

export function estimateBaud(s: Uint8Array, rate: number, ch: number) {
  if (ch < 0 || ch > 7 || !Number.isFinite(rate)) return
  const widths: number[] = []
  let last = -1
  for (let i = 1; i < Math.min(s.length, 1e6) && widths.length < 512; i++) {
    if (!((s[i] ^ s[i - 1]) & (1 << ch))) continue
    if (last >= 0) widths.push(i - last)
    last = i
  }
  if (widths.length < 16) return
  const candidates = []
  for (const baud of baudRates) {
    const bit = rate / baud
    if (bit < 6) continue
    let one = 0,
      longer = 0,
      residual = 0
    for (const width of widths) {
      const n = Math.round(width / bit)
      const error = Math.abs(width - n * bit)
      if (n < 1 || n > 12 || error > 1 + 0.02 * n * bit) continue
      if (n === 1) one++
      else longer++
      residual += error / (1 + 0.02 * n * bit)
    }
    // Reject harmonics without any one-bit runs and uniform clocks.
    const fit = (one + longer) / widths.length
    if (one >= 3 && longer >= 2 && fit >= 0.8) {
      candidates.push({ baud, fit, score: fit - (0.2 * residual) / widths.length })
    }
  }
  candidates.sort((a, b) => b.score - a.score)
  if (!candidates.length || (candidates[1] && candidates[0].score - candidates[1].score < 0.08))
    return
  const { baud, fit } = candidates[0]
  return {
    baud,
    fit: Math.round(fit * 100),
    confidence: widths.length >= 48 && fit >= 0.95 ? 'cao' : 'vừa',
  }
}
