import { ArrowRight, Bookmark, Star } from 'lucide-react';
import { LANDING_EXPERIENCES, type LandingExperience } from './landingData';

export interface ExperienceShowcaseProps {
  savedIds: string[];
  onToggleSave: (experience: LandingExperience) => void;
  onSelectExperience?: (experience: LandingExperience) => void;
  onCreatePlan?: (experienceId: string) => void;
  onExploreAll?: () => void;
}

export function ExperienceShowcase({
  savedIds,
  onToggleSave,
  onSelectExperience,
  onCreatePlan,
  onExploreAll,
}: ExperienceShowcaseProps) {
  return (
    <section id="discover" className="gl-section gl-section--bg">
      <div className="gl-container">
        <div className="gl-discover-head">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2 className="gl-section-title">Find your kind of night.</h2>
            <p className="gl-section-subtitle">
              From rooftop dinners to live gigs, discover experiences your whole crew will love.
            </p>
          </div>
          {onExploreAll ? (
            <button
              type="button"
              className="gl-section-link"
              style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}
              onClick={onExploreAll}
            >
              <span>Explore all experiences</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          ) : (
            <a href="#discover" className="gl-section-link">
              <span>Explore all experiences</span>
              <ArrowRight size={17} aria-hidden="true" />
            </a>
          )}
        </div>

        <div className="gl-exp-track">
          {LANDING_EXPERIENCES.map((exp) => {
            const isSaved = savedIds.includes(exp.experienceId);
            return (
              <article key={exp.id} className="gl-exp-card">
                <div className="gl-exp-card__media">
                  <button
                    type="button"
                    className="gl-exp-card__link"
                    style={{ height: '100%' }}
                    onClick={() => onSelectExperience?.(exp)}
                    aria-label={`Explore ${exp.title}`}
                  >
                    <img
                      src={exp.imageUrl}
                      alt={exp.title}
                      className="gl-exp-card__img"
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                  <span
                    className={
                      exp.accentTag
                        ? 'gl-exp-card__tag gl-exp-card__tag--accent'
                        : 'gl-exp-card__tag'
                    }
                  >
                    {exp.tag}
                  </span>
                  <button
                    type="button"
                    aria-label={isSaved ? `Remove bookmark for ${exp.title}` : `Bookmark ${exp.title}`}
                    aria-pressed={isSaved}
                    onClick={() => onToggleSave(exp)}
                    className={
                      isSaved
                        ? 'gl-exp-card__bookmark gl-exp-card__bookmark--saved'
                        : 'gl-exp-card__bookmark'
                    }
                  >
                    <Bookmark
                      size={17}
                      fill={isSaved ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="gl-exp-card__body">
                  <button
                    type="button"
                    className="gl-exp-card__link"
                    onClick={() => onSelectExperience?.(exp)}
                  >
                    <div className="gl-exp-card__top">
                      <h3 className="gl-exp-card__title">{exp.title}</h3>
                      <span className="gl-rating-pill gl-tabular">
                        <Star size={12} fill="currentColor" aria-hidden="true" />
                        <span>{exp.rating}</span>
                      </span>
                    </div>
                    <p className="gl-exp-card__loc">{exp.location}</p>
                  </button>

                  <div className="gl-exp-card__foot">
                    <span className="gl-exp-card__price gl-tabular">{exp.priceLabel}</span>
                    <div className="gl-exp-card__actions">
                      <div className="gl-avatar-stack gl-avatar-stack--sm" aria-hidden="true">
                        {exp.friendAvatars.map((avatar, index) => (
                          <img
                            key={`${exp.id}-f-${index}`}
                            src={avatar}
                            alt=""
                            className="gl-avatar-stack__img"
                          />
                        ))}
                      </div>
                      {onCreatePlan && (
                        <button
                          type="button"
                          className="gl-pill gl-pill--peach"
                          style={{ border: 0, cursor: 'pointer', padding: '5px 10px' }}
                          onClick={() => onCreatePlan(exp.experienceId)}
                        >
                          Plan
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
