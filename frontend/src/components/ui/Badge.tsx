import type { ReactNode } from 'react'

type Variant = 'default' | 'success' | 'warning' | 'error' | 'info'

interface Props {
  variant?: Variant
  children: ReactNode
  className?: string
}

const classes: Record<Variant, string> = {
  default: 'bg-disabled-soft text-text-secondary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  error: 'bg-error-soft text-error',
  info: 'bg-info-soft text-info',
}

export function Badge({ variant = 'default', children, className = '' }: Props) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${classes[variant]} ${className}`}>
      {children}
    </span>
  )
}
