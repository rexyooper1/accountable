import type { LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'
import styles from './Button.module.css'

interface ButtonProps extends ComponentProps<'button'> {
  variant?: 'primary' | 'secondary' | 'danger'
  icon?: LucideIcon
}

export function Button({ variant = 'primary', icon: Icon, className, children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={[styles.button, styles[variant], className].join(' ')} {...rest}>
      {Icon && <Icon size={15} aria-hidden />}
      {children}
    </button>
  )
}

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  icon: LucideIcon
  /** Said by screen readers and shown as a tooltip. */
  label: string
}

export function IconButton({ icon: Icon, label, className, ...rest }: IconButtonProps) {
  return (
    <button type="button" className={[styles.icon, className].join(' ')} aria-label={label} title={label} {...rest}>
      <Icon size={15} aria-hidden />
    </button>
  )
}
