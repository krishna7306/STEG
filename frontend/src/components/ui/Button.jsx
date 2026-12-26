import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { forwardRef } from 'react'

const variants = {
  primary: `
    bg-gradient-to-br from-accent to-blue-600 text-white
    shadow-[0_0_0_1px_rgba(79,140,255,0.3),0_4px_12px_rgba(79,140,255,0.25)]
    hover:shadow-[0_0_0_1px_rgba(79,140,255,0.5),0_4px_24px_rgba(79,140,255,0.40)]
    hover:from-accent-hover hover:to-blue-500
    disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none
  `,
  secondary: `
    bg-bg-elevated border border-bg-border text-tx-secondary
    hover:border-accent/40 hover:text-tx-primary hover:bg-bg-elevated
    hover:shadow-[0_0_12px_rgba(79,140,255,0.12)]
    disabled:opacity-40 disabled:cursor-not-allowed
  `,
  ghost: `
    text-tx-muted hover:text-tx-primary hover:bg-bg-hover
    disabled:opacity-40 disabled:cursor-not-allowed
  `,
  danger: `
    bg-danger/10 border border-danger/25 text-danger
    hover:bg-danger/18 hover:border-danger/45
    hover:shadow-[0_0_12px_rgba(239,68,68,0.18)]
    disabled:opacity-40 disabled:cursor-not-allowed
  `,
  success: `
    bg-success/10 border border-success/25 text-success
    hover:bg-success/18 hover:border-success/45
    hover:shadow-[0_0_12px_rgba(34,197,94,0.18)]
    disabled:opacity-40 disabled:cursor-not-allowed
  `,
  cyan: `
    bg-cyan/10 border border-cyan/25 text-cyan
    hover:bg-cyan/18 hover:border-cyan/45
    hover:shadow-[0_0_12px_rgba(34,211,238,0.20)]
    disabled:opacity-40 disabled:cursor-not-allowed
  `,
  purple: `
    bg-purple/10 border border-purple/25 text-purple
    hover:bg-purple/18 hover:border-purple/45
    hover:shadow-[0_0_12px_rgba(167,139,250,0.20)]
    disabled:opacity-40 disabled:cursor-not-allowed
  `,
}

const sizes = {
  xs: 'px-2.5 py-1.5 text-xs  gap-1.5 rounded-lg',
  sm: 'px-3.5 py-2   text-xs  gap-1.5 rounded-xl',
  md: 'px-4   py-2.5 text-sm  gap-2   rounded-xl',
  lg: 'px-5   py-3   text-sm  gap-2   rounded-xl',
}

const Button = forwardRef(({
  children,
  variant   = 'primary',
  size      = 'md',
  loading   = false,
  icon: Icon,
  className = '',
  ...props
}, ref) => (
  <motion.button
    ref={ref}
    whileHover={{ scale: props.disabled || loading ? 1 : 1.015, y: props.disabled || loading ? 0 : -1 }}
    whileTap={  { scale: props.disabled || loading ? 1 : 0.975 }}
    transition={{ type: 'spring', stiffness: 400, damping: 22 }}
    className={`
      inline-flex items-center justify-center font-medium
      transition-all duration-200 select-none
      ${variants[variant] || variants.secondary}
      ${sizes[size]}
      ${className}
    `}
    type="button"
    {...props}
    disabled={Boolean(loading || props.disabled)}
  >
    {loading
      ? <Loader2 size={14} className="animate-spin flex-shrink-0" />
      : Icon && <Icon size={14} className="flex-shrink-0 transition-transform duration-200 group-hover:scale-110" />
    }
    {children && <span>{children}</span>}
  </motion.button>
))

Button.displayName = 'Button'
export default Button
