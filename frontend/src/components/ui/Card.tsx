import type { HTMLAttributes, ReactNode } from 'react'

interface Props extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

export function Card({ children, className = '', ...props }: Props) {
  return (
    <div className={`rounded-lg border border-border bg-surface shadow-sm ${className}`} {...props}>
      {children}
    </div>
  )
}
