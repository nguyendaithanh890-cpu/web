import { Star, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { tools, type Tool } from './tools'
export type Favorite = { stars: Tool[]; toggle: (tool: Tool) => void }
export function Title({
  tool,
  fav,
  children,
  simulation = false,
}: {
  tool: Tool
  fav?: Favorite
  children?: ReactNode
  simulation?: boolean
}) {
  const selected = fav?.stars.includes(tool)
  return (
    <div className="title-row flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <h1>{tools[tool].name}</h1>
        {fav && (
          <button
            className={'bare ' + (selected ? 'gold' : '')}
            aria-pressed={selected}
            title={selected ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
            onClick={() => fav.toggle(tool)}
          >
            <Star fill={selected ? 'currentColor' : 'none'} />
          </button>
        )}
        {simulation && <span className="sim">Mô phỏng</span>}
      </div>
      {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
    </div>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="pad grid gap-5">
        <div className="flex items-center justify-between">
          <h2>{title}</h2>
          <button title="Đóng" className="bare" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function download(name: string, blob: Blob) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
