import { parseFile, type Options } from './files'
import { errorText } from './model'
self.onmessage = async ({ data: { file, options } }: MessageEvent<{ file: File; options: Options }>) => {
  try {
    const session = await parseFile(file, options)
    self.postMessage({ session }, { transfer: [session.record.data.buffer] })
  } catch (e) {
    self.postMessage({ error: errorText(e) })
  }
}
