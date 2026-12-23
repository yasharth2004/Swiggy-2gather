import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/utils/cn';

export interface MobileNavItem {
  label: string;
  to: string;
  icon: ReactNode;
  end?: boolean;
  showDot?: boolean;
}

export interface MobileBottomNavigationProps {
  items: MobileNavItem[];
  label?: string;
}

export function MobileBottomNavigation({
  items,
  label = 'Mobile navigation',
}: MobileBottomNavigationProps) {
  return (
    <nav
      className="bottom-nav"
      aria-label={label}
      style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}
    >
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) =>
            cn('bottom-nav__link', isActive && 'bottom-nav__link--active')
          }
        >
          <span style={{ position: 'relative', display: 'inline-flex' }} aria-hidden="true">
            {item.icon}
            {item.showDot && (
              <span
                className="g-badge g-badge--dot g-badge--orange"
                style={{ position: 'absolute', top: -1, right: -3 }}
              />
            )}
          </span>
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
