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
  const factor = shape === 'Sin' ? 1 / 2 : shape === 'Tam giác' ? 1 / 3 : 1
  const mean = shape === 'PWM' ? (2 * duty) / 100 - 1 : 0
  return {
    vpp: 2 * a,
    rms: Math.sqrt(b * b + factor * a * a + 2 * b * a * mean),
    frequency,
    period: 1 / frequency,
  }
}
