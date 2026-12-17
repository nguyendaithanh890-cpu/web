import { ArrowUpRight, Plus } from 'lucide-react'
import type { Lab } from './inventory/data'
import { low, money, total } from './inventory/data'
import { tools, type Tool } from './tools'
import { Title } from './ui'
export default function Dashboard({ lab }: { lab: Lab }) {
  const { parts, projects, stars } = lab
  function links(ids: Tool[]) {
    return ids.map((id) => {
      const Icon = tools[id].icon
      return (
        <a className="nav-link" key={id} href={'#' + id}>
          <Icon />
          {tools[id].name}
          <ArrowUpRight className="ml-auto" />
        </a>
      )
    })
  }
  return (
    <>
      <Title tool="home">
        <a className="btn primary" href="#bom/new">
          <Plus />
          Tạo dự án
        </a>
      </Title>
      <div className="dashboard">
        <section className="panel pad">
          <h2>Truy cập nhanh</h2>
          {links(['calc', 'scope', 'logic', 'stock', 'bom'])}
        </section>
        <section className="panel pad">
          <h2>Kho linh kiện</h2>
          {Object.entries({
            'Loại linh kiện': parts.length,
            'Tổng số lượng': parts.reduce((a, p) => a + p.qty, 0),
            'Sắp hết (≤ 5)': parts.filter((p) => p.qty <= low).length,
            'Giá trị kho': money(parts.reduce((a, p) => a + p.qty * p.price, 0)),
          }).map(([key, n]) => (
            <div className="stat" key={key}>
              {key}
              <strong>{n}</strong>
            </div>
          ))}
          <a className="cyan mt-4 inline-block" href="#stock">
            Mở kho linh kiện →
          </a>
        </section>
        <section className="panel pad">
          <h2>Dự án gần đây</h2>
          {projects.length ? (
            [...projects]
              .sort((a, b) => b.updated - a.updated)
              .slice(0, 5)
              .map((p) => (
                <a className="stat" href={'#bom/' + p.id} key={p.id}>
                  {p.name}
                  <span>{money(total(p, parts))}</span>
                </a>
              ))
          ) : (
            <p>Chưa có dự án. Tạo dự án để lập danh sách linh kiện.</p>
          )}
        </section>
        <section className="panel pad">
          <h2>Công cụ yêu thích</h2>
          {stars.length ? links(stars) : <p>Nhấn ngôi sao bên cạnh tên công cụ để thêm vào đây.</p>}
        </section>
      </div>
    </>
  )
}
