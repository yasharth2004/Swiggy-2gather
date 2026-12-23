import { ArrowRight, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { BrandLogo } from '@/components';
import { ROUTES } from '@/routes/paths';
import { LANDING_NAV_LINKS } from './landingData';

export interface LandingHeaderProps {
  onLogin?: () => void;
  onGetStarted?: () => void;
}

export function LandingHeader({ onLogin, onGetStarted }: LandingHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLinkClick = () => {
    setMenuOpen(false);
  };

  return (
    <header className="gl-header">
      <div className="gl-container gl-header__inner">
        <div className="gl-logo">
          <BrandLogo to={ROUTES.LANDING} />
        </div>

        <nav className="gl-nav" aria-label="Primary">
          {LANDING_NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="gl-nav__link">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="gl-header__actions">
          <button
            type="button"
            className="gl-login-btn"
            onClick={onLogin}
          >
            Log In
          </button>

          {onGetStarted ? (
            <button
              type="button"
              className="gl-btn gl-btn--primary gl-btn--sm"
              onClick={onGetStarted}
            >
              <span>Get Started</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : (
            <a href="#cta" className="gl-btn gl-btn--primary gl-btn--sm">
              <span>Get Started</span>
              <ArrowRight size={15} aria-hidden="true" />
            </a>
          )}

          <button
            type="button"
            className="gl-menu-btn"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="gl-mobile-menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="gl-mobile-menu" className="gl-mobile-menu" aria-label="Mobile navigation">
          {LANDING_NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="gl-mobile-menu__link"
              onClick={handleLinkClick}
            >
              {link.label}
            </a>
          ))}
          <button
            type="button"
            className="gl-mobile-menu__link gl-mobile-menu__link--accent"
            onClick={() => {
              setMenuOpen(false);
              onLogin?.();
            }}
          >
            Log In
          </button>
        </nav>
      )}
    </header>
  );
}
