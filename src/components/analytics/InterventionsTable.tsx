import { Badge } from '@/components/Badge';
import { Card } from '@/components/Card';
import type { InterventionRecord } from '@/types/analytics';

export interface InterventionsTableProps {
  title: string;
  statusLabel: string;
  rows: InterventionRecord[];
}

export function InterventionsTable({
  title,
  statusLabel,
  rows,
}: InterventionsTableProps) {
  return (
    <Card as="section" variant="elevated" padding="none" className="analytics-table-card" aria-label={title}>
      <header className="analytics-table-card__header">
        <h2 className="section-title">{title}</h2>
        <Badge tone="mint" size="sm">
          <span className="status-dot status-dot--online" aria-hidden="true" />
          <span>{statusLabel}</span>
        </Badge>
      </header>

      <div className="table-scroll">
        <table className="bi-table">
          <thead>
            <tr>
              <th scope="col">Plan name</th>
              <th scope="col">Detected signal</th>
              <th scope="col">Recommended action</th>
              <th scope="col">Outcome</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="bi-table__strong tabular-nums">
                  {row.planName} ({row.groupSize})
                </td>
                <td className="bi-table__muted tabular-nums">{row.detectedSignal}</td>
                <td>{row.recommendedAction}</td>
                <td>
                  <Badge tone={row.outcomeTone} size="sm">
                    {row.outcomeLabel}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
