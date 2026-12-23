import { Heart, UserPlus, Zap } from 'lucide-react';
import { LANDING_SOCIAL_FEED, type LandingActivityItem } from './landingData';

export interface SocialPresenceProps {
  onAction?: (item: LandingActivityItem) => void;
}

export function SocialPresence({ onAction }: SocialPresenceProps) {
  return (
    <section className="gl-section gl-section--peach">
      <div className="gl-container gl-presence-grid">
        <div className="gl-presence__copy">
          <h2 className="gl-section-title">See who&apos;s up for it.</h2>
          <p className="gl-section-subtitle">
            Know when your friends are free, what they&apos;re interested in, and which plans are
            picking up momentum.
          </p>

          <div className="gl-presence-benefits">
            <div className="gl-benefit">
              <span className="gl-benefit__icon" aria-hidden="true">
                <Zap size={20} />
              </span>
              <span>Live availability</span>
            </div>
            <div className="gl-benefit">
              <span className="gl-benefit__icon" aria-hidden="true">
                <Heart size={20} />
              </span>
              <span>Shared interests</span>
            </div>
            <div className="gl-benefit">
              <span className="gl-benefit__icon" aria-hidden="true">
                <UserPlus size={20} />
              </span>
              <span>Instant group invitations</span>
            </div>
            <span className="gl-preview-badge" style={{ alignSelf: 'flex-start' }}>
              Illustrative activity preview
            </span>
          </div>
        </div>

        <div className="gl-feed-card">
          {LANDING_SOCIAL_FEED.map((item) => (
            <div
              key={item.id}
              className={
                item.highlight ? 'gl-feed-item gl-feed-item--highlight' : 'gl-feed-item'
              }
            >
              <div className="gl-feed-item__left">
                <span className="gl-preview-avatar-wrap">
                  <img src={item.avatarUrl} alt={item.name} className="gl-feed-item__avatar" loading="lazy" decoding="async" />
                  {item.highlight && <span className="gl-preview-dot" aria-hidden="true" />}
                </span>
                <div>
                  <p className="gl-feed-item__title">{item.title}</p>
                  <p className="gl-feed-item__meta gl-tabular">{item.meta}</p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {item.badgeLabel && (
                  <span className={item.highlight ? 'gl-pill gl-pill--mint' : 'gl-pill gl-pill--neutral'}>
                    {item.badgeLabel}
                  </span>
                )}
                {item.actionLabel && (
                  <button
                    type="button"
                    className={
                      item.highlight
                        ? 'gl-btn gl-btn--primary gl-btn--sm'
                        : 'gl-pill gl-pill--peach'
                    }
                    style={!item.highlight ? { border: 0, cursor: 'pointer', padding: '6px 14px' } : undefined}
                    onClick={() => onAction?.(item)}
                  >
                    {item.actionLabel}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
