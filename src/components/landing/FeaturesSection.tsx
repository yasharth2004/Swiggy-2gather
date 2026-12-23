import { Compass, MessageSquareMore, Ticket, Users } from 'lucide-react';

const FEATURES = [
  {
    icon: Users,
    title: 'Live Friend Status',
    description: 'See who is available tonight.',
  },
  {
    icon: Compass,
    title: 'Personalized Discovery',
    description: 'Find restaurants and events suited to your group.',
  },
  {
    icon: MessageSquareMore,
    title: 'Collaborative Plans',
    description: 'Invite, vote, chat, and RSVP together.',
  },
  {
    icon: Ticket,
    title: 'Seamless Booking',
    description: 'Move from a shared decision to a confirmed plan.',
  },
] as const;

export function FeaturesSection() {
  return (
    <section id="features" className="gl-section gl-section--white">
      <div className="gl-container">
        <div className="gl-center-head">
          <h2 className="gl-section-title">Everything your group needs.</h2>
        </div>

        <div className="gl-features-grid">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <article key={title} className="gl-feature-card">
              <span className="gl-feature-card__icon" aria-hidden="true">
                <Icon size={22} />
              </span>
              <h3 style={{ fontSize: 18, fontWeight: 700, color: 'var(--gl-dark)' }}>{title}</h3>
              <p style={{ fontSize: 14, color: 'var(--gl-secondary)' }}>{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
