// Future acquisition drivers emit timestamped samples, with SI units.
export type Frame = { startSeconds: number; sampleRateHz: number } & (
  { kind: 'analog'; channels: Float32Array[] } | { kind: 'digital'; masks: Uint8Array }
)
export interface SampleSource {
  readonly transport: 'simulation' | 'serial' | 'usb'
  frames(signal: AbortSignal): AsyncIterable<Frame>
}
