import { ArrowRight, CheckCircle2, MapPin, Star } from 'lucide-react';
import { ASSETS } from '@/assets';
import { BrandLogo } from '@/components';
import { ROUTES } from '@/routes/paths';
import { LANDING_FRIENDS, LANDING_HERO_EXPERIENCE_ID } from './landingData';

export interface HeroSectionProps {
  onExplore?: () => void;
  onCreatePlan?: (experienceId: string) => void;
}

export function HeroSection({ onExplore, onCreatePlan }: HeroSectionProps) {
  const previewFriends = [
    LANDING_FRIENDS[0],
    LANDING_FRIENDS[1],
    LANDING_FRIENDS[2],
    LANDING_FRIENDS[4],
  ];

  return (
    <section id="top" className="gl-hero">
      <div className="gl-container gl-hero__grid">
        {/* Left Copy Column */}
        <div className="gl-hero__copy">
          <div className="gl-status-pill">
            <span className="gl-status-pill__dot" aria-hidden="true" />
            <span>Your city is alive tonight</span>
          </div>

          <h1 className="gl-hero__title">
            Going out is better <span className="gl-text-orange">together.</span>
          </h1>

          <p className="gl-hero__desc">
            Discover great places, see who&apos;s free, and turn your next group chat into a real
            plan. Swiggy 2gather brings dining, live events, and friends together in one place.
          </p>

          <div className="gl-hero__ctas">
            {onExplore ? (
              <button
                type="button"
                className="gl-btn gl-btn--primary gl-btn--lg"
                onClick={onExplore}
              >
                <span>Explore 2gather</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            ) : (
              <a href="#discover" className="gl-btn gl-btn--primary gl-btn--lg">
                <span>Explore 2gather</span>
                <ArrowRight size={18} aria-hidden="true" />
              </a>
            )}
            <a href="#how-it-works" className="gl-btn gl-btn--outline gl-btn--lg">
              See How It Works
            </a>
          </div>

          <div className="gl-hero__friends">
            <div className="gl-avatar-stack gl-avatar-stack--lg" aria-hidden="true">
              {LANDING_FRIENDS.map((friend) => (
                <img
                  key={friend.name}
                  src={friend.avatarUrl}
                  alt=""
                  decoding="async"
                  className="gl-avatar-stack__img"
                />
              ))}
            </div>
            <p className="gl-hero__friends-copy">
              Made for spontaneous plans and memorable nights.
            </p>
          </div>
        </div>

        {/* Right Layered Product Preview Column */}
        <div className="gl-hero__visual">
          <div className="gl-hero__glow" aria-hidden="true" />

          <div className="gl-preview-card">
            <div className="gl-preview-card__head">
              <BrandLogo
                to={ROUTES.LANDING}
                height={24}
                className="gl-preview-brand__link"
              />
              <span className="gl-preview-loc">
                <MapPin size={13} style={{ color: 'var(--gl-orange)' }} aria-hidden="true" />
                <span>Indiranagar, Bengaluru</span>
              </span>
            </div>

            <div className="gl-preview-friends">
              <div className="gl-preview-friends__head">
                <span style={{ fontSize: 14, fontWeight: 700 }}>Friends Free Tonight</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gl-emerald)' }}>
                  4 available
                </span>
              </div>
              <div className="gl-preview-friends__grid">
                {previewFriends.map((friend) => (
                  <div key={friend.name} className="gl-preview-friend">
                    <span className="gl-preview-avatar-wrap">
                      <img src={friend.avatarUrl} alt={friend.name} className="gl-preview-avatar" />
                      <span className="gl-preview-dot" aria-hidden="true" />
                    </span>
                    <span>{friend.name}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="gl-preview-plan">
              <div className="gl-preview-plan__inner">
                <div className="gl-preview-plan__media">
                  <img
                    src={ASSETS.venues.rooftopLiveMusic}
                    alt="Indie Live Music Night"
                    className="gl-preview-plan__img"
                    decoding="async"
                    fetchPriority="high"
                  />
                  <span className="gl-preview-plan__tag">Scenes · Live Music</span>
                </div>
                <div className="gl-preview-plan__body">
                  <div className="gl-preview-plan__top">
                    <div>
                      <h3 className="gl-preview-plan__title">Indie Live Music Night</h3>
                      <p className="gl-preview-plan__meta">Koramangala · Tonight, 8:30 PM</p>
                    </div>
                    <span className="gl-rating-pill gl-tabular">
                      <Star size={12} fill="currentColor" aria-hidden="true" />
                      <span>4.7</span>
                    </span>
                  </div>

                  <div className="gl-preview-plan__footer">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="gl-avatar-stack gl-avatar-stack--md" aria-hidden="true">
                        {LANDING_FRIENDS.slice(0, 3).map((friend) => (
                          <img
                            key={friend.name}
                            src={friend.avatarUrl}
                            alt=""
                            className="gl-avatar-stack__img"
                          />
                        ))}
                      </div>
                      <span className="gl-preview-plan__meta gl-tabular">₹499 / person</span>
                    </div>
                    <button
                      type="button"
                      className="gl-btn gl-btn--primary gl-btn--sm"
                      onClick={() => onCreatePlan?.(LANDING_HERO_EXPERIENCE_ID)}
                    >
                      Create Plan
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Floating Card 1 */}
          <div className="gl-float gl-float--available" aria-hidden="true">
            <img src={ASSETS.avatars.ananya} alt="" className="gl-float__avatar" />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span className="gl-status-pill__dot" style={{ width: 7, height: 7 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gl-emerald)' }}>
                  Available now
                </span>
              </div>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--gl-dark)' }}>
                Ananya is free tonight
              </p>
            </div>
          </div>

          {/* Floating Card 2 */}
          <div className="gl-float gl-float--vote" aria-hidden="true">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
              <span style={{ color: 'var(--gl-secondary)' }}>Group vote</span>
              <span className="gl-tabular" style={{ color: 'var(--gl-orange-text)' }}>
                4 of 5 voted
              </span>
            </div>
            <div className="gl-progress">
              <div className="gl-progress__fill" style={{ width: '80%' }} />
            </div>
          </div>

          {/* Floating Card 3 */}
          <div className="gl-float gl-float--confirmed" aria-hidden="true">
            <span className="gl-float__icon">
              <CheckCircle2 size={20} />
            </span>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--gl-dark)' }}>
                Table confirmed
              </p>
              <p className="gl-tabular" style={{ fontSize: 12, color: 'var(--gl-secondary)' }}>
                Saturday · 8:30 PM
              </p>
            </div>
          </div>

          {/* Compact mobile status strip */}
          <div className="gl-mobile-status-strip">
            <div className="gl-mobile-status-chip">
              <span className="gl-status-pill__dot" aria-hidden="true" />
              <span>Ananya is free</span>
            </div>
            <div className="gl-mobile-status-chip">
              <CheckCircle2 size={15} style={{ color: 'var(--gl-emerald)' }} aria-hidden="true" />
              <span className="gl-tabular">Sat · 8:30 PM</span>
            </div>
          </div>

          <span className="gl-preview-badge" style={{ marginTop: 14, zIndex: 10 }}>
            Illustrative product preview · Sample data
          </span>
        </div>
      </div>
    </section>
  );
}
