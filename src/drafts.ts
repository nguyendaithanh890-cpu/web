import { useLayoutEffect, useState } from 'react'

// Only fixed tool keys. A tab keeps the most recent value while the tool is
// unmounted, releasing its observers, canvases, workers and animation frames.
const drafts = new Map<string, unknown>()
export function useDraft<T>(key: string, initial: T) {
  const pair = useState<T>(() => (drafts.has(key) ? (drafts.get(key) as T) : initial))
  const [value] = pair
  useLayoutEffect(() => {
    drafts.set(key, value)
  }, [key, value])
  return pair
}
export function pendingCapture() {
  return drafts.get('logic.dirty') === true
}
