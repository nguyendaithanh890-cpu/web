import { check } from '../capture/model'
export type UsbInfo = {
  productName?: string
  vendorId: number
  productId: number
  configurations?: readonly unknown[]
}
export type UsbState =
  | 'UNSUPPORTED'
  | 'DISCONNECTED'
  | 'REQUESTING_PERMISSION'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'CONFIGURING'
  | 'CAPTURING'
  | 'STOPPING'
  | 'ERROR'
export interface Transport {
  select(): Promise<UsbInfo>
  rates(info: UsbInfo): number[]
  open(): Promise<void>
  configure(rate: number): Promise<void>
  start(): Promise<void>
  stop(): Promise<void>
  close(): Promise<void>
}
export function browserTransport(): Transport | undefined {
  const api = (
    navigator as Navigator & { usb?: { requestDevice(o: { filters: unknown[] }): Promise<UsbInfo> } }
  ).usb
  if (!api) return
  const blocked = async () => {
    throw Error('Chưa có giao thức USB đã xác minh cho thiết bị này.')
  }
  return {
    select: () => api.requestDevice({ filters: [] }),
    rates: () => [],
    open: blocked,
    configure: blocked,
    start: blocked,
    stop: blocked,
    close: async () => {},
  }
}
export class UsbAdapter {
  private info?: UsbInfo
  private configured = false
  private current: UsbState
  private disposed = false
  constructor(private transport?: Transport) {
    this.current = transport ? 'DISCONNECTED' : 'UNSUPPORTED'
  }
  get state() {
    return this.current
  }
  isSupported() {
    return !!this.transport
  }
  getDeviceInfo() {
    return this.info
  }
  getCapabilities() {
    return this.info && this.transport ? this.transport.rates(this.info) : []
  }
  private async step(
    from: UsbState[],
    during: UsbState,
    to: UsbState,
    action: (t: Transport) => Promise<void>,
  ) {
    check(
      !this.disposed && this.transport && from.includes(this.current),
      'Trạng thái USB không hợp lệ.',
    )
    this.current = during
    try {
      await action(this.transport)
      if (!this.disposed) this.current = to
    } catch (e) {
      this.current = 'ERROR'
      throw e
    }
  }
  requestDevice() {
    return this.step(['DISCONNECTED'], 'REQUESTING_PERMISSION', 'DISCONNECTED', async (t) => {
      this.info = undefined
      this.info = await t.select()
    })
  }
  connect() {
    return this.step(['DISCONNECTED'], 'CONNECTING', 'CONNECTED', async (t) => {
      check(this.getCapabilities().length, 'Chưa xác minh giao thức. Chỉ xem được descriptor.')
      await t.open()
    })
  }
  configure(rate: number) {
    return this.step(['CONNECTED'], 'CONFIGURING', 'CONNECTED', async (t) => {
      check(this.getCapabilities().includes(rate), 'Tốc độ chưa hỗ trợ.')
      await t.configure(rate)
      this.configured = true
    })
  }
  startCapture() {
    return this.step(['CONNECTED'], 'CONFIGURING', 'CAPTURING', async (t) => {
      check(this.configured, 'Chưa cấu hình.')
      await t.start()
    })
  }
  stopCapture() {
    return this.step(['CAPTURING'], 'STOPPING', 'CONNECTED', (t) => t.stop())
  }
  async disconnect() {
    if (this.current === 'CAPTURING') await this.stopCapture()
    await this.step(['CONNECTED', 'ERROR'], 'STOPPING', 'DISCONNECTED', (t) => t.close())
    this.configured = false
  }
  async dispose() {
    try {
      if (['CONNECTED', 'CAPTURING', 'ERROR'].includes(this.current)) await this.disconnect()
    } finally {
      this.disposed = true
      this.current = this.transport ? 'DISCONNECTED' : 'UNSUPPORTED'
    }
  }
}
