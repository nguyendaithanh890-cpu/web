import { pendingCapture } from './drafts'
import { createRoot } from 'react-dom/client'
import { useState, useEffect, useRef } from 'react'
import { get } from 'idb-keyval'
import { labWriter, readLab, Conflict } from './inventory/storage'
import { motion, MotionConfig } from 'motion/react'
import {
  PanelLeft,
  ChevronRight,
  Search,
  Moon,
  Sun,
  CircleHelp,
  Menu,
  X,
  Database,
  Check,
  Star,
  Keyboard,
  Command,
} from 'lucide-react'
import { tools, all, calculators, searchText, type Tool } from './tools'
import { Modal } from './ui'

import Scope from './scope/Scope'
import Dashboard from './Dashboard'
import { empty, type Lab } from './inventory/data'

import { lazy, Suspense } from 'react'
const Inventory = lazy(() => import('./inventory/Inventory'))
const Calculator = lazy(() => import('./calculator/Calculator'))
const Logic = lazy(() => import('./logic/Logic'))
import '@fontsource-variable/inter/index.css'
import '@fontsource-variable/jetbrains-mono/index.css'
import './style.css'

function SearchBox({ close }: { close: () => void }) {
  const [q, query] = useState('')
  const [index, select] = useState(0)
  const matches = all.filter((k) =>
    searchText(
      [
        k,
        tools[k].name,
        (
          {
            logic: 'logic analyzer UART SPI I2C Web Serial',
            scope: 'oscilloscope',
            stock: 'inventory',
            calc: 'calculator',
          } as Record<string, string>
        )[k],
      ].join(' '),
    ).includes(searchText(q)),
  )
  return (
    <Modal title="Tìm công cụ" close={close}>
      <input
        autoFocus
        aria-label="Tìm kiếm"
        placeholder="Nhập tên công cụ…"
        value={q}
        onChange={(e) => {
          query(e.target.value)
          select(0)
        }}
        onKeyDown={(e) => {
          if (!matches.length) return
          if (e.key === 'Enter') {
            location.hash = matches[index]
            close()
          }
          if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault()
            const next = (index + (e.key === 'ArrowUp' ? -1 : 1) + matches.length) % matches.length
            select(next)
            document.getElementById('result-' + next)?.scrollIntoView({ block: 'nearest' })
          }
        }}
      />
      <div className="max-h-[50vh] overflow-auto">
        {matches.map((key, i) => {
          const Icon = tools[key].icon
          return (
            <a
              id={'result-' + i}
              className={'nav-link ' + (index === i ? 'active' : '')}
              href={'#' + key}
              key={key}
              onClick={close}
            >
              <Icon />
              {tools[key].name}
            </a>
          )
        })}
        {!matches.length && <p>Không tìm thấy công cụ.</p>}
      </div>
    </Modal>
  )
}
function App({ initial, failed }: { initial: Lab; failed: boolean }) {
  const [hash, navigate] = useState(location.hash)
  const [lab, update] = useState(initial)
  const [storage, status] = useState(failed ? 'error' : 'ok')
  const [mobile, open] = useState(false)
  const [modal, show] = useState('')
  const [pageId, project] = hash.slice(1).split('/')
  const page: Tool = all.find((k) => k === pageId) ?? 'scope'
  const nav = calculators.includes(page) ? 'calc' : page
  const { stars, light, collapsed } = lab
  const ref = useRef(initial)
  const [write] = useState(() => labWriter(initial))
  useEffect(() => {
    const guard = (e: BeforeUnloadEvent) => {
      if (storage === 'ok' && !pendingCapture() && !document.querySelector('form[data-dirty]')) return
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [storage])
  function save(patch: Partial<Lab> | ((current: Lab) => Partial<Lab>)) {
    const data = { ...ref.current, ...(typeof patch === 'function' ? patch(ref.current) : patch) }
    ref.current = data
    update(data)
    if (failed) return
    status('pending')
    write(data)
      .then(() => {
        if (data === ref.current) status('ok')
      })
      .catch((e) => {
        if (data === ref.current) status(e instanceof Conflict ? 'conflict' : 'error')
      })
  }
  const fav = {
    stars,
    toggle: (k: Tool) =>
      save({ stars: stars.includes(k) ? stars.filter((s) => s !== k) : [...stars, k] }),
  }
  useEffect(() => {
    function onHash() {
      if (
        document.querySelector('dialog form[data-dirty]') &&
        !confirm('Rời biểu mẫu và bỏ dữ liệu chưa lưu?')
      ) {
        history.replaceState(null, '', location.pathname + location.search + hash)
        return
      }
      navigate(location.hash)
      open(false)
      window.scrollTo(0, 0)
    }
    function shortcuts(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) {
          open(false)
          show('search')
        }
      }
      if (e.key === 'Escape') open(false)
    }
    window.addEventListener('hashchange', onHash)
    window.addEventListener('keydown', shortcuts)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('keydown', shortcuts)
    }
  }, [hash])
  useEffect(() => {
    if (!mobile) return
    const desktop = matchMedia('(min-width:981px)')
    const close = () => {
      if (desktop.matches) open(false)
    }
    desktop.addEventListener('change', close)
    document.querySelector<HTMLButtonElement>('aside button[title="Đóng menu"]')?.focus()
    return () => {
      desktop.removeEventListener('change', close)
      document.querySelector<HTMLButtonElement>('header button[title="Mở menu"]')?.focus()
    }
  }, [mobile])
  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
  }, [light])
  useEffect(() => {
    document.title = tools[page].name + ' · XAX Electronics Lab'
  }, [page])
  function link(id: Tool, isStar = false) {
    const Icon = tools[id].icon
    return (
      <a
        className={'nav-link ' + (!isStar && id === nav ? 'active' : '')}
        href={'#' + id}
        key={id}
        aria-current={!isStar && id === nav ? 'page' : undefined}
        title={tools[id].name}
        onClick={() => open(false)}
      >
        <Icon />
        <span>{tools[id].name}</span>
      </a>
    )
  }
  return (
    <MotionConfig reducedMotion="user">
      <div className={'shell ' + (collapsed ? 'narrow ' : '') + (mobile ? 'drawer' : '')}>
        {mobile && <div className="veil" onClick={() => open(false)} />}
        <aside>
          <a className="brand" href="#home" onClick={() => open(false)}>
            <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <path
                stroke="currentColor"
                strokeWidth="4"
                strokeLinejoin="round"
                strokeLinecap="round"
                d="M2 21h8L15 6l9 28 6-15h8"
              />
            </svg>
            <div>
              <strong>XAX</strong>
              <small>Electronics Lab</small>
            </div>
          </a>
          <button
            title="Đóng menu"
            className="bare mobile-only absolute right-4 top-6"
            onClick={() => open(false)}
          >
            <X />
          </button>
          <nav>
            {link('home')}
            <h3>Công cụ</h3>
            {link('calc')}
            {link('scope')}
            {link('logic')}
            <h3>Quản lý</h3>
            {link('stock')}
            {link('bom')}
            {!!stars.length && (
              <>
                <h3>Yêu thích</h3>
                {stars.map((k) => link(k, true))}
              </>
            )}
          </nav>
          <div className="sidebar-end">
            <button
              className="nav-link"
              title="Phím tắt"
              onClick={() => {
                open(false)
                show('keys')
              }}
            >
              <Keyboard />
              <span>Phím tắt</span>
            </button>
            <button
              className="nav-link"
              title="Hướng dẫn"
              onClick={() => {
                open(false)
                show('help')
              }}
            >
              <CircleHelp />
              <span>Hướng dẫn</span>
            </button>
            <div className="storage" title="Lưu trên thiết bị">
              <Database />
              <span>
                {storage === 'ok'
                  ? 'Lưu trữ cục bộ'
                  : storage === 'pending'
                    ? 'Đang lưu…'
                    : 'Lỗi lưu trữ'}
              </span>
              {storage === 'ok' && <Check size={15} className="green ml-auto" />}
            </div>
          </div>
        </aside>
        <div className="work" inert={mobile}>
          <header>
            <button
              className="bare desktop-only"
              title={collapsed ? 'Mở thanh bên' : 'Thu gọn thanh bên'}
              onClick={() => save({ collapsed: !collapsed })}
            >
              <PanelLeft />
            </button>
            <button
              className="bare mobile-only"
              title="Mở menu"
              aria-expanded={mobile}
              onClick={() => open(true)}
            >
              <Menu />
            </button>
            <span className="sep" />
            <a href="#home" className="crumb">
              Phòng lab
            </a>
            <ChevronRight className="crumb" size={15} />
            <span>{tools[nav].name}</span>
            <button className="search-btn" title="Tìm công cụ" onClick={() => show('search')}>
              <Search />
              <span>Tìm công cụ...</span>
              <kbd>{/Mac/.test(navigator.platform) ? <Command size={12} /> : 'Ctrl'} K</kbd>
            </button>
            <button
              className="bare"
              title={light ? 'Giao diện tối' : 'Giao diện sáng'}
              onClick={() => save({ light: !light })}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </header>
          {storage === 'conflict' && (
            <p role="alert" className="danger p-3">
              Dữ liệu đã thay đổi ở tab khác. Đã chặn ghi đè. Xuất dữ liệu cần giữ trước khi tải lại.
            </p>
          )}
          {storage === 'error' && (
            <p role="alert" className="danger p-3">
              Không thể lưu vào IndexedDB. Thay đổi có thể mất khi tải lại.
            </p>
          )}
          <motion.main
            key={nav}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              opacity: { duration: 0.16 },
              y: { type: 'spring', stiffness: 475, damping: 38 },
            }}
          >
            <Suspense fallback={<p role="status">Đang tải…</p>}>
              {nav === 'scope' ? (
                <Scope fav={fav} />
              ) : nav === 'calc' ? (
                <Calculator page={page} fav={fav} />
              ) : nav === 'home' ? (
                <Dashboard lab={lab} />
              ) : nav === 'logic' ? (
                <Logic fav={fav} />
              ) : (
                <Inventory {...{ lab, save, project, fav }} bom={page === 'bom'} />
              )}
            </Suspense>
          </motion.main>
        </div>
        {modal === 'search' && <SearchBox close={() => show('')} />}
        {modal === 'help' && (
          <Modal title="Hướng dẫn phòng lab" close={() => show('')}>
            <p>
              Máy hiện sóng dùng tín hiệu mô phỏng. Phân tích logic có thể mở tệp, phiên đo và nhận gói
              XAX v1 qua Web Serial. Chọn Thiết bị để mở cổng.
            </p>
            <p>
              <b>Máy hiện sóng</b> · Chọn CH1 hoặc CH2 để đổi dạng sóng và thang điện áp. Công tắc ẩn
              hoặc hiện kênh. Trục dọc theo kênh đang chọn. Nhấn Enter hoặc rời ô để áp dụng giá trị. PWM
              cho phép chỉnh duty cycle.
            </p>
            <p>
              Sóng trôi chậm để dễ quan sát. Đường giữa là mốc thời gian 0. Chọn Con trỏ và kéo A, B để
              đo. Số đo dưới đồ thị tính trên một chu kỳ, bao gồm DC.
            </p>
            <p>
              <b>Kho và dự án</b> · Thêm linh kiện vào kho trước khi lập BOM. Dữ liệu chỉ lưu tại trình
              duyệt này. Xuất CSV trước khi xóa dữ liệu trang.
            </p>
            <p>
              <Star className="inline mr-2" size={16} />
              Đánh dấu công cụ yêu thích để truy cập từ thanh bên.
            </p>
          </Modal>
        )}
        {modal === 'keys' && (
          <Modal title="Phím tắt" close={() => show('')}>
            <div className="stat">
              Tìm công cụ<kbd>Ctrl / ⌘ + K</kbd>
            </div>
            <div className="stat">
              Chọn kết quả<kbd>↑ ↓</kbd>
            </div>
            <div className="stat">
              Mở kết quả<kbd>Enter</kbd>
            </div>
            <div className="stat">
              Thoát cửa sổ hoặc thu nhỏ đồ thị<kbd>Esc</kbd>
            </div>
          </Modal>
        )}
      </div>
    </MotionConfig>
  )
}
const root = createRoot(document.getElementById('root')!)
Promise.resolve()
  .then(() => get<Lab>('xax-v1'))
  .then((data) => root.render(<App initial={readLab(data)} failed={false} />))
  .catch(() => root.render(<App initial={empty} failed />))
