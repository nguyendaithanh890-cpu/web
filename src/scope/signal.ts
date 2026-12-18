export const shapes = ['Sin', 'Vuông', 'Tam giác', 'PWM'] as const
export type Channel = {
  shape: (typeof shapes)[number]
  on: boolean
  frequency: number
  amplitude: number
  offset: number
  duty: number
  scale: number
}
export const defaults: Channel[] = [
  { shape: 'Sin', on: true, frequency: 1000, amplitude: 1.5, offset: 1.75, duty: 50, scale: 1 },
  { shape: 'Vuông', on: true, frequency: 2000, amplitude: 1, offset: -1.75, duty: 35, scale: 1 },
]
export function sample(c: Channel, time: number) {
  const phase = time * c.frequency - Math.floor(time * c.frequency)
  let value: number
  switch (c.shape) {
    case 'Sin':
      value = Math.sin(phase * Math.PI * 2)
      break
    case 'Tam giác':
      value = 1 - 4 * Math.abs(phase - 0.5)
      break
    case 'Vuông':
      value = phase < 0.5 ? 1 : -1
      break
    case 'PWM':
      value = phase < c.duty / 100 ? 1 : -1
      break
  }
  return c.offset + c.amplitude * value
}
export function metrics({ amplitude: a, offset: b, shape, duty, frequency }: Channel) {
  const p = duty / 100
  const dc = shape === 'PWM' ? b + a * (2 * p - 1) : b
  const ac =
    shape === 'PWM'
      ? 2 * a * Math.sqrt(p * (1 - p))
      : a / Math.sqrt(shape === 'Sin' ? 2 : shape === 'Tam giác' ? 3 : 1)
  return {
    vpp: shape === 'PWM' && (p === 0 || p === 1) ? 0 : 2 * a,
    dc,
    ac,
    rms: Math.hypot(dc, ac),
    frequency,
    period: 1 / frequency,
  }
}
