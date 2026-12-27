import type { ReactNode } from 'react'

interface Props {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
}

export function Modal({ open, onClose, title, children }: Props) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg rounded-lg border border-border bg-surface shadow-md">
        {title ? <div className="border-b border-border px-4 py-3 text-base font-semibold">{title}</div> : null}
        <div className="p-4">{children}</div>
        <div className="flex justify-end border-t border-border px-4 py-3">
          <button type="button" onClick={onClose} className="text-sm text-text-secondary hover:text-text-primary">Close</button>
        </div>
      </div>
    </div>
  )
}
