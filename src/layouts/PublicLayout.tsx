import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

/**
 * Public marketing layout for the Gather Landing Page (`/`).
 * Intentionally omits application header navigation and mobile bottom nav.
 */
export function PublicLayout() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return (
    <div className="public-shell">
      <Outlet />
    </div>
  );
}
