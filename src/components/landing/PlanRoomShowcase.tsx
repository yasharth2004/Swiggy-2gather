import {
  BadgeCheck,
  CalendarCheck2,
  MessageSquare,
  Send,
  Vote,
} from 'lucide-react';
import { useState } from 'react';
import { ASSETS } from '@/assets';
import { LANDING_FRIENDS } from './landingData';

export interface PlanRoomShowcaseProps {
  onConfirm?: () => void;
}

export function PlanRoomShowcase({ onConfirm }: PlanRoomShowcaseProps) {
  const [selectedVenue, setSelectedVenue] = useState<'courtyard' | 'indie'>('courtyard');

  return (
    <section id="for-groups" className="gl-section gl-section--bg">
      <div className="gl-container">
        <div className="gl-center-head">
          <span className="gl-preview-badge" style={{ marginBottom: 12 }}>
            Interactive preview · Opens live demo Plan Room
          </span>
          <h2 className="gl-section-title">One plan. Everyone in.</h2>
        </div>

        <div className="gl-browser-wrap">
          <div className="gl-browser">
            <div className="gl-browser__chrome">
              <div className="gl-chrome-dots" aria-hidden="true">
                <span className="gl-chrome-dot" />
                <span className="gl-chrome-dot" />
                <span className="gl-chrome-dot" />
              </div>
              <div className="gl-chrome-url">2gather.app/plan/saturday-night-out</div>
              <div style={{ width: 32 }} aria-hidden="true" />
            </div>

            <div className="gl-room-head">
              <div>
                <h3 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>
                  Saturday Night Out
                </h3>
                <p className="gl-tabular" style={{ fontSize: 14, color: 'var(--gl-secondary)' }}>
                  Saturday, Dec 20 · 8:30 PM · 5 Friends
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div className="gl-avatar-stack gl-avatar-stack--lg" aria-hidden="true">
                  {LANDING_FRIENDS.map((friend) => (
                    <img
                      key={friend.name}
                      src={friend.avatarUrl}
                      alt=""
                      className="gl-avatar-stack__img"
                      loading="lazy"
                      decoding="async"
                    />
                  ))}
                </div>
                <button
                  type="button"
                  className="gl-btn gl-btn--primary gl-btn--md"
                  onClick={onConfirm}
                >
                  Confirm &amp; Book
                </button>
              </div>
            </div>

            <div className="gl-room-body">
              {/* Poll */}
              <div className="gl-room-poll">
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>Venue Poll</span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="gl-pill gl-pill--mint">3 Going</span>
                    <span className="gl-pill gl-pill--amber">1 Maybe</span>
                    <span className="gl-pill gl-pill--neutral">1 Pending</span>
                  </div>
                </div>

                <div
                  className={
                    selectedVenue === 'courtyard'
                      ? 'gl-poll-option gl-poll-option--winner'
                      : 'gl-poll-option'
                  }
                >
                  <div className="gl-poll-option__left">
                    <img
                      src={ASSETS.venues.courtyardBistro}
                      alt="The Courtyard Social"
                      className="gl-poll-option__img"
                      loading="lazy"
                      decoding="async"
                    />
                    <div>
                      <p style={{ fontSize: 16, fontWeight: 700 }}>The Courtyard Social</p>
                      <p style={{ fontSize: 12, color: 'var(--gl-secondary)' }}>
                        Whitefield · Outdoor Dining · ₹999/person
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="gl-tabular" style={{ fontSize: 13, fontWeight: 600, color: selectedVenue === 'courtyard' ? 'var(--gl-orange-text)' : 'var(--gl-secondary)' }}>
                      {selectedVenue === 'courtyard' ? '4 votes' : '3 votes'}
                    </span>
                    <button
                      type="button"
                      className={
                        selectedVenue === 'courtyard'
                          ? 'gl-btn gl-btn--primary gl-btn--sm'
                          : 'gl-btn gl-btn--outline gl-btn--sm'
                      }
                      aria-pressed={selectedVenue === 'courtyard'}
                      onClick={() => setSelectedVenue('courtyard')}
                    >
                      {selectedVenue === 'courtyard' ? 'Voted' : 'Vote'}
                    </button>
                  </div>
                </div>

                <div
                  className={
                    selectedVenue === 'indie'
                      ? 'gl-poll-option gl-poll-option--winner'
                      : 'gl-poll-option'
                  }
                >
                  <div className="gl-poll-option__left">
                    <img
                      src={ASSETS.venues.rooftopLiveMusic}
                      alt="Indie Live Music Night"
                      className="gl-poll-option__img"
                      loading="lazy"
                      decoding="async"
                    />
                    <div>
                      <p style={{ fontSize: 16, fontWeight: 700 }}>Indie Live Music Night</p>
                      <p style={{ fontSize: 12, color: 'var(--gl-secondary)' }}>
                        Koramangala · Live Gig · ₹499/person
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="gl-tabular" style={{ fontSize: 13, fontWeight: 600, color: selectedVenue === 'indie' ? 'var(--gl-orange-text)' : 'var(--gl-secondary)' }}>
                      {selectedVenue === 'indie' ? '3 votes' : '2 votes'}
                    </span>
                    <button
                      type="button"
                      className={
                        selectedVenue === 'indie'
                          ? 'gl-btn gl-btn--primary gl-btn--sm'
                          : 'gl-btn gl-btn--outline gl-btn--sm'
                      }
                      aria-pressed={selectedVenue === 'indie'}
                      onClick={() => setSelectedVenue('indie')}
                    >
                      {selectedVenue === 'indie' ? 'Voted' : 'Vote'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Chat Preview */}
              <div className="gl-room-chat">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>Plan Chat</span>
                  <div className="gl-chat-bubble">
                    <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--gl-orange-text)', marginBottom: 4 }}>
                      Ananya
                    </p>
                    <p style={{ fontSize: 14 }}>
                      Courtyard Social has outdoor tables open for 8:30 PM!
                    </p>
                  </div>
                  <div className="gl-chat-bubble">
                    <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--gl-green)', marginBottom: 4 }}>
                      Rahul
                    </p>
                    <p style={{ fontSize: 14 }}>
                      Locked my vote. Let&apos;s book before it fills up.
                    </p>
                  </div>
                </div>
                <div className="gl-chat-input-mock" aria-hidden="true">
                  <span>Message the group...</span>
                  <Send size={16} style={{ color: 'var(--gl-orange-text)' }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="gl-highlights-grid">
          {[
            { icon: Vote, title: 'Group voting', desc: 'Pick the winner without endless polls.' },
            { icon: MessageSquare, title: 'Shared chat', desc: 'Keep every detail next to the venues.' },
            { icon: CalendarCheck2, title: 'RSVP tracking', desc: 'Know who is Going, Maybe, or Pending.' },
            { icon: BadgeCheck, title: 'Easy booking', desc: 'Reserve tables and tickets in one tap.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="gl-highlight-item">
              <Icon size={22} style={{ color: 'var(--gl-orange-text)', flexShrink: 0 }} aria-hidden="true" />
              <div>
                <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 2 }}>{title}</h4>
                <p style={{ fontSize: 14, color: 'var(--gl-secondary)' }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
