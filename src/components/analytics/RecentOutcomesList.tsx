import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import type { BookingOutcomeRecord } from '@/types/analytics';

export interface RecentOutcomesListProps {
  title: string;
  subtitle: string;
  outcomes: BookingOutcomeRecord[];
}

export function RecentOutcomesList({
  title,
  subtitle,
  outcomes,
}: RecentOutcomesListProps) {
  return (
    <Card as="section" variant="elevated" padding="lg" className="analytics-panel" aria-label={title}>
      <header className="analytics-panel__header">
        <div>
          <h2 className="section-title">{title}</h2>
          <p className="section-meta">{subtitle}</p>
        </div>
      </header>

      <ul className="outcomes-list">
        {outcomes.map((item) => (
          <li key={item.id} className="outcome-row">
            <div className="outcome-row__left">
              <div className="outcome-row__title-line">
                <span className="outcome-row__title">{item.title}</span>
                <Badge tone="orange" size="sm">
                  {item.platform}
                </Badge>
              </div>
              <p className="outcome-row__meta tabular-nums">
                #{item.reference} · {item.groupSize} spots · {item.timestamp}
              </p>
            </div>
            <div className="outcome-row__right">
              <span className="outcome-row__amount tabular-nums">{item.amountLabel}</span>
              <Badge tone={item.statusTone} size="sm">
                {item.statusLabel}
              </Badge>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
