import { LoaderCircle } from 'lucide-react'
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cx } from '../lib/cx'

type Variant = 'primary' | 'glass' | 'ghost' | 'soft' | 'danger' | 'success'
type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  icon?: ReactNode
  iconRight?: ReactNode
  loading?: boolean
  iconOnly?: boolean
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'glass', size = 'md', icon, iconRight, loading, iconOnly, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx('btn', `btn--${variant}`, size !== 'md' && `btn--${size}`, iconOnly && 'btn--icon', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <LoaderCircle className="spin" /> : icon}
      {children}
      {iconRight}
    </button>
  )
})

export function ButtonLink({ to, variant = 'glass', size = 'md', icon, children, className }: { to: string; variant?: Variant; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={cx('btn', `btn--${variant}`, size !== 'md' && `btn--${size}`, className)}>
      {icon}
      {children}
    </Link>
  )
}
