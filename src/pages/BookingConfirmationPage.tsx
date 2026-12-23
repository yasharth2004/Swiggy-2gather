import { CheckCircle2, Share2, Utensils } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  AvatarGroup,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSkeleton,
  useToast,
} from '@/components';
import { ASSETS } from '@/assets';
import { ROUTES, buildPlanRoomPath } from '@/routes/paths';
import { bookingService } from '@/services';
import type { BookingRecord } from '@/types/booking';

function DemoQrCode({ label }: { label: string }) {
  return (
    <svg
      width="132"
      height="132"
      viewBox="0 0 25 25"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label}
    >
      <rect width="25" height="25" fill="#FFFFFF" />
      <rect x="1" y="1" width="7" height="7" fill="#1B0D0B" />
      <rect x="2" y="2" width="5" height="5" fill="#FFFFFF" />
      <rect x="3" y="3" width="3" height="3" fill="#1B0D0B" />
      <rect x="17" y="1" width="7" height="7" fill="#1B0D0B" />
      <rect x="18" y="2" width="5" height="5" fill="#FFFFFF" />
      <rect x="19" y="3" width="3" height="3" fill="#1B0D0B" />
      <rect x="1" y="17" width="7" height="7" fill="#1B0D0B" />
      <rect x="2" y="18" width="5" height="5" fill="#FFFFFF" />
      <rect x="3" y="19" width="3" height="3" fill="#1B0D0B" />
      <rect x="9" y="1" width="2" height="2" fill="#1B0D0B" />
      <rect x="12" y="1" width="1" height="3" fill="#1B0D0B" />
      <rect x="14" y="2" width="2" height="2" fill="#1B0D0B" />
      <rect x="9" y="4" width="2" height="2" fill="#1B0D0B" />
      <rect x="13" y="5" width="3" height="1" fill="#1B0D0B" />
      <rect x="10" y="7" width="2" height="2" fill="#1B0D0B" />
      <rect x="13" y="7" width="2" height="2" fill="#1B0D0B" />
      <rect x="1" y="9" width="2" height="2" fill="#1B0D0B" />
      <rect x="4" y="10" width="3" height="2" fill="#1B0D0B" />
      <rect x="8" y="9" width="2" height="3" fill="#1B0D0B" />
      <rect x="11" y="10" width="3" height="2" fill="#1B0D0B" />
      <rect x="15" y="9" width="2" height="2" fill="#1B0D0B" />
      <rect x="19" y="9" width="3" height="2" fill="#1B0D0B" />
      <rect x="23" y="10" width="1" height="3" fill="#1B0D0B" />
      <rect x="2" y="13" width="2" height="2" fill="#1B0D0B" />
      <rect x="5" y="13" width="2" height="3" fill="#1B0D0B" />
      <rect x="9" y="13" width="3" height="2" fill="#1B0D0B" />
      <rect x="13" y="13" width="2" height="2" fill="#1B0D0B" />
      <rect x="16" y="12" width="2" height="3" fill="#1B0D0B" />
      <rect x="19" y="13" width="3" height="2" fill="#1B0D0B" />
      <rect x="9" y="16" width="2" height="2" fill="#1B0D0B" />
      <rect x="12" y="16" width="3" height="2" fill="#1B0D0B" />
      <rect x="16" y="16" width="3" height="3" fill="#1B0D0B" />
      <rect x="20" y="16" width="2" height="2" fill="#1B0D0B" />
      <rect x="23" y="17" width="1" height="2" fill="#1B0D0B" />
      <rect x="10" y="19" width="2" height="2" fill="#1B0D0B" />
      <rect x="13" y="20" width="2" height="3" fill="#1B0D0B" />
      <rect x="16" y="20" width="2" height="2" fill="#1B0D0B" />
      <rect x="19" y="19" width="3" height="2" fill="#1B0D0B" />
      <rect x="22" y="21" width="2" height="3" fill="#1B0D0B" />
      <rect x="9" y="22" width="3" height="2" fill="#1B0D0B" />
      <rect x="16" y="23" width="4" height="1" fill="#1B0D0B" />
    </svg>
  );
}

export function BookingConfirmationPage() {
  const { id: bookingIdParam } = useParams();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const refParam = bookingIdParam ?? searchParams.get('ref');
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [nudged, setNudged] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const byRef = refParam
          ? await bookingService.getBookingByReference(refParam)
          : undefined;
        const resolved = byRef ?? (await bookingService.listBookings())[0] ?? null;
        if (active) setBooking(resolved);
      } finally {
        if (active) setIsLoaded(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [refParam]);

  if (!isLoaded) {
    return (
      <div className="planning-page" aria-label="Loading booking confirmation">
        <LoadingSkeleton variant="card" height={120} />
        <div className="planning-grid">
          <LoadingSkeleton variant="card" height={340} />
          <LoadingSkeleton variant="card" height={240} />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <EmptyState
        title="Booking not found"
        description="We couldn't find a confirmed booking for that reference."
        action={
          <Link to={ROUTES.HOME} className="g-btn g-btn--primary g-btn--md">
            Go Home
          </Link>
        }
      />
    );
  }

  const pendingNames = booking.members
    .filter((member) => !member.paid)
    .map((member) => member.name);

  const handleShare = async () => {
    const shareText = `Booked ${booking.experienceTitle} (${booking.dateLabel}) at ${booking.venue}! Ref #${booking.reference}`;
    try {
      await navigator.clipboard.writeText(shareText);
      showToast({
        title: 'Booking details copied',
        description: 'Ready to share with your group.',
        tone: 'success',
      });
    } catch {
      showToast({ title: 'Booking reference', description: shareText, tone: 'info' });
    }
  };

  const handleToggleDinner = async () => {
    try {
      const updated = await bookingService.toggleDinnerAddon(booking.reference);
      if (updated) {
        setBooking(updated);
        showToast({
          title: updated.dinnerAddonAdded
            ? 'Added Toit Brewpub to plan!'
            : 'Removed dinner add-on',
          description: updated.dinnerAddonAdded
            ? 'Demo table hold added for 6:00 PM.'
            : undefined,
          tone: updated.dinnerAddonAdded ? 'success' : 'info',
        });
      }
    } catch {
      showToast({ title: 'Could not update add-on', tone: 'error' });
    }
  };

  const handleNudge = () => {
    setNudged(true);
    showToast({
      title: `Nudged ${pendingNames.join(', ')}`,
      description: 'Reminded them to complete their share.',
      tone: 'success',
    });
  };

  return (
    <div className="planning-page">
      {/* Success Hero */}
      <section className="confirm-hero">
        <span className="confirm-check" aria-hidden="true">
          <CheckCircle2 size={30} />
        </span>
        <Badge tone="amber" size="sm">Simulated demo booking</Badge>
        <h1 className="planning-title">Spot locked! You&apos;re going</h1>
        <p className="planning-subtitle">
          Booking ID <strong className="tabular-nums">#{booking.reference}</strong> · Paid ₹
          {booking.amountPaid} ({booking.paymentMethodLabel})
        </p>
      </section>

      <div className="planning-grid">
        {/* Left Column: Perforated Digital Ticket */}
        <Card as="section" variant="elevated" padding="none" className="ticket-card" aria-label="Digital group ticket">
          <div className="ticket-top">
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              <Badge tone="orange" size="sm">{booking.platform} · general entry</Badge>
              <Badge tone="mint" size="sm">Demo pass</Badge>
            </div>
            <h2 className="section-title" style={{ fontSize: 'var(--text-headline-lg)' }}>
              {booking.experienceTitle}
            </h2>
            <p className="planning-subtitle">
              {booking.dateLabel} · {booking.venue}
            </p>
          </div>

          <div className="ticket-divider" aria-hidden="true">
            <span className="ticket-notch ticket-notch--left" />
            <span className="ticket-dash" />
            <span className="ticket-notch ticket-notch--right" />
          </div>

          <div className="ticket-qr-wrap">
            <div className="ticket-qr-box">
              <DemoQrCode label={`Demo QR pass for booking ${booking.reference}`} />
            </div>
            <span className="section-meta">Demo QR code · Scan simulation at entry</span>
          </div>

          <div className="ticket-footer">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
              <AvatarGroup members={booking.members} size="xs" max={4} />
              <span className="section-meta tabular-nums">
                {booking.paidCount}/{booking.totalSpots} paid
                {pendingNames.length > 0 ? ` · Waiting on ${pendingNames[0]}` : ' · All set!'}
              </span>
            </div>
            {pendingNames.length > 0 && (
              <Button size="sm" variant="ghost" onClick={handleNudge} disabled={nudged}>
                {nudged ? 'Nudged ✓' : 'Nudge'}
              </Button>
            )}
          </div>
        </Card>

        {/* Right Column: Dineout Cross-Sell + Actions */}
        <aside className="planning-col">
          <section className="section-block" aria-label="Dineout cross-sell">
            <div className="section-header">
              <h2 className="section-title">Grab dinner before the show?</h2>
              <Badge tone="orange" size="sm">Nearby Dineout</Badge>
            </div>

            <Card variant="sunset" padding="md">
              <div className="cross-sell-card">
                <div className="cross-sell-card__top">
                  <img
                    src={ASSETS.venues.toitBrewpub}
                    alt="Toit Brewpub warm-lit rooftop dining"
                    className="cross-sell-card__img"
                  />
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <h3 className="selected-exp__title">Toit Brewpub</h3>
                      <Badge tone="orange" size="sm">88% match</Badge>
                    </div>
                    <p className="selected-exp__meta">
                      350m away · Table for {booking.totalSpots} at 6:00 PM · ₹600/person
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--color-outline)',
                    flexWrap: 'wrap',
                  }}
                >
                  <Button
                    size="sm"
                    variant={booking.dinnerAddonAdded ? 'secondary' : 'primary'}
                    leftIcon={<Utensils size={14} />}
                    onClick={() => void handleToggleDinner()}
                  >
                    {booking.dinnerAddonAdded ? 'Added to plan ✓' : 'Add dinner to plan'}
                  </Button>
                  <Link to={ROUTES.EXPLORE} className="section-link">
                    View more
                  </Link>
                </div>
              </div>
            </Card>
          </section>

          <div className="confirm-actions">
            <Link to={buildPlanRoomPath(booking.planId)} className="g-btn g-btn--secondary g-btn--lg">
              Back to plan room
            </Link>
            <Button
              variant="primary"
              size="lg"
              leftIcon={<Share2 size={16} />}
              onClick={() => void handleShare()}
            >
              Share booking
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
