import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type BadgeTone =
  | 'orange'
  | 'warning-gradient'
  | 'mint'
  | 'amber'
  | 'danger'
  | 'glass'
  | 'neutral';

export type BadgeVariant = 'pill' | 'numeric' | 'dot';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  children?: ReactNode;
}

export function Badge({
  tone = 'orange',
  variant = 'pill',
  size = 'md',
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      role={rest.role ?? 'status'}
      className={cn(
        'g-badge',
        `g-badge--${tone}`,
        variant === 'numeric' && 'g-badge--numeric',
        variant === 'dot' && 'g-badge--dot',
        size === 'sm' && variant === 'pill' && 'g-badge--sm',
        className
      )}
      {...rest}
    >
      {variant !== 'dot' && children}
    </span>
  );
}
