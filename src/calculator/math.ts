export function positive(n: number) {
  if (!Number.isFinite(n) || n <= 0) throw Error('Nhập giá trị dương, hữu hạn cho tất cả các ô.')
  return n
}
export function quantity(text: string, factor: number) {
  const value = text.trim()
  if (!/^[+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(value))
    throw Error('Nhập số dương, dùng dấu phẩy hoặc dấu chấm thập phân.')
  return positive(Number(value.replace(',', '.')) * positive(factor))
}
export function series(numbers: number[]) {
  return positive(numbers.map(positive).reduce((a, b) => a + b, 0))
}
export function parallel(numbers: number[]) {
  const min = positive(numbers.reduce((m, n) => Math.min(m, positive(n)), Infinity))
  return positive(min / series(numbers.map((n) => min / n).filter(Boolean)))
}
export function divider(v: number, r1: number, r2: number) {
  positive(v)
  const max = Math.max(positive(r1), positive(r2))
  const ratio = r2 / max
  const divisor = r1 / max + ratio
  if (ratio >= 1e-300) return positive(v * (ratio / divisor))
  // Avoid rounding a subnormal tap ratio to zero before scaling the voltage.
  const scaled = v / max
  return positive((Number.isFinite(scaled) ? scaled * r2 : (v * r2) / max) / divisor)
}
export function led(v: number, vf: number, i: number) {
  if (positive(v) <= positive(vf)) throw Error('Điện áp nguồn phải lớn hơn điện áp thuận LED.')
  return positive((v - vf) / positive(i))
}
export function rc(r: number, c: number) {
  const tau = positive(r) * positive(c)
  const factor = 1 / (2 * Math.PI)
  return positive(Number.isFinite(tau) ? factor / tau : factor / r / c)
}
export function ohm(target: 'V' | 'I' | 'R', a: number, b: number) {
  positive(a)
  positive(b)
  return positive(target === 'V' ? a * b : a / b)
}
export const colors = [
  ['Đen', '#18191c'],
  ['Nâu', '#87472d'],
  ['Đỏ', '#ed3b3b'],
  ['Cam', '#ff8728'],
  ['Vàng', '#ffd633'],
  ['Lục', '#109857'],
  ['Lam', '#1172ce'],
  ['Tím', '#9454cc'],
  ['Xám', '#969ba9'],
  ['Trắng', '#ffffff'],
  ['Nhũ vàng', '#cc9f43'],
  ['Nhũ bạc', '#bec8d0'],
]
export const tolerance: Record<number, number> = {
  1: 1,
  2: 2,
  3: 0.05,
  4: 0.02,
  5: 0.5,
  6: 0.25,
  7: 0.1,
  8: 0.01,
  10: 5,
  11: 10,
}
export const ppm: Record<number, number> = {
  0: 250,
  1: 100,
  2: 50,
  3: 15,
  4: 25,
  5: 20,
  6: 10,
  7: 5,
  8: 1,
}
export function bands(count: number) {
  if (![4, 5, 6].includes(count)) throw Error('Số vòng không hợp lệ')
  const digits = Array.from({ length: count === 4 ? 2 : 3 }, (_, i) => ({
    label: 'Chữ số ' + (i + 1),
    options: colors.map((_, j) => j).slice(i ? 0 : 1, 10),
  }))
  return [
    ...digits,
    { label: 'Hệ số nhân', options: colors.map((_, i) => i) },
    { label: 'Sai số', options: Object.keys(tolerance).map(Number) },
    ...(count === 6 ? [{ label: 'Hệ số nhiệt', options: Object.keys(ppm).map(Number) }] : []),
  ]
}
export function resistor(code: number[]) {
  const layout = bands(code.length)
  if (layout.some((b, i) => !b.options.includes(code[i]))) throw Error('Mã màu không hợp lệ')
  const d = code.length === 4 ? 2 : 3
  const digits = Number(code.slice(0, d).join(''))
  const exponent = code[d] < 10 ? code[d] : 9 - code[d]
  return {
    value: digits * 10 ** exponent,
    digits,
    exponent,
    error: tolerance[code[d + 1]],
    temperature: ppm[code[d + 2]],
  }
}
export function format(n: number, unit: string) {
  if (!Number.isFinite(n)) return '—'
  const powers = ['p', 'n', 'µ', 'm', '', 'k', 'M', 'G', 'T']
  let idx = Math.max(-4, Math.min(4, Math.floor(Math.log10(Math.abs(n) || 1) / 3)))
  if (idx < 4 && Math.abs(Number((n / 10 ** (3 * idx)).toPrecision(6))) >= 1000) idx++
  return Number((n / 10 ** (3 * idx)).toPrecision(6)) + ' ' + powers[idx + 4] + unit
}
