import { ChevronRight } from 'lucide-react';
import { AvatarGroup, type AvatarGroupMember } from './AvatarGroup';
import { Badge, type BadgeTone } from './Badge';
import { Card } from './Card';
import type { PlanSummary } from '@/types';

export interface PlanCardProps {
  plan: PlanSummary;
  participants: AvatarGroupMember[];
  onClick?: (plan: PlanSummary) => void;
}

const STATUS_BADGE: Record<PlanSummary['status'], { label: string; tone: BadgeTone }> = {
  voting: { label: 'Voting open', tone: 'warning-gradient' },
  checkout: { label: 'Checkout open', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'mint' },
};

export function PlanCard({ plan, participants, onClick }: PlanCardProps) {
  const statusMeta = STATUS_BADGE[plan.status];
  const cardBody = (
    <div className="g-plan-card">
      <div className="g-plan-card__content">
        <div className="g-plan-card__header">
          <h3 className="g-plan-card__title">{plan.title}</h3>
          <Badge tone={statusMeta.tone} size="sm">
            {plan.statusLabel ?? statusMeta.label}
          </Badge>
        </div>
        <div className="g-plan-card__meta">
          <AvatarGroup members={participants} size="xs" max={4} />
          <span>
            {plan.voteCount}/{plan.totalMembers} ready
            {plan.venue ? ` · ${plan.venue}` : ''}
          </span>
        </div>
      </div>
      <ChevronRight size={20} className="g-plan-card__chevron" aria-hidden="true" />
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={() => onClick(plan)}
        className="g-card g-card--sunset g-card--pad-md g-card--interactive"
        style={{ width: '100%' }}
        aria-label={`Open plan ${plan.title}`}
      >
        {cardBody}
      </button>
    );
  }

  return (
    <Card as="article" variant="sunset" padding="md">
      {cardBody}
    </Card>
  );
}
