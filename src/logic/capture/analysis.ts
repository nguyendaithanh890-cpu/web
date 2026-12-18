import { estimateBaud } from '../decode/baud'
import { uart } from '../decode/uart'
import { spi } from '../decode/spi'
import { i2c } from '../decode/i2c'
import { type Config, type Word, maxWords } from '../decode/types'
import { errorText } from './model'
import { measure } from './measure'
import { matches, type Trigger } from './trigger'
export type Request = {
  data?: Uint8Array
  rate: number
  invert: number
  config: Config
  trigger: Trigger
  page: number
  channel: number
  idle: boolean
}
export function analyze(data: Uint8Array, q: Request) {
  const { rate, config: c, invert, channel } = q
  let words: Word[] = [],
    warning = ''
  try {
    words =
      c.proto === 'UART'
        ? uart(data, rate, c.uart, invert)
        : c.proto === 'SPI'
          ? spi(data, rate, c.spi, invert)
          : i2c(data, c.i2c, invert)
    if (c.proto === 'UART' && rate / c.uart.baud < 8)
      warning = 'Dưới 8 mẫu/bit, có thể sai dữ liệu.'
    if (words.length >= maxWords) warning += ' Chỉ hiện 50.000 mục đầu.'
  } catch (e) {
    warning = errorText(e)
  }
  return {
    estimate:
      c.proto === 'UART'
        ? estimateBaud(data, rate, c.uart.tx >= 0 ? c.uart.tx : c.uart.rx)
        : undefined,
    words,
    warning,
    metrics: measure(data, rate, channel, invert, q.idle),
    hits: matches(data, q.trigger, q.page, invert),
  }
}
