import { useDraft } from '../drafts'
import { Plus, X, Star } from 'lucide-react'
import { calculators, tools, type Tool } from '../tools'
import { Title, type Favorite } from '../ui'
import {
  bands,
  quantity,
  colors,
  divider,
  format,
  led,
  ohm,
  parallel,
  rc,
  resistor,
  series,
} from './math'

function ColorCode() {
  const [code, set] = useDraft('calc.colors', [4, 7, 2, 10])
  const result = resistor(code)
  return (
    <>
      <div className="segments">
        {[4, 5, 6].map((n) => (
          <button
            key={n}
            className={code.length === n ? 'selected' : ''}
            onClick={() => set(n === 4 ? [4, 7, 2, 10] : [4, 7, 0, 1, 1, 2].slice(0, n))}
          >
            {n} vòng
          </button>
        ))}
      </div>
      <div className="resistor">
        <div>
          {code.map((c, i) => (
            <i
              key={i}
              style={{
                backgroundColor: colors[c][1],
                marginLeft: i === (code.length === 4 ? 3 : 4) ? '8%' : 0,
              }}
            />
          ))}
        </div>
      </div>
      <div className="fields">
        {bands(code.length).map(({ label, options }, i) => (
          <label key={label}>
            {label}
            <span className="field flex items-center pl-3">
              <i className="swatch" style={{ background: colors[code[i]][1] }} />
              <select
                aria-label={label}
                value={code[i]}
                onChange={(e) => set(code.with(i, +e.target.value))}
              >
                {options.map((j) => (
                  <option key={j} value={j}>
                    {colors[j][0]}
                  </option>
                ))}
              </select>
            </span>
          </label>
        ))}
      </div>
      <div className="result">
        R = {result.digits} × 10<sup>{result.exponent}</sup> Ω
        <strong>
          {format(result.value, 'Ω')} ±{result.error}%
        </strong>
        {result.temperature && <div>{result.temperature} ppm/K</div>}
        {format(result.value * (1 - result.error / 100), 'Ω')} –{' '}
        {format(result.value * (1 + result.error / 100), 'Ω')}
      </div>
    </>
  )
}
const units: Record<string, Record<string, number>> = {
  V: { V: 1, mV: 1e-3, kV: 1e3 },
  I: { A: 1, mA: 1e-3, µA: 1e-6 },
  R: { Ω: 1, kΩ: 1e3, MΩ: 1e6 },
  C: { F: 1, mF: 1e-3, µF: 1e-6, nF: 1e-9, pF: 1e-12 },
}
const field = (label: string, unit: string, v: number) => ({ label, unit, value: String(v) })
const voltage = field('V', 'V', 5),
  current = field('I', 'mA', 20),
  resistance = field('R', 'Ω', 250)
type Spec = {
  fields: ReturnType<typeof field>[]
  formula: string
  unit: string
  compute: (...args: number[]) => number
}
function spec(id: Tool, mode: number): Spec {
  switch (id) {
    case 'ohm': {
      const key = (['V', 'I', 'R'] as const)[mode]
      return {
        fields: [voltage, current, resistance].filter((v) => v.label !== key),
        formula: ['V = I × R', 'I = V / R', 'R = V / I'][mode],
        unit: ['V', 'A', 'Ω'][mode],
        compute: (a, b) => ohm(key, a, b),
      }
    }
    case 'divider':
      return {
        fields: [field('Vin', 'V', 12), field('R1', 'kΩ', 2), field('R2', 'kΩ', 1)],
        formula: 'Vout = Vin × R2 / (R1 + R2)',
        unit: 'V',
        compute: divider,
      }
    case 'led':
      return {
        fields: [field('Vcc', 'V', 5), field('Vf', 'V', 2), current],
        formula: 'R = (Vcc − Vf) / I',
        unit: 'Ω',
        compute: led,
      }
    case 'rc':
      return {
        fields: [field('R', 'kΩ', 1), field('C', 'µF', 1)],
        formula: 'fc = 1 / (2π × R × C)',
        unit: 'Hz',
        compute: rc,
      }
    default: {
      const cap = id === 'cap',
        sum = cap ? mode === 1 : mode === 0
      const s = cap ? 'C' : 'R'
      return {
        fields: [1, 2].map((i) => field(s + i, cap ? 'µF' : 'Ω', 100)),
        unit: cap ? 'F' : 'Ω',
        formula: sum ? s + ' = Σ ' + s + 'ᵢ' : '1 / ' + s + ' = Σ (1 / ' + s + 'ᵢ)',
        compute: (...ns) => (sum ? series(ns) : parallel(ns)),
      }
    }
  }
}
function Form({ id }: { id: Tool }) {
  const [mode, select] = useDraft('calc.mode.' + id, 0)
  const { fields, compute, formula, unit } = spec(id, mode)
  const [inputs, set] = useDraft('calc.inputs.' + id, fields)
  const multiple = id === 'resist' || id === 'cap'
  const modes = multiple ? ['Nối tiếp', 'Song song'] : id === 'ohm' ? ['Tìm V', 'Tìm I', 'Tìm R'] : []
  let result: string | undefined, error: string | undefined
  try {
    const values = inputs.map((f) => quantity(f.value, units[f.label[0]][f.unit]))
    result = format(compute(...values), unit)
  } catch (e) {
    error = (e as Error).message
  }
  return (
    <>
      {!!modes.length && (
        <div className="segments">
          {modes.map((name, i) => (
            <button
              key={i}
              className={i === mode ? 'selected' : ''}
              onClick={() => {
                select(i)
                if (!multiple) set(spec(id, i).fields)
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {inputs.map((f, i) => (
        <label key={f.label}>
          {f.label}
          <span className="flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={f.value}
              aria-label={f.label}
              onChange={(e) => set(inputs.with(i, { ...f, value: e.target.value }))}
            />
            <select
              className="max-w-24"
              aria-label={'Đơn vị ' + f.label}
              value={f.unit}
              onChange={(e) => set(inputs.with(i, { ...f, unit: e.target.value }))}
            >
              {Object.keys(units[f.label[0]]).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            {multiple && inputs.length > 2 && (
              <button
                title={'Bỏ ' + f.label}
                onClick={() =>
                  set(
                    inputs
                      .filter((_, j) => j !== i)
                      .map((item, j) => ({ ...item, label: item.label[0] + (j + 1) })),
                  )
                }
              >
                <X />
              </button>
            )}
          </span>
        </label>
      ))}
      {multiple && (
        <button
          onClick={() =>
            set([...inputs, { ...inputs.at(-1)!, label: inputs[0].label[0] + (inputs.length + 1) }])
          }
        >
          <Plus />
          Thêm linh kiện
        </button>
      )}
      <div className="result" aria-live="polite">
        {formula}
        {error ? (
          <p role="alert" className="danger mt-3">
            {error}
          </p>
        ) : (
          <strong>{result}</strong>
        )}
      </div>
      {id === 'divider' && <p>Điện áp trên R2 khi đầu ra không tải.</p>}
    </>
  )
}
export default function Calculator({ page, fav }: { page: Tool; fav: Favorite }) {
  const id = page === 'calc' ? 'colors' : page
  return (
    <>
      <Title tool="calc" fav={fav} />
      <div className="calc-layout">
        <select
          className="calc-select"
          aria-label="Phép tính"
          value={id}
          onChange={(e) => (location.hash = e.target.value)}
        >
          {calculators.map((key) => (
            <option key={key} value={key}>
              {tools[key].name}
            </option>
          ))}
        </select>
        <div className="panel p-3 self-start calc-menu">
          {calculators.map((key) => {
            const Icon = tools[key].icon
            return (
              <a key={key} className={'nav-link ' + (key === id ? 'active' : '')} href={'#' + key}>
                <Icon />
                {tools[key].name}
              </a>
            )
          })}
        </div>
        <section className="panel pad grid gap-5 self-start">
          <h2>
            {tools[id].name}
            <button title="Yêu thích phép tính" className="bare" onClick={() => fav.toggle(id)}>
              <Star
                className={fav.stars.includes(id) ? 'gold' : ''}
                fill={fav.stars.includes(id) ? 'currentColor' : 'none'}
              />
            </button>
          </h2>
          {id === 'colors' ? <ColorCode /> : <Form key={id} id={id} />}
        </section>
      </div>
    </>
  )
}
