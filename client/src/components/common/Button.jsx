import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#FFFFFF] text-[#000000] hover:bg-[#E5E5E5] border border-white/10 font-medium',
  secondary:
    'bg-[#111111] text-neutral-200 hover:bg-[#1A1A1A] border border-white/12',
  ghost:
    'bg-transparent text-neutral-400 hover:bg-white/[0.06] hover:text-neutral-100 border border-transparent',
  danger:
    'bg-red-500/[0.08] text-red-400 hover:bg-red-500/[0.16] border border-red-500/25',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-sm',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {children}
    </button>
  );
}
