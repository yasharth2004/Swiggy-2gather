import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { IconButton } from './IconButton';
import { cn } from '@/utils/cn';

export interface SidebarItem {
  id: string;
  label: string;
  icon?: ReactNode;
  badge?: ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export interface SidebarProps {
  title?: string;
  items: SidebarItem[];
  isOpen?: boolean;
  onClose?: () => void;
  footer?: ReactNode;
  label?: string;
}

export function Sidebar({
  title = 'Navigation',
  items,
  isOpen = false,
  onClose,
  footer,
  label = 'Sidebar navigation',
}: SidebarProps) {
  useEffect(() => {
    if (!isOpen || !onClose) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <div
          className="g-sidebar-backdrop"
          aria-hidden="true"
          onClick={onClose}
        />
      )}
      <aside
        aria-label={label}
        className={cn('g-sidebar', isOpen && 'g-sidebar--open')}
      >
        <div className="g-sidebar__header">
          <span style={{ fontSize: 'var(--text-title-sm)', fontWeight: 700, color: 'var(--color-on-surface-secondary)' }}>
            {title}
          </span>
          {onClose && (
            <span className="mobile-menu-hide">
              <IconButton
                label="Close sidebar"
                icon={<X size={18} />}
                variant="ghost"
                size="sm"
                onClick={onClose}
              />
            </span>
          )}
        </div>

        <nav className="g-sidebar__nav">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                item.onClick?.();
                onClose?.();
              }}
              aria-current={item.active ? 'page' : undefined}
              className={cn('g-sidebar__link', item.active && 'g-sidebar__link--active')}
            >
              {item.icon && (
                <span aria-hidden="true" style={{ display: 'inline-flex' }}>
                  {item.icon}
                </span>
              )}
              <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>
              {item.badge}
            </button>
          ))}
        </nav>

        {footer && <div className="g-sidebar__footer">{footer}</div>}
      </aside>
    </>
  );
}
