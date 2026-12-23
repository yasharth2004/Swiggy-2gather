import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import type { FunnelStage } from '@/types/analytics';

export interface ConversionFunnelChartProps {
  title: string;
  subtitle: string;
  liftLabel: string;
  stages: FunnelStage[];
}

export function ConversionFunnelChart({
  title,
  subtitle,
  liftLabel,
  stages,
}: ConversionFunnelChartProps) {
  return (
    <Card as="article" variant="elevated" padding="lg" className="analytics-panel">
      <header className="analytics-panel__header">
        <div>
          <h2 className="section-title">{title}</h2>
          <p className="section-meta">{subtitle}</p>
        </div>
        <Badge tone="mint" size="sm">
          {liftLabel}
        </Badge>
      </header>

      <div className="funnel-list">
        {stages.map((stage) => (
          <div key={stage.id} className="funnel-stage">
            <div className="funnel-stage__row">
              <span className="funnel-stage__label">{stage.label}</span>
              <span
                className={
                  stage.highlight
                    ? 'funnel-stage__stat funnel-stage__stat--highlight tabular-nums'
                    : 'funnel-stage__stat tabular-nums'
                }
              >
                {stage.count.toLocaleString('en-IN')}{' '}
                <span className="funnel-stage__note">({stage.note})</span>
              </span>
            </div>
            <div
              className="funnel-track"
              role="progressbar"
              aria-valuenow={stage.percentOfTop}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${stage.label}: ${stage.count} (${stage.note})`}
            >
              <div
                className="funnel-fill"
                style={{ width: `${Math.max(0, Math.min(100, stage.percentOfTop))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
