import { ChevronDown, MapPin } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  swiggyIntegrationService,
  type SwiggyStatusPayload,
} from '@/services/swiggyIntegrationService';
import { BrandLogo } from './BrandLogo';
import { McpInfoDrawer } from './McpInfoDrawer';
import { cn } from '@/utils/cn';

export interface AppHeaderNavItem {
  label: string;
  to: string;
  icon: ReactNode;
  end?: boolean;
  showDot?: boolean;
}

export interface AppHeaderProps {
  logoTo?: string;
  brandSubtitle?: string;
  locationLabel?: string;
  onLocationClick?: () => void;
  navItems?: AppHeaderNavItem[];
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  containerClassName?: string;
}

export function AppHeader({
  logoTo = '/',
  brandSubtitle,
  locationLabel,
  onLocationClick,
  navItems,
  leftSlot,
  rightSlot,
  containerClassName,
}: AppHeaderProps) {
  const [mcpOpen, setMcpOpen] = useState(false);
  const [mcpStatus, setMcpStatus] = useState<SwiggyStatusPayload | null>(null);
  const [mcpTraceCount, setMcpTraceCount] = useState<number>(0);

  useEffect(() => {
    let active = true;
    swiggyIntegrationService
      .getStatus()
      .then((res) => {
        if (active) {
          setMcpStatus(res);
          if (typeof res.traceCount === 'number') setMcpTraceCount(res.traceCount);
        }
      })
      .catch(() => {
        if (active) setMcpStatus(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const mcpLive = mcpStatus?.connectionState === 'live';
  const mcpLabel = mcpLive ? 'Swiggy MCP · Live' : 'Swiggy MCP · Sandbox';

  return (
    <>
    <header className="app-header">
      <div className={cn('container app-header__inner', containerClassName)}>
        <div className="app-header__left">
          {leftSlot}
          <BrandLogo to={logoTo} subtitle={brandSubtitle} />
          {locationLabel && (
            <button
              type="button"
              className="location-pill"
              onClick={onLocationClick}
              aria-label={`Change location, currently ${locationLabel}`}
            >
              <MapPin size={15} className="location-pill__icon" aria-hidden="true" />
              <span>{locationLabel}</span>
              <ChevronDown size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        {navItems && navItems.length > 0 && (
          <nav className="desktop-nav" aria-label="Primary navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn('desktop-nav__link', isActive && 'desktop-nav__link--active')
                }
              >
                <span style={{ position: 'relative', display: 'inline-flex' }} aria-hidden="true">
                  {item.icon}
                  {item.showDot && (
                    <span
                      className="g-badge g-badge--dot g-badge--orange"
                      style={{ position: 'absolute', top: -2, right: -3 }}
                    />
                  )}
                </span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        )}

        <div className="app-header__right">
          <button
            type="button"
            className={cn('mcp-header-pill', mcpLive && 'mcp-header-pill--live')}
            onClick={() => setMcpOpen(true)}
            aria-label="Open Swiggy MCP inspector"
          >
            <span
              className={cn('g-badge g-badge--dot', mcpLive ? 'g-badge--mint' : 'g-badge--orange')}
              aria-hidden="true"
            />
            <span>{mcpLabel}</span>
            {mcpTraceCount > 0 && (
              <span className="mcp-header-pill__count">{mcpTraceCount}</span>
            )}
          </button>
          {rightSlot}
        </div>
      </div>
    </header>
    <McpInfoDrawer
      open={mcpOpen}
      onClose={() => setMcpOpen(false)}
      status={mcpStatus}
      onTraceCountChange={setMcpTraceCount}
    />
    </>
  );
}
