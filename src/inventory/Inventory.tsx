import { useState, useRef } from 'react'
import { Plus, Pencil, Trash2, Download, Upload, PackageOpen } from 'lucide-react'
import { Modal, Title, download, type Favorite } from '../ui'
import { searchText } from '../tools'
import {
  newId,
  type Store,
  type Part,
  type Project,
  low,
  validPart,
  money,
  projectParts,
  total,
} from './data'
import { importParts, exportParts } from './csv'
import Papa from 'papaparse'

type Props = Store & { project?: string; bom: boolean; fav: Favorite }
function csv(name: string, text: string) {
  download(name + '.csv', new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8;' }))
}
function Editor({ item, close, store }: { item: Part; close: () => void; store: Store }) {
  const [error, warn] = useState('')
  return (
    <Modal title={item.id ? 'Sửa linh kiện' : 'Thêm linh kiện'} close={close}>
      <form
        onInput={(e) => {
          e.currentTarget.dataset.dirty = '1'
        }}
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const value = (k: string) => String(form.get(k)).trim()
          const part = {
            name: value('name'),
            code: value('code'),
            location: value('location'),
            qty: +value('qty'),
            price: +value('price'),
            id: item.id || newId(),
          }
          const parts = store.lab.parts
          if (!validPart(part)) return warn('Kiểm tra lại tên, mã, số lượng và đơn giá.')
          if (parts.some((p) => p.id !== part.id && p.code.toLowerCase() === part.code.toLowerCase()))
            return warn('Mã linh kiện đã tồn tại.')
          store.save({
            parts: item.id ? parts.map((p) => (p.id === part.id ? part : p)) : [part, ...parts],
          })
          close()
        }}
      >
        <label>
          Tên linh kiện
          <input autoFocus name="name" required defaultValue={item.name} />
        </label>
        <label>
          Mã linh kiện
          <input name="code" required defaultValue={item.code} />
        </label>
        <div className="fields">
          <label>
            Số lượng
            <input name="qty" type="number" min={0} required defaultValue={item.qty} />
          </label>
          <label>
            Đơn giá (₫)
            <input name="price" type="number" min={0} step="any" required defaultValue={item.price} />
          </label>
        </div>
        <label>
          Vị trí lưu trữ
          <input name="location" defaultValue={item.location} />
        </label>
        {error && (
          <p className="danger" role="alert">
            {error}
          </p>
        )}
        <button className="primary">Lưu linh kiện</button>
      </form>
    </Modal>
  )
}
function Stock({ lab, save, fav }: Props) {
  const [query, search] = useState('')
  const [sort, order] = useState('')
  const [filter, select] = useState('all')
  const [edit, set] = useState<Part>()
  const [message, notify] = useState('')
  const [remove, ask] = useState<Part>()
  const file = useRef<HTMLInputElement>(null)
  const { parts, projects } = lab
  const visible = parts.filter(
    (p) =>
      searchText([p.name, p.code, p.location].join(' ')).includes(searchText(query.trim())) &&
      (filter === 'all' || (filter === 'low' ? p.qty <= low : p.qty > low)),
  )
  if (sort)
    visible.sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name, 'vi') : a.qty - b.qty))
  const deps = projects.filter((p) => remove && p.items[remove.id])
  const [loading, busy] = useState(false)
  return (
    <>
      <Title tool="stock" fav={fav}>
        <input
          type="file"
          hidden
          ref={file}
          accept=".csv,text/csv"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (!f) return
            e.target.value = ''
            busy(true)
            try {
              if (f.size > 8 * 1024 * 1024) throw Error('CSV kho tối đa 8 MiB.')
              const text = await f.text()
              let added: Part[] = []
              save((current) => {
                added = importParts(text, current.parts)
                return { parts: [...added, ...current.parts] }
              })
              notify('Đã nhập ' + added.length + ' linh kiện.')
              search('')
              select('all')
            } catch (err) {
              notify((err as Error).message)
            } finally {
              busy(false)
            }
          }}
        />
        <button disabled={loading} onClick={() => file.current?.click()}>
          <Upload />
          Nhập CSV
        </button>
        <button onClick={() => csv('kho-linh-kien', exportParts(parts))}>
          <Download />
          Xuất CSV
        </button>
        <button
          disabled={loading}
          className="primary"
          onClick={() => set({ name: '', code: '', location: '', qty: 1, price: 0, id: '' })}
        >
          <Plus />
          Thêm linh kiện
        </button>
      </Title>
      <section className="panel">
        <div className="flex flex-wrap gap-3 p-5">
          <div className="flex-1 min-w-48">
            <input
              placeholder="Tìm theo tên, mã hoặc vị trí…"
              aria-label="Tìm linh kiện"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </div>
          <div>
            <select aria-label="Sắp xếp kho" value={sort} onChange={(e) => order(e.target.value)}>
              <option value="">Thứ tự nhập</option>
              <option value="qty">Số lượng tăng</option>
              <option value="name">Tên A–Z</option>
            </select>
          </div>
          <div>
            <select aria-label="Lọc kho" value={filter} onChange={(e) => select(e.target.value)}>
              <option value="all">Tất cả ({parts.length})</option>
              <option value="low">Sắp hết (≤ {low})</option>
              <option value="ok">Còn nhiều (&gt; {low})</option>
            </select>
          </div>
        </div>
        {message && (
          <p className="px-5 pb-4" role="status">
            {message}
          </p>
        )}
        <div className="overflow-auto">
          <table className="stock-table">
            <thead>
              <tr>
                {['Mã', 'Tên linh kiện', 'Số lượng', 'Đơn giá', 'Vị trí', 'Thao tác'].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td data-label="Mã">{p.code}</td>
                  <td data-label="Tên">{p.name}</td>
                  <td data-label="Số lượng" className={p.qty <= low ? 'gold' : ''}>
                    {p.qty}
                    {p.qty <= low ? ' · Sắp hết' : ''}
                  </td>
                  <td data-label="Đơn giá">{money(p.price)}</td>
                  <td data-label="Vị trí">{p.location || '—'}</td>
                  <td data-label="Thao tác">
                    <div className="flex gap-4">
                      <button
                        disabled={loading}
                        title={'Sửa ' + p.code}
                        className="bare"
                        onClick={() => set(p)}
                      >
                        <Pencil />
                      </button>
                      <button
                        disabled={loading}
                        title={'Xóa ' + p.code}
                        className="bare"
                        onClick={() => ask(p)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && (
          <div className="pad">
            <PackageOpen className="mb-3" />
            <p>
              {parts.length
                ? 'Không có linh kiện phù hợp.'
                : 'Kho còn trống. Thêm linh kiện hoặc xuất mẫu CSV để điền dữ liệu.'}
            </p>
          </div>
        )}
      </section>
      {edit && <Editor item={edit} store={{ lab, save }} close={() => set(undefined)} />}
      {remove && (
        <Modal title={'Xóa ' + remove.code + '?'} close={() => ask(undefined)}>
          {deps.length ? (
            <p>
              Hãy gỡ linh kiện khỏi BOM trước. Đang được dùng trong {deps.map((p) => p.name).join(', ')}.
            </p>
          ) : (
            <button
              className="danger"
              onClick={() => {
                save({ parts: parts.filter((p) => p.id !== remove.id) })
                ask(undefined)
              }}
            >
              Xác nhận xóa
            </button>
          )}
        </Modal>
      )}
    </>
  )
}
function Bill({
  project,
  parts,
  patch,
}: {
  project: Project
  parts: Part[]
  patch: (p: Project) => void
}) {
  const rows = projectParts(project, parts)
  const available = parts.filter((p) => !project.items[p.id])
  function change(id: string, count: number) {
    const items = { ...project.items }
    if (!Number.isSafeInteger(count) || count < 0) return
    if (count) items[id] = count
    else delete items[id]
    patch({ ...project, items })
  }
  return (
    <>
      {available.length ? (
        <form
          className="flex flex-wrap gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            change(String(data.get('part')), Number(data.get('count')))
            e.currentTarget.reset()
          }}
        >
          <label className="min-w-0 flex-1 basis-48">
            Linh kiện
            <select name="part">
              {available.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.code} · {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="w-28">
            Số lượng
            <input
              type="number"
              name="count"
              min={1}
              max={Number.MAX_SAFE_INTEGER}
              defaultValue={1}
              required
            />
          </label>
          <button>
            <Plus />
            Thêm vào BOM
          </button>
        </form>
      ) : (
        <a className="cyan" href="#stock">
          Thêm linh kiện vào kho →
        </a>
      )}
      {rows.length > 0 && (
        <>
          <div className="overflow-auto">
            <table>
              <thead>
                <tr>
                  <th>Mã</th>
                  <th>Tên</th>
                  <th>Cần</th>
                  <th>Trong kho</th>
                  <th>Thành tiền</th>
                  <th>Gỡ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>{p.code}</td>
                    <td>{p.name}</td>
                    <td>
                      <div className="w-24 py-2">
                        <input
                          key={p.count}
                          type="number"
                          defaultValue={p.count}
                          aria-label={'Cần ' + p.code}
                          min={1}
                          max={Number.MAX_SAFE_INTEGER}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur()
                          }}
                          onBlur={(e) => {
                            if (e.target.value && e.target.validity.valid) change(p.id, +e.target.value)
                            else e.target.value = String(p.count)
                          }}
                        />
                      </div>
                    </td>
                    <td className={p.qty < p.count ? 'gold' : ''}>
                      {p.qty}
                      {p.qty < p.count ? ' · Thiếu ' + (p.count - p.qty) : ''}
                    </td>
                    <td>{money(p.price * p.count)}</td>
                    <td>
                      <button title={'Gỡ ' + p.code} className="bare" onClick={() => change(p.id, 0)}>
                        <Trash2 />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-3 justify-between items-center">
            <h2>Tổng {money(total(project, parts))}</h2>
            <button
              onClick={() =>
                csv(
                  'BOM',
                  Papa.unparse(
                    {
                      fields: ['Mã', 'Tên', 'Số lượng', 'Đơn giá', 'Thành tiền'],
                      data: rows.map((p) => [p.code, p.name, p.count, p.price, p.count * p.price]),
                    },
                    { escapeFormulae: true },
                  ),
                )
              }
            >
              <Download />
              Xuất BOM
            </button>
          </div>
        </>
      )}
    </>
  )
}
function Projects({ lab, save, project, fav }: Props) {
  const { projects, parts } = lab
  const current = projects.find((p) => p.id === project) ?? projects[0]
  const [dialog, show] = useState('')
  const [nameError, warn] = useState('')
  const create = project === 'new'
  function close() {
    warn('')
    if (create) location.hash = 'bom'
    show('')
  }
  function patch(p: Project) {
    save({ projects: [{ ...p, updated: Date.now() }, ...projects.filter((i) => i.id !== p.id)] })
  }
  return (
    <>
      <Title tool="bom" fav={fav}>
        <a className="btn primary" href="#bom/new">
          <Plus />
          Tạo dự án
        </a>
      </Title>
      {current ? (
        <section className="panel pad grid gap-6">
          <div className="flex gap-4 items-center">
            <select
              aria-label="Dự án"
              value={current.id}
              onChange={(e) => (location.hash = 'bom/' + e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <button className="bare" title="Đổi tên dự án" onClick={() => show('rename')}>
              <Pencil />
            </button>
            <button className="bare" title="Xóa dự án" onClick={() => show('delete')}>
              <Trash2 />
            </button>
          </div>
          <h2>Danh sách linh kiện (BOM)</h2>
          <Bill key={current.id} project={current} parts={parts} patch={patch} />
        </section>
      ) : (
        <p>Chưa có dự án. Tạo dự án để lập BOM từ kho linh kiện.</p>
      )}
      {(create || dialog === 'rename') && (
        <Modal title={create ? 'Tạo dự án' : 'Đổi tên dự án'} close={close}>
          <form
            onInput={(e) => {
              e.currentTarget.dataset.dirty = '1'
            }}
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              const name = String(new FormData(e.currentTarget).get('name')).trim()
              if (!name) return
              if (
                projects.some(
                  (existing) =>
                    (create || existing.id !== current.id) &&
                    existing.name.toLowerCase() === name.toLowerCase(),
                )
              )
                return warn('Tên dự án đã tồn tại.')
              warn('')
              const p = create ? { id: newId(), items: {}, updated: 0, name } : { ...current, name }
              delete e.currentTarget.dataset.dirty
              patch(p)
              show('')
              location.hash = 'bom/' + p.id
            }}
          >
            <label>
              Tên dự án
              <input
                name="name"
                required
                pattern=".*\S.*"
                defaultValue={create ? '' : current.name}
                autoFocus
              />
            </label>
            {nameError && <p className="danger">{nameError}</p>}
            <button className="primary">Lưu dự án</button>
          </form>
        </Modal>
      )}
      {dialog === 'delete' && (
        <Modal title={'Xóa ' + current.name + ' và BOM?'} close={close}>
          <button
            className="danger"
            onClick={() => {
              save({ projects: projects.filter((p) => p.id !== current.id) })
              location.hash = 'bom'
              close()
            }}
          >
            Xác nhận xóa
          </button>
        </Modal>
      )}
    </>
  )
}
export default function Inventory(props: Props) {
  return props.bom ? <Projects {...props} /> : <Stock {...props} />
}
