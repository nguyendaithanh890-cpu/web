import { newId } from '../../inventory/data'
import { format } from '../../calculator/math'
export const presets = [1000, 10000, 50000, 100000, 200000, 500000, 1e6, 2e6, 4e6, 8e6, 12e6, 16e6, 24e6]
export const sources = [
  'SIMULATION',
  'IMPORTED_FILE',
  'WEB_SERIAL',
  'WEB_USB',
  'LOCAL_BRIDGE',
  'RECORDED_SESSION',
] as const
export type Source = (typeof sources)[number]
export const channels = Array.from({ length: 8 }, (_, i) => i)
const palette = ['#30def5', '#54e5a1', '#ffb555', '#b393ff', '#58a6ff', '#ee84b4', '#bedf66', '#ff8968']
export type Channel = { index: number; name: string; enabled: boolean; inverted: boolean; color: string }
export type Capture = {
  replay?: boolean
  name: string
  source: Source
  rate: number
  data: Uint8Array
  lines: Channel[]
  incomplete: boolean
  created: number
  id: string
  count: number
}
export const mib = 1048576
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message)
}
export function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}
export function capacity(n: number, rate: number, limit = 128) {
  check(Number.isFinite(rate) && rate >= 1 && rate <= 1e9, 'Tốc độ lấy mẫu cần từ 1 Hz đến 1 GHz.')
  check(Number.isSafeInteger(n) && n > 0, 'Số mẫu phải là số nguyên dương.')
  check(
    Number.isFinite(limit) && limit >= 1 && limit <= 256 && n <= limit * mib,
    'Vượt giới hạn bộ nhớ (' + limit + ' MiB, tối đa 256 MiB).',
  )
  return n
}
export function capture(
  data: Uint8Array,
  rate: number,
  name: string,
  source: Source,
  names: string[] = [],
  count = 8,
): Capture {
  capacity(data.length, rate, 256)
  check(Number.isInteger(count) && count >= 1 && count <= 8, 'Cần 1–8 kênh số.')
  return {
    data,
    rate,
    name,
    source,
    created: Date.now(),
    id: newId(),
    incomplete: false,
    count,
    lines: channels.map((index) => ({
      index,
      name: names[index] || 'CH' + index,
      enabled: index < count,
      inverted: false,
      color: palette[index],
    })),
  }
}
export function inversion(lines: Channel[]) {
  return lines.reduce((mask, c) => mask | (Number(c.inverted) << c.index), 0)
}
export const seconds = (n: number) => (Number.isFinite(n) ? format(n, 's') : 'Không đủ dữ liệu')
export const size = (n: number) =>
  Number((n / 1e6).toPrecision(4)) + ' MB / ' + Number((n / mib).toPrecision(4)) + ' MiB'
export type View = { start: number; span: number }
export function viewport(length: number, start: number, span: number): View {
  span = Math.max(1, Math.min(length, Math.round(span)))
  return { start: Math.max(0, Math.min(length - span, Math.round(start))), span }
}
