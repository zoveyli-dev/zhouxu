import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
export function Modal({
  title,
  close,
  closeOnBackdrop = true,
  children,
}: {
  title: string
  close: () => void
  closeOnBackdrop?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const backdropDown = useRef(false)
  useEffect(() => {
    const node = ref.current!
    if (node.showModal) node.showModal()
    else node.open = true
    node.querySelector<HTMLElement>('[data-focus]')?.focus()
    return () => node.close?.()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onPointerDown={(e) => {
        backdropDown.current = e.target === ref.current
      }}
      onClick={(e) => {
        if (closeOnBackdrop && backdropDown.current && e.target === ref.current) close()
        backdropDown.current = false
      }}
    >
      <section className="modal">
        <header className="flex items-center justify-between">
          <h2>{title}</h2>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  )
}
