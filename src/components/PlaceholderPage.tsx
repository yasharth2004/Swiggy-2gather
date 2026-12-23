import { ArrowRight, FileCode2, Layers, Monitor, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ScreenMeta } from '@/types';

interface PlaceholderPageProps {
  screen: ScreenMeta;
  children?: ReactNode;
}

export function PlaceholderPage({ screen, children }: PlaceholderPageProps) {
  return (
    <div className="placeholder-page">
      <section className="card card--tint card--padded placeholder-hero">
        <div className="placeholder-hero__content">
          <div className="placeholder-meta">
            <span className="badge badge--orange">{screen.badge}</span>
            <span className="badge badge--neutral">{screen.route}</span>
            <span className="badge badge--mint">Scaffold ready</span>
          </div>
          <h1 className="placeholder-title">{screen.title}</h1>
          <p className="placeholder-subtitle">{screen.subtitle}</p>

          {screen.nextLinks && screen.nextLinks.length > 0 && (
            <div className="placeholder-actions">
              {screen.nextLinks.map((link, index) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={index === 0 ? 'btn btn--primary' : 'btn btn--secondary'}
                >
                  {link.label}
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="placeholder-grid">
        <section className="card card--padded">
          <h2 className="placeholder-section-title">
            <Layers size={18} />
            Planned Sections
          </h2>
          <ul className="placeholder-list">
            {screen.plannedSections.map((section) => (
              <li key={section} className="placeholder-list__item">
                <span className="status-dot status-dot--online" aria-hidden="true" />
                <span>{section}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card card--padded">
          <h2 className="placeholder-section-title">
            <FileCode2 size={18} />
            Reference HTML Screens
          </h2>
          <ul className="placeholder-list">
            <li className="placeholder-list__item">
              <Monitor size={16} aria-hidden="true" />
              <span>Desktop:</span>
              <code className="placeholder-list__code">{screen.desktopRef}</code>
            </li>
            <li className="placeholder-list__item">
              <Smartphone size={16} aria-hidden="true" />
              <span>Mobile:</span>
              <code className="placeholder-list__code">{screen.mobileRef}</code>
            </li>
          </ul>
        </section>
      </div>

      {children}
    </div>
  );
}
