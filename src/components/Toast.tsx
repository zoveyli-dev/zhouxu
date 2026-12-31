import { useEffect } from 'react'
import { X } from 'lucide-react'
export function Toast({ message, close }: { message: string; close: () => void }) {
  useEffect(() => {
    const timer = setTimeout(close, 5500)
    return () => clearTimeout(timer)
  }, [message, close])
  return (
    <div className="toast no-print" role="status">
      {message}
      <button aria-label="关闭提示" onClick={close}>
        <X />
      </button>
    </div>
  )
}
