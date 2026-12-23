import type { CSSProperties } from 'react';
import { cn } from '@/utils/cn';

export type SkeletonVariant = 'text' | 'circle' | 'rect' | 'card';

export interface LoadingSkeletonProps {
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  className?: string;
  label?: string;
}

export function LoadingSkeleton({
  variant = 'rect',
  width,
  height,
  className,
  label = 'Loading content',
}: LoadingSkeletonProps) {
  const style: CSSProperties = {
    width,
    height,
  };

  return (
    <span
      role="status"
      aria-label={label}
      style={style}
      className={cn(
        'g-skeleton',
        variant !== 'rect' && `g-skeleton--${variant}`,
        className
      )}
    />
  );
}
