export interface FinalCTAProps {
  onGetStarted?: () => void;
  onExplore?: () => void;
}

export function FinalCTA({ onGetStarted, onExplore }: FinalCTAProps) {
  return (
    <section id="cta" className="gl-final-cta">
      <span className="gl-final-cta__orb gl-final-cta__orb--tl" aria-hidden="true" />
      <span className="gl-final-cta__orb gl-final-cta__orb--br" aria-hidden="true" />

      <div className="gl-container gl-final-cta__inner">
        <h2 className="gl-city__title">Your next great night starts here.</h2>
        <p style={{ fontSize: 18, color: 'var(--gl-white)', maxWidth: 520, opacity: 0.95 }}>
          Bring your friends, discover something new, and make a plan with Swiggy 2gather.
        </p>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 14,
            paddingTop: 6,
          }}
        >
          {onGetStarted ? (
            <button
              type="button"
              className="gl-btn gl-btn--white gl-btn--lg"
              onClick={onGetStarted}
            >
              Get Started
            </button>
          ) : (
            <a href="#discover" className="gl-btn gl-btn--white gl-btn--lg">
              Get Started
            </a>
          )}
          {onExplore ? (
            <button
              type="button"
              className="gl-btn gl-btn--outline-white gl-btn--lg"
              onClick={onExplore}
            >
              Explore Experiences
            </button>
          ) : (
            <a href="#discover" className="gl-btn gl-btn--outline-white gl-btn--lg">
              Explore Experiences
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
