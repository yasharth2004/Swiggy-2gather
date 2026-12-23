import {
  ArrowLeft,
  Check,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
  LoadingSkeleton,
  useToast,
} from '@/components';
import { useDemoRole } from '@/context/DemoRoleContext';
import { buildBookingPath, buildPlanRoomPath } from '@/routes/paths';
import { bookingService, discoveryService, paymentService, planService } from '@/services';
import { getWinningOption } from '@/services/planEngine';
import type { Experience, Plan } from '@/types';
import type { PaymentMethodId, PaymentMethodOption, ShareBreakdown, SpotPayment } from '@/types/booking';
import { createIdempotencyKey } from '@/utils/submissionGuard';

const METHOD_ICON: Record<PaymentMethodId, typeof Smartphone> = {
  'upi-demo': Smartphone,
  'card-demo': CreditCard,
  'wallet-demo': Wallet,
};

export function GroupCheckoutPage() {
  const navigate = useNavigate();
  const { user } = useDemoRole();
  const { planId: planIdParam } = useParams();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const planId = planIdParam ?? searchParams.get('plan') ?? 'saturday-night-out';
  const [plan, setPlan] = useState<Plan | null>(null);
  const [experience, setExperience] = useState<Experience | null>(null);
  const [methods, setMethods] = useState<PaymentMethodOption[]>(() =>
    paymentService.getPaymentMethods()
  );
  const [share, setShare] = useState<ShareBreakdown>({
    basePrice: 499,
    groupDiscount: 50,
    convenienceFee: 0,
    totalAmount: 449,
  });
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId>('upi-demo');
  const [isLoaded, setIsLoaded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const paymentKeyRef = useRef<string>(createIdempotencyKey('pay'));

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [foundPlan, allPlans, exps, fetchedMethods] = await Promise.all([
          planService.getPlanById(planId),
          planService.listPlans(),
          discoveryService.getExperiences({ pageSize: 50 }),
          paymentService.fetchPaymentMethods(),
        ]);
        if (!active) return;

        const resolvedPlan = foundPlan ?? allPlans[0] ?? null;
        setPlan(resolvedPlan);

        if (fetchedMethods.length > 0) {
          setMethods(fetchedMethods);
          setSelectedMethod((prev) =>
            fetchedMethods.some((m) => m.id === prev) ? prev : fetchedMethods[0].id
          );
        }

        const winner = resolvedPlan ? getWinningOption(resolvedPlan) : undefined;
        const resolvedExp =
          exps.find((exp) => exp.id === winner?.experienceId) ??
          exps.find((exp) => exp.id === resolvedPlan?.primaryExperienceId) ??
          exps[0] ??
          null;
        setExperience(resolvedExp);

        if (resolvedExp) {
          const activeCount = Math.max(
            1,
            resolvedPlan?.participants.filter((m) => m.rsvp !== 'declined').length ?? 1
          );
          const quote = await paymentService.getQuote({
            planId: resolvedPlan?.id,
            experienceId: resolvedExp.id,
            baseAmount: resolvedExp.pricePerPerson,
            groupSize: activeCount,
          });
          if (active) setShare(quote);
        }
      } finally {
        if (active) setIsLoaded(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [planId]);

  if (!isLoaded) {
    return (
      <div className="planning-page" aria-label="Loading checkout">
        <LoadingSkeleton variant="card" height={76} />
        <div className="planning-grid">
          <LoadingSkeleton variant="card" height={320} />
          <LoadingSkeleton variant="card" height={320} />
        </div>
      </div>
    );
  }

  if (!experience) {
    return (
      <EmptyState
        title="Checkout unavailable"
        description="Unable to load the experience details for this plan."
        action={
          <Button variant="primary" onClick={() => navigate(buildPlanRoomPath(plan?.id ?? planId))}>
            Back to plan
          </Button>
        }
      />
    );
  }

  const winner = plan ? getWinningOption(plan) : undefined;
  const activeMembers = plan?.participants.filter((m) => m.rsvp !== 'declined') ?? [];

  const spots: SpotPayment[] = activeMembers.map((member, index) => {
    const isSelf = member.friendId === user.id;
    const status: SpotPayment['status'] = isSelf
      ? 'paying-now'
      : member.rsvp === 'going'
        ? 'paid'
        : 'pending';
    return {
      friendId: member.friendId,
      name: isSelf ? 'You' : member.name,
      avatarUrl: member.avatarUrl,
      spotNumber: index + 1,
      amount: experience.pricePerPerson,
      status,
    };
  });

  const paidBeforeYou = spots.filter((spot) => spot.status === 'paid').length;
  const progressPercent = Math.round((paidBeforeYou / Math.max(1, spots.length)) * 100);

  const handleSimulatedPay = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const methodOption = methods.find((item) => item.id === selectedMethod) ?? methods[0];
      const payment = await paymentService.processSimulatedPayment({
        planId: plan?.id ?? planId,
        userId: user.id,
        amount: share.totalAmount,
        methodId: selectedMethod,
        idempotencyKey: paymentKeyRef.current,
      });

      const booking = await bookingService.createConfirmedBooking(
        {
          planId: plan?.id ?? planId,
          planTitle: plan?.title ?? experience.title,
          experienceId: experience.id,
          experienceTitle: winner?.title ?? experience.title,
          venue: winner?.venue ?? experience.venue,
          platform: experience.platform,
          dateLabel: plan?.dateLabel ?? experience.dateLabel,
          imageUrl: experience.imageUrl,
          amountPaid: payment.amountPaid,
          paymentMethodLabel: methodOption.label,
          paymentTransactionId: payment.transactionId,
          members: spots.map((spot) => ({
            id: spot.friendId,
            name: spot.name,
            avatarUrl: spot.avatarUrl,
            paid: spot.status === 'paid' || spot.status === 'paying-now',
          })),
        },
        createIdempotencyKey('book')
      );

      if (plan) {
        await planService.markPlanConfirmed(plan.id);
      }

      showToast({
        title: 'Simulated payment complete',
        description: `Reference #${booking.reference} · No real charge was made.`,
        tone: 'success',
      });

      navigate(buildBookingPath(booking.reference, booking.planId));
    } catch (err) {
      showToast({
        title: 'Payment failed',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="planning-page">
      <header className="planning-header">
        <div className="planning-header__left">
          <IconButton
            label="Back to Plan Room"
            icon={<ArrowLeft size={18} />}
            variant="surface"
            onClick={() => navigate(buildPlanRoomPath(plan?.id ?? planId))}
          />
          <div>
            <h1 className="planning-title">Group checkout</h1>
            <p className="planning-subtitle">
              Pay only for your individual spot — no fronting the full bill
            </p>
          </div>
        </div>
        <Badge tone="orange" size="md">
          <span className="tabular-nums">
            {paidBeforeYou}/{spots.length} paid
          </span>
        </Badge>
      </header>

      {/* Clear Simulated Payment Disclaimer */}
      <div className="sim-notice" role="note">
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden="true" />
        <span>
          <strong>Simulated demo payment:</strong> No real money is charged and no card numbers,
          UPI IDs, or banking credentials are collected.
        </span>
      </div>

      <div className="planning-grid">
        {/* Left Column: Experience Summary + Group Spots */}
        <div className="planning-col">
          <Card as="section" variant="sunset" padding="md" aria-label="Selected experience">
            <div className="selected-exp">
              <img
                src={experience.imageUrl}
                alt={experience.title}
                className="selected-exp__img"
              />
              <div className="selected-exp__info">
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <Badge tone="orange" size="sm">
                    {experience.platform} · {spots.length} spots
                  </Badge>
                </div>
                <h2 className="selected-exp__title">{winner?.title ?? experience.title}</h2>
                <p className="selected-exp__meta">
                  {plan?.dateLabel ?? experience.dateLabel} · {winner?.venue ?? experience.venue}
                </p>
              </div>
            </div>
          </Card>

          <Card as="section" variant="elevated" padding="lg" aria-label="Group spots tracker">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="section-header">
                <h2 className="section-title tabular-nums">Group spots ({spots.length})</h2>
                <span className="section-meta tabular-nums">{progressPercent}% confirmed</span>
              </div>

              <div className="spots-list">
                {spots.map((spot) => (
                  <div key={spot.friendId} className="spot-row">
                    <div className="spot-row__left">
                      <Avatar
                        src={spot.avatarUrl}
                        name={spot.name}
                        size="md"
                        ring={spot.status === 'paying-now' ? 'sunset' : 'none'}
                        status={
                          spot.status === 'paid'
                            ? 'available'
                            : spot.status === 'pending'
                              ? 'pending'
                              : undefined
                        }
                      />
                      <div>
                        <p className="spot-row__name">{spot.name}</p>
                        <p className="spot-row__meta">
                          Spot #{spot.spotNumber}
                          {spot.status === 'paying-now' ? ' · Paying now' : ''}
                        </p>
                      </div>
                    </div>

                    {spot.status === 'paid' && (
                      <Badge tone="mint" size="sm">
                        <span className="tabular-nums">Paid · ₹{spot.amount}</span>
                      </Badge>
                    )}
                    {spot.status === 'paying-now' && (
                      <Badge tone="orange" size="sm">Your share</Badge>
                    )}
                    {spot.status === 'pending' && (
                      <Badge tone="amber" size="sm">Pending</Badge>
                    )}
                  </div>
                ))}
              </div>

              <div
                className="progress-track"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Group payment progress"
              >
                <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Share Breakdown + Payment Method + Simulated Pay CTA */}
        <aside className="planning-col">
          <Card as="section" variant="sunset" padding="lg" aria-label="Your share breakdown">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="section-header">
                <h2 className="section-title" style={{ fontSize: 'var(--text-title-md)' }}>
                  Your share only
                </h2>
                <Badge tone="mint" size="sm">
                  <ShieldCheck size={13} aria-hidden="true" />
                  <span>No fronting</span>
                </Badge>
              </div>

              <div className="breakdown-rows">
                <div className="breakdown-row">
                  <span>1× general spot</span>
                  <span className="tabular-nums">₹{share.basePrice}</span>
                </div>
                <div className="breakdown-row">
                  <span>Group booking discount</span>
                  <span className="breakdown-discount tabular-nums">−₹{share.groupDiscount}</span>
                </div>
                <div className="breakdown-row">
                  <span>Platform fee</span>
                  <span className="tabular-nums">₹{share.convenienceFee}</span>
                </div>
                <div className="breakdown-row breakdown-row--total">
                  <span>Total to pay</span>
                  <span className="tabular-nums">₹{share.totalAmount}</span>
                </div>
              </div>
            </div>
          </Card>

          <Card as="section" variant="elevated" padding="md" aria-label="Payment method">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <h2 className="section-title" style={{ fontSize: 'var(--text-title-md)' }}>
                Simulated payment method
              </h2>
              <div className="method-list" role="radiogroup" aria-label="Select simulated payment method">
                {methods.map((method) => {
                  const Icon = METHOD_ICON[method.id];
                  const isSelected = selectedMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedMethod(method.id)}
                      className={
                        isSelected ? 'method-option method-option--selected' : 'method-option'
                      }
                    >
                      <div className="method-option__left">
                        <span className="method-option__icon" aria-hidden="true">
                          <Icon size={17} />
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <p className="spot-row__name">{method.label}</p>
                          <p className="spot-row__meta">{method.subtitle}</p>
                        </div>
                      </div>
                      <span
                        className={
                          isSelected ? 'friend-check friend-check--checked' : 'friend-check'
                        }
                        aria-hidden="true"
                      >
                        {isSelected && <Check size={13} strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isProcessing}
            onClick={() => void handleSimulatedPay()}
          >
            {isProcessing
              ? 'Processing demo payment…'
              : `Pay ₹${share.totalAmount} & lock spot (Demo)`}
          </Button>
        </aside>
      </div>
    </div>
  );
}
