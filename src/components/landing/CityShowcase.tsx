import { ArrowRight } from 'lucide-react';
import { ASSETS } from '@/assets';

export interface CityShowcaseProps {
  onDiscoverCity?: () => void;
}

export function CityShowcase({ onDiscoverCity }: CityShowcaseProps) {
  return (
    <section className="gl-city">
      <img
        src={ASSETS.city.bengaluruNightlife}
        alt="Bengaluru evening nightlife"
        className="gl-city__img"
        loading="lazy"
        decoding="async"
      />
      <div className="gl-city__scrim" aria-hidden="true" />

      <div className="gl-container gl-city__content">
        <div className="gl-city__tags">
          {['Dining', 'Live Events', 'Nightlife'].map((tag) => (
            <span key={tag} className="gl-city__tag">
              {tag}
            </span>
          ))}
        </div>

        <h2 className="gl-city__title">Your city. Your people. Your plans.</h2>
        <p className="gl-city__desc">
          Discover the places, events, and moments bringing your community together.
        </p>

        {onDiscoverCity ? (
          <button
            type="button"
            className="gl-btn gl-btn--gradient gl-btn--lg"
            onClick={onDiscoverCity}
          >
            <span>Discover Bengaluru</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        ) : (
          <a href="#discover" className="gl-btn gl-btn--gradient gl-btn--lg">
            <span>Discover Bengaluru</span>
            <ArrowRight size={18} aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
