import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('g-empty', className)}>
      {icon && (
        <div className="g-empty__icon" aria-hidden="true">
          {icon}
        </div>
      )}
      <h3 className="g-empty__title">{title}</h3>
      {description && <p className="g-empty__desc">{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}
