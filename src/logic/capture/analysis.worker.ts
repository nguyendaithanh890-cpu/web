import { createAnalysis, type Request } from './analysis'
import { buildIndex } from './indexing'
import { errorText } from './model'
const analyze = createAnalysis()
let data: Uint8Array
self.onmessage = ({ data: q }: MessageEvent<Request & { token: number }>) => {
  try {
    if (q.data) {
      data = q.data
      const levels = buildIndex(data)
      self.postMessage({ levels }, { transfer: levels.map((l) => l.buffer) })
    }
    self.postMessage({ result: analyze(data, q), token: q.token })
  } catch (e) {
    self.postMessage({ error: errorText(e), token: q.token })
  }
}
