import { it, expect } from 'vitest'
import { defaultConfig as cfg, maxWords } from './decode/types'
import { uart } from './decode/uart'
import { spi } from './decode/spi'
import { i2c } from './decode/i2c'
import { measure } from './capture/measure'
import { capture, inversion, viewport } from './capture/model'
import { Ring, matches, initialTrigger } from './capture/trigger'
import { activity, buildIndex, nearest } from './capture/indexing'
import { csv, defaults, exportCsv, raw } from './capture/files'
import { deserialize, serialize, fresh, validate } from './capture/session'
import { analyze } from './capture/analysis'

const seed = 0x25c0ffee
function random(i: number) {
  let x = Math.imul(seed + i, 2654435761) >>> 0
  return (n: number) => {
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    return Math.floor(((x >>> 0) * n) / 4294967296)
  }
}
function check(ok: boolean, i: number, what: string) {
  if (!ok) throw Error(what + ' seed ' + (seed + i))
}
const rates = [1, 2, 4, 8, 12, 16, 24].map((x) => x * 1e6)
const bauds = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600]
// Independent time-domain oracle, with phase expressed in sample periods.
function serial(data: number[], ratio: number, phase: number, gap = 0) {
  const bits =
    '111' +
    data
      .map(
        (x) =>
          '0' + x.toString(2).padStart(8, '0').split('').reverse().join('') + '1' + '1'.repeat(gap),
      )
      .join('') +
    '111'
  const s = new Uint8Array(Math.floor(bits.length * ratio))
  for (let j = 0; j < bits.length; j++)
    if (bits[j] === '1')
      s.fill(1, Math.max(0, Math.ceil(j * ratio - phase)), Math.ceil((j + 1) * ratio - phase))
  return s
}
it('UART independent 11 × 7 × 5 phases and 8 bytes', () => {
  const truth = [0, 255, 85, 170, 195, 1, 128, 33]
  let passed = 0,
    invalid = 0
  for (const baud of bauds)
    for (const rate of rates) {
      const ratio = rate / baud
      if (ratio < 2) {
        expect(() => uart(new Uint8Array(8), rate, { ...cfg.uart, baud })).toThrow()
        invalid++
        continue
      }
      for (const phase of [0, 0.16, 0.5, 0.76, 0.99]) {
        const words = uart(serial(truth, ratio, phase), rate, { ...cfg.uart, baud })
        expect(
          words.map((w) => w.error || w.value),
          [baud, rate, phase].join('/'),
        ).toEqual(truth)
        passed += words.length
      }
    }
  expect([passed, invalid]).toEqual([3040, 1])
}, 30000)
it('1000 jittered UART streams, inversion, drift, gaps and clipping', () => {
  for (let i = 0; i < 1000; i++) {
    const rnd = random(i),
      rate = rates[rnd(7)],
      baud = bauds[rnd(11)]
    if (rate / baud < 8) {
      check(
        !!analyze(new Uint8Array(10), {
          rate,
          config: { ...cfg, uart: { ...cfg.uart, baud } },
          invert: 0,
          channel: 0,
          idle: true,
          page: 0,
          trigger: initialTrigger,
        }).warning,
        i,
        'undersampling',
      )
      continue
    }
    const truth = [rnd(256), rnd(256), rnd(256), rnd(256)]
    const s = serial(truth, (rate / baud) * (1 + (rnd(201) - 100) / 10000), rnd(100) / 100, rnd(5))
    const inv = rnd(2)
    if (inv) for (let j = 0; j < s.length; j++) s[j] ^= 1
    const words = uart(s, rate, { ...cfg.uart, baud, invert: !!inv })
    check(words.length === 4 && words.every((w, j) => !w.error && w.value === truth[j]), i, 'UART')
    const cut = s.subarray(Math.floor((rate / baud) * 6), s.length - Math.floor((rate / baud) * 8))
    check(
      uart(cut, rate, { ...cfg.uart, baud, invert: !!inv }).every(
        (w) => w.at >= 0 && w.at < w.end && w.end <= cut.length,
      ),
      i,
      'UART cut',
    )
  }
}, 30000)
it('seed 633405422, early start at negative 0.97% bit-period drift', () => {
  const truth = [92, 5, 22, 68]
  const w = uart(serial(truth, (8e6 / 1200) * 0.9903, 0.32), 8e6, { ...cfg.uart, baud: 1200 })
  expect(w.map((x) => x.value)).toEqual(truth)
  expect(w[0].end).toBeLessThanOrEqual(w[1].at)
})
it('UART resync after a clipped start, wrong baud and recovery across an idle gap', () => {
  const bytes = serial([0x33, 0x8c, 0x56], 12, 0.2, 14).slice(70)
  expect(
    uart(bytes, 120000, { ...cfg.uart, baud: 10000 })
      .slice(-2)
      .map((w) => w.value),
  ).toEqual([140, 86])
  expect(uart(bytes, 120000, { ...cfg.uart, baud: 14300 }).map((w) => w.value)).not.toEqual([
    140, 86,
  ])
})
it('1000 SPI transfers with independent bit order, polarity, select and variable clock', () => {
  for (let i = 0; i < 1000; i++) {
    const rnd = random(i),
      bits = 4 + (i % 29),
      mode = i % 4,
      activeHigh = !!(i & 4),
      lsb = !!(i & 8)
    const tx = rnd(2 ** bits),
      rx = rnd(2 ** bits),
      idle = mode & 2,
      cs = activeHigh ? 4 : 0
    const s = [idle | (cs ^ 4), idle | cs]
    for (let j = 0; j < bits; j++) {
      const p = lsb ? j : bits - 1 - j
      const v = cs | ((tx >>> p) & 1) | (((rx >>> p) & 1) << 3)
      const edge = idle ^ (mode % 2 ? 0 : 2)
      s.push(v | (edge ^ 2))
      for (let k = rnd(4); k >= 0; k--) s.push(v | edge)
    }
    s.push(idle | cs, idle | (cs ^ 4))
    const c = { ...cfg.spi, bits, mode, activeHigh, lsb }
    const words = spi(Uint8Array.from(s), rates[i % 7], c)
    check(
      words.length === 1 && words[0].value === tx && words[0].miso === rx && !words[0].error,
      i,
      'SPI',
    )
  }
  expect(spi(Uint8Array.of(4, 0, 1, 4), 1e6, cfg.spi)).toEqual([])
})
it('SPI reaching the analysis cap is not a missing CS release', () => {
  const s = new Uint8Array(maxWords * 8 + 3)
  s[0] = 4
  for (let j = 2; j < s.length - 1; j += 2) s[j] = 2
  s[s.length - 1] = 4
  expect(spi(s, 1e6, { ...cfg.spi, bits: 4 }).at(-1)?.error).toBeUndefined()
})
it('1000 I²C writes and reads, stretching, ACK/NACK, partial start', () => {
  for (let i = 0; i < 1000; i++) {
    const rnd = random(i),
      addr = rnd(128),
      data = rnd(256),
      rw = i % 2,
      nack = rnd(2)
    const s = [3, 2, 0]
    for (const v of [addr * 2 + rw, data]) {
      for (const bit of v.toString(2).padStart(8, '0') + (s.length === 3 ? '0' : String(nack))) {
        for (let k = rnd(7); k >= 0; k--) s.push(+bit)
        s.push(+bit + 2, +bit)
      }
    }
    s.push(0, 2, 3)
    const words = i2c(Uint8Array.from(s), cfg.i2c)
    check(
      words.length === 4 &&
        words[1].value === addr * 2 + rw &&
        words[2].value === data &&
        words[2].info === (nack ? 'NACK' : 'ACK') &&
        words[3].info === 'STOP',
      i,
      'I2C',
    )
    check(!!i2c(Uint8Array.from(s.slice(5)), cfg.i2c)[0].error, i, 'clipped I2C')
  }
})
it('1000 sample streams, chunks, transitions, mapping, timing, metrics, lossless files', async () => {
  for (let i = 0; i < 1000; i++) {
    const rnd = random(i),
      rate = rates[i % 7],
      n = 20 + rnd(170),
      ch = rnd(8),
      mask = 1 << ch
    const s = Uint8Array.from(
      { length: n },
      (_, k) => [0, 255, 255 * (k % 2), k === 64 ? mask : 0, rnd(256), k % 39 ? 0 : 255, k][i % 7],
    )
    const original = s.slice(),
      r = capture(s, rate, 'seed', 'IMPORTED_FILE')
    const levels = buildIndex(s),
      edges = Array.from(s.keys()).filter((k) => k && (s[k] ^ s[k - 1]) & mask)
    const m = measure(s, rate, ch),
      hit = matches(s, { ...initialTrigger, ch, kind: 'edge' })
    check(
      m.edges === edges.length &&
        hit.count === edges.length &&
        hit.items.every((v, j) => v === edges[j]),
      i,
      'edges',
    )
    check((m.frequency ?? 0) >= 0 && (m.duty ?? 0) >= 0 && (m.duty ?? 0) <= 100, i, 'metrics')
    const k = rnd(n),
      end = k + 1 + rnd(n - k)
    check(
      !!(activity(s, levels, k, end) & mask) === edges.some((x) => x >= k && x < end),
      i,
      'index',
    )
    check(
      !edges.length ||
        Math.abs(nearest(s, levels, k, ch) - k) === Math.min(...edges.map((x) => Math.abs(k - x))),
      i,
      'nearest',
    )
    check(Math.round((k / rate) * rate) === k, i, 'time')
    const ring = new Ring(n, rate, { ...initialTrigger, kind: 'off' })
    for (let j = 0; j < n;) {
      const step = 1 + rnd(23)
      ring.push(s.subarray(j, j + step))
      j += step
    }
    check(ring.read().every((v, j) => v === s[j]) && ring.count === n, i, 'ring')
    r.lines[ch].inverted = true
    check(inversion(r.lines) === mask, i, 'invert')
    r.lines[ch].inverted = false
    const restored = deserialize(await serialize(fresh(r)).arrayBuffer()).record
    const exported = await exportCsv(r).text()
    const q = csv(exported, 'csv', defaults)
    const mapped = csv(exported, 'csv', { ...defaults, order: String(ch + 3) })
    check(
      restored.data.length === n &&
        q.data.length === n &&
        s.every(
          (v, j) =>
            v === original[j] &&
            v === restored.data[j] &&
            v === q.data[j] &&
            mapped.data[j] === ((v >> ch) & 1),
        ) &&
        !inversion(r.lines),
      i,
      'files',
    )
    viewport(n, k, end - k)
    check(measure(s, rate, ch).high === m.high, i, 'view')
  }
}, 30000)
it('raw reordering preserves caller bytes, CSV labels remain stable', async () => {
  const s = Uint8Array.of(1, 2)
  const r = raw(s, 'bytes', { ...defaults, reverse: true })
  expect([...s]).toEqual([1, 2])
  expect([...r.data]).toEqual([128, 64])
  const round = async () => csv(await exportCsv(r).text(), 'r', defaults)
  expect((await round()).lines[0].name).toBe(r.lines[0].name)
})
it('rejects broken data buffers and unsafe session settings', () => {
  const r = fresh(capture(Uint8Array.of(1, 2), 1e6, 'x', 'SIMULATION'))
  expect(() =>
    validate({ ...r, record: { ...r.record, data: [1, 2] as unknown as Uint8Array } }),
  ).toThrow()
  r.settings.config.spi.bits = 40
  expect(() => validate(r)).toThrow()
})

it('worker reuses only matching analysis stages and discards previous buffers', async () => {
  const { createAnalysis } = await import('./capture/analysis')
  const run = createAnalysis()
  const q = {
    rate: 1e6,
    config: cfg,
    channel: 0,
    trigger: initialTrigger,
    invert: 0,
    idle: true,
    page: 0,
  }
  const first = serial([0x55], 1e6 / 115200, 0)
  const a = run(first, q),
    b = run(first, { ...q, channel: 1 })
  expect(b.words).toBe(a.words)
  expect(b.hits).toBe(a.hits)
  expect(b.metrics.edges).toBe(0)
  const c = run(new Uint8Array(first.length), q)
  expect(c.words).toHaveLength(0)
  expect(c.metrics.edges).toBe(0)
  expect(c.hits.count).toBe(0)
})
it('batch trigger equals streaming detector for both polarities, inversion and holdoff', async () => {
  const { detector } = await import('./capture/trigger')
  const data = Uint8Array.from({ length: 300 }, (_, i) => i ^ (i >> 1))
  for (const kind of ['rise', 'fall', 'edge', 'manual', 'off'] as const)
    for (const holdoff of [0, 1, 6, 15])
      for (const inv of [0, 255]) {
        const trigger = { ...initialTrigger, kind, holdoff }
        const accept = detector(trigger)
        const hits = Array.from(data.keys()).filter((i) => accept(data[i] ^ inv, i))
        for (const page of [0, 1, 2])
          expect(matches(data, trigger, page, inv)).toEqual({
            count: hits.length,
            items: hits.slice(page * 32, page * 32 + 32),
          })
      }
})

it('draw preserves a single-pixel pulse and inserts no edges into a quiet zoom', async () => {
  const { draw, pad } = await import('./view/render')
  const s = new Uint8Array(240000)
  s[65535] = 1
  const r = capture(s, 24e6, 'pulse', 'IMPORTED_FILE', [], 1)
  const index = buildIndex(s)
  const calls: number[][] = [],
    path: number[][] = []
  const ctx = {
    fillRect: (...v: number[]) => calls.push(v),
    lineTo: (...v: number[]) => path.push(v),
    moveTo() {},
    stroke() {},
    beginPath() {},
    fillText() {},
  } as unknown as CanvasRenderingContext2D
  const paint = (start: number, span: number) =>
    draw(ctx, 1000, r, { start, span }, index, 40, [], -1, -1, -1, [], false)
  const before = measure(s, r.rate, 0)
  paint(0, s.length)
  expect(calls.some(([x, y, w, h]) => x === 273 && y > pad && w === 1 && h > 20)).toBe(true)
  paint(5000, 100)
  expect(new Set(path.map((p) => p[1])).size).toBe(1)
  path.length = 0
  paint(65530, 10)
  expect(path.map((a) => a[0])).toEqual([500, 500, 600, 600, 1000])
  expect(measure(s, r.rate, 0)).toEqual(before)
  expect(s.reduce((a, b) => a + b, 0)).toBe(1)
})

it('dims dense channel colors in light mode without running a filter per segment', async () => {
  const { draw } = await import('./view/render')
  const data = Uint8Array.from({ length: 2048 }, (_, i) => (i >> 3) & 1)
  const r = capture(data, 1e6, 'alternating', 'SIMULATION', [], 1)
  r.lines[0].color = '#ff8000'
  const colors = new Set<string>()
  const ctx = {
    set filter(value: string) {
      throw Error('Unexpected per-segment filter ' + value)
    },
    fillStyle: '',
    fillRect() {
      colors.add(this.fillStyle)
    },
  }
  for (const light of [true, false]) {
    colors.clear()
    draw(
      ctx as unknown as CanvasRenderingContext2D,
      512,
      r,
      { start: 0, span: data.length },
      buildIndex(data),
      40,
      [],
      -1,
      -1,
      -1,
      [],
      light,
      true,
    )
    expect(colors.has(light ? '#a65300' : '#ff8000')).toBe(true)
    expect(r.lines[0].color).toBe('#ff8000')
  }
})
