import { BrandLogo } from '@/components';
import { ROUTES } from '@/routes/paths';

export interface LandingFooterProps {
  onExplore?: () => void;
  onOpenHome?: () => void;
}

export function LandingFooter({ onExplore, onOpenHome }: LandingFooterProps) {
  return (
    <footer className="gl-footer">
      <div className="gl-container">
        <div className="gl-footer__grid">
          <div className="gl-footer__brand">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <BrandLogo to={ROUTES.LANDING} height={48} />
            </div>
            <p style={{ fontSize: 14, color: 'var(--gl-secondary)', maxWidth: 320 }}>
              A social discovery and planning experience for dining, events, and everything in
              between.
            </p>
          </div>

          <div className="gl-footer__col">
            <h4 className="gl-footer__heading">Product</h4>
            <a href="#discover" className="gl-footer__link">Discover</a>
            <a href="#how-it-works" className="gl-footer__link">How It Works</a>
            <a href="#features" className="gl-footer__link">Features</a>
          </div>

          <div className="gl-footer__col">
            <h4 className="gl-footer__heading">2gather</h4>
            <a href="#top" className="gl-footer__link">About</a>
            <a href="#how-it-works" className="gl-footer__link">Our Vision</a>
          </div>

          <div className="gl-footer__col gl-footer__col--wide">
            <h4 className="gl-footer__heading">Explore</h4>
            {onExplore ? (
              <button
                type="button"
                className="gl-footer__link"
                style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer' }}
                onClick={onExplore}
              >
                Dineout &amp; Scenes
              </button>
            ) : (
              <a href="#discover" className="gl-footer__link">Dineout</a>
            )}
            {onOpenHome ? (
              <button
                type="button"
                className="gl-footer__link"
                style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer' }}
                onClick={onOpenHome}
              >
                Open 2gather App
              </button>
            ) : (
              <a href="#discover" className="gl-footer__link">Scenes</a>
            )}
          </div>
        </div>

        <div className="gl-footer__bottom">
          <p>© 2026 Swiggy 2gather. Hackathon prototype.</p>
        </div>
      </div>
    </footer>
  );
}
