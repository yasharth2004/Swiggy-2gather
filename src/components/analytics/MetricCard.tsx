import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import type { KpiMetric } from '@/types/analytics';

export interface MetricCardProps {
  metric: KpiMetric;
}

export function MetricCard({ metric }: MetricCardProps) {
  return (
    <Card as="article" variant="elevated" padding="md" className="kpi-card">
      <div className="kpi-card__top">
        <span className="kpi-card__label">{metric.label}</span>
        {metric.badge && (
          <Badge tone={metric.badge.tone} size="sm">
            {metric.badge.label}
          </Badge>
        )}
      </div>
      <p className="kpi-card__value tabular-nums">{metric.value}</p>
      <p
        className={
          metric.footnoteTone === 'positive'
            ? 'kpi-card__footnote kpi-card__footnote--positive'
            : 'kpi-card__footnote'
        }
      >
        {metric.footnote}
      </p>
    </Card>
  );
}
