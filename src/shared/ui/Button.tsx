import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

type Variant = 'primary' | 'secondary' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

interface StyleProps {
  variant?: Variant
  size?: Size
  className?: string
  children: ReactNode
}

const cls = ({ variant = 'primary', size = 'md', className }: StyleProps) =>
  ['btn', `btn--${variant}`, `btn--${size}`, className].filter(Boolean).join(' ')

export function Button({
  variant,
  size,
  className,
  children,
  type = 'button',
  ...rest
}: StyleProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={cls({ variant, size, className, children })} {...rest}>
      {children}
    </button>
  )
}

export function ButtonLink({
  variant,
  size,
  className,
  children,
  ...rest
}: StyleProps & Omit<LinkProps, 'className' | 'children'>) {
  return (
    <Link className={cls({ variant, size, className, children })} {...rest}>
      {children}
    </Link>
  )
}
