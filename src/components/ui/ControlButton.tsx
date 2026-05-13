import type { ReactNode } from 'react';

interface Props {
  label: string;
  title: string;
  disabled?: boolean;
  onClick?: () => void;
  variant?: 'default' | 'primary' | 'ghost';
  children?: ReactNode;
}

export function ControlButton({ label, title, disabled, onClick, variant = 'default', children }: Props) {
  const base =
    'flex h-12 w-12 items-center justify-center rounded-full shadow-md transition-all disabled:cursor-not-allowed disabled:opacity-40';
  const byVariant = {
    default: 'bg-neutral-800 text-neutral-100 hover:bg-neutral-700',
    primary: 'bg-amber-500 text-neutral-900 hover:bg-amber-400',
    ghost: 'bg-neutral-900/70 text-neutral-300 hover:bg-neutral-800',
  }[variant];

  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`${base} ${byVariant}`}
    >
      {children}
    </button>
  );
}
