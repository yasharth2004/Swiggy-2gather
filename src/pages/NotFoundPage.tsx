import { Compass, Home, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/routes/paths';

export function NotFoundPage() {
  return (
    <main className="gl-notfound">
      <section className="gl-notfound__card" aria-labelledby="not-found-title">
        <span className="g-badge g-badge--orange">404 · Page not found</span>
        <h1 id="not-found-title" className="planning-title">
          Looks like this plan moved
        </h1>
        <p className="planning-subtitle" style={{ maxWidth: 400 }}>
          We couldn&apos;t find the page you opened. Head back to 2gather to discover dining spots,
          live events, or jump into your active plans.
        </p>
        <div className="gl-notfound__actions">
          <Link to={ROUTES.LANDING} className="g-btn g-btn--secondary g-btn--md">
            <Sparkles size={16} aria-hidden="true" />
            <span>Landing page</span>
          </Link>
          <Link to={ROUTES.HOME} className="g-btn g-btn--primary g-btn--md">
            <Home size={16} aria-hidden="true" />
            <span>Go to Discover</span>
          </Link>
          <Link to={ROUTES.EXPLORE} className="g-btn g-btn--soft g-btn--md">
            <Compass size={16} aria-hidden="true" />
            <span>Explore Bengaluru</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
