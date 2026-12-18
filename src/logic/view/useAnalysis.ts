import { useLayoutEffect, useRef, useState } from 'react'
import { errorText, inversion, type Capture } from '../capture/model'
import type { Settings } from '../capture/session'
import type { Levels } from '../capture/indexing'
import type { analyze } from '../capture/analysis'
export function useAnalysis(
  r: Capture,
  { config, trigger }: Settings,
  page: number,
  channel: number,
  idle: boolean,
) {
  const worker = useRef<Worker | null>(null),
    loaded = useRef(false),
    token = useRef(0)
  const [levels, index] = useState<Levels>([])
  const [result, set] = useState<ReturnType<typeof analyze>>()
  const [error, warn] = useState('')
  const [busy, wait] = useState(true)
  const invert = inversion(r.lines)
  useLayoutEffect(() => {
    const w = new Worker(new URL('../capture/analysis.worker.ts', import.meta.url), { type: 'module' })
    worker.current = w
    loaded.current = false
    index([])
    set(undefined)
    w.onmessage = ({ data }) => {
      if (w !== worker.current) return
      if (data.levels) index(data.levels)
      else if (data.token === token.current) {
        set(data.result)
        warn(data.error || '')
        wait(false)
      }
    }
    w.onerror = (e) => {
      if (w !== worker.current) return
      warn(e.message || 'Lỗi worker')
      wait(false)
    }
    return () => {
      worker.current = null
      w.terminate()
    }
  }, [r.data])
  useLayoutEffect(() => {
    wait(true)
    warn('')
    const id = ++token.current
    const timer = setTimeout(
      () => {
        try {
          const data = loaded.current ? undefined : r.data.slice()
          worker.current?.postMessage(
            { data, rate: r.rate, invert, config, trigger, page, channel, idle, token: id },
            data ? [data.buffer] : [],
          )
          loaded.current = true
        } catch (e) {
          warn(errorText(e))
          wait(false)
        }
      },
      loaded.current ? 90 : 0,
    )
    return () => clearTimeout(timer)
  }, [r.data, r.rate, invert, config, trigger, page, channel, idle])
  return { levels, result: busy ? undefined : result, error, busy }
}
