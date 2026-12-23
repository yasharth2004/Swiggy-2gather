import { CheckCircle2, QrCode } from 'lucide-react';
import { ASSETS } from '@/assets';

export function HowItWorks() {
  return (
    <section id="how-it-works" className="gl-section gl-section--white">
      <div className="gl-container">
        <div className="gl-center-head">
          <h2 className="gl-section-title">
            From &lsquo;What&apos;s the plan?&rsquo; to &lsquo;We&apos;re booked.&rsquo;
          </h2>
        </div>

        <div className="gl-steps-grid">
          {/* Step 01 */}
          <article className="gl-step-card">
            <div className="gl-step-preview">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>Who&apos;s free tonight</span>
                <span className="gl-pill gl-pill--mint">3 online</span>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                {[ASSETS.avatars.ananya, ASSETS.avatars.rahul, ASSETS.avatars.sneha].map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '9999px',
                      objectFit: 'cover',
                      border: '2px solid var(--gl-green)',
                    }}
                  />
                ))}
              </div>
              <div className="gl-step-mini-venue">
                <img src={ASSETS.venues.toitBrewpub} alt="Toit Brewpub" className="gl-step-mini-venue__img" loading="lazy" decoding="async" />
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700 }}>Toit Brewpub</p>
                  <p style={{ fontSize: 12, color: 'var(--gl-secondary)' }}>2 friends saved this</p>
                </div>
              </div>
            </div>
            <div>
              <span className="gl-step-num gl-tabular">01</span>
              <h3 className="gl-step-title">Discover the vibe</h3>
              <p className="gl-step-desc">
                See who&apos;s free and discover places your friends are excited about.
              </p>
            </div>
          </article>

          {/* Step 02 */}
          <article className="gl-step-card">
            <div className="gl-step-preview">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="gl-avatar-stack gl-avatar-stack--md" aria-hidden="true">
                  {[ASSETS.avatars.ananya, ASSETS.avatars.rahul, ASSETS.avatars.aarav].map((src, i) => (
                    <img key={i} src={src} alt="" className="gl-avatar-stack__img" loading="lazy" decoding="async" />
                  ))}
                </div>
                <span className="gl-pill gl-pill--mint">4 Going</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
                  <span>The Courtyard Social</span>
                  <span className="gl-tabular" style={{ color: 'var(--gl-orange-text)' }}>
                    4 votes
                  </span>
                </div>
                <div className="gl-progress">
                  <div className="gl-progress__fill" style={{ width: '80%' }} />
                </div>
              </div>
              <div
                style={{
                  background: 'var(--gl-cream)',
                  border: '1px solid var(--gl-border)',
                  borderRadius: 'var(--gl-r-md)',
                  padding: '8px 12px',
                  fontSize: 12,
                }}
              >
                <strong>Rahul:</strong> 8:30 PM works for everyone!
              </div>
            </div>
            <div>
              <span className="gl-step-num gl-tabular">02</span>
              <h3 className="gl-step-title">Plan together</h3>
              <p className="gl-step-desc">
                Invite friends, vote on places, and settle the details in one shared room.
              </p>
            </div>
          </article>

          {/* Step 03 */}
          <article className="gl-step-card">
            <div className="gl-step-preview">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--gl-emerald)', fontWeight: 700, fontSize: 14 }}>
                  <CheckCircle2 size={18} aria-hidden="true" />
                  <span>Confirmed</span>
                </div>
                <QrCode size={22} aria-hidden="true" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src={ASSETS.venues.rooftopDining} alt="Booked venue" className="gl-step-mini-venue__img" loading="lazy" decoding="async" />
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700 }}>Rooftop Dining</p>
                  <p className="gl-tabular" style={{ fontSize: 12, color: 'var(--gl-secondary)' }}>
                    Sat, 8:30 PM · Table for 5
                  </p>
                </div>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: 8,
                  borderTop: '1px solid var(--gl-border)',
                }}
              >
                <div className="gl-avatar-stack gl-avatar-stack--sm" aria-hidden="true">
                  {[ASSETS.avatars.ananya, ASSETS.avatars.rahul, ASSETS.avatars.sneha, ASSETS.avatars.kabir].map(
                    (src, i) => (
                      <img key={i} src={src} alt="" className="gl-avatar-stack__img" loading="lazy" decoding="async" />
                    )
                  )}
                </div>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Pass ready</span>
              </div>
            </div>
            <div>
              <span className="gl-step-num gl-tabular">03</span>
              <h3 className="gl-step-title">Book and go</h3>
              <p className="gl-step-desc">
                Confirm your group booking and get ready for a great night out.
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
