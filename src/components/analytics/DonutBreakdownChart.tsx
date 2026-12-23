import type { PlatformSegment } from '@/types/analytics';

export interface DonutBreakdownChartProps {
  centerValue: string;
  centerLabel: string;
  segments: PlatformSegment[];
  ariaLabel: string;
}

const RADIUS = 14;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function DonutBreakdownChart({
  centerValue,
  centerLabel,
  segments,
  ariaLabel,
}: DonutBreakdownChartProps) {
  const total = Math.max(
    1,
    segments.reduce((sum, segment) => sum + segment.count, 0)
  );

  let offset = 0;
  const arcs = segments.map((segment) => {
    const length = (segment.count / total) * CIRCUMFERENCE;
    const arc = {
      ...segment,
      dasharray: `${length} ${CIRCUMFERENCE}`,
      dashoffset: -offset,
    };
    offset += length;
    return arc;
  });

  return (
    <div className="donut-layout">
      <div className="donut-chart">
        <svg viewBox="0 0 36 36" className="donut-svg" role="img" aria-label={ariaLabel}>
          <circle
            cx="18"
            cy="18"
            r={RADIUS}
            fill="none"
            stroke="var(--color-peach-tint)"
            strokeWidth="4.5"
          />
          {arcs.map((arc) => (
            <circle
              key={arc.id}
              cx="18"
              cy="18"
              r={RADIUS}
              fill="none"
              stroke={arc.color}
              strokeWidth="4.5"
              strokeDasharray={arc.dasharray}
              strokeDashoffset={arc.dashoffset}
            />
          ))}
        </svg>
        <div className="donut-center">
          <span className="donut-center__value tabular-nums">{centerValue}</span>
          <span className="donut-center__label">{centerLabel}</span>
        </div>
      </div>

      <ul className="donut-legend">
        {segments.map((segment) => (
          <li key={segment.id} className="donut-legend__item">
            <div className="donut-legend__left">
              <span
                className="donut-legend__dot"
                style={{ backgroundColor: segment.color }}
                aria-hidden="true"
              />
              <div>
                <p className="donut-legend__title">{segment.label}</p>
                <p className="donut-legend__desc">{segment.description}</p>
              </div>
            </div>
            <span className="donut-legend__count tabular-nums">
              {segment.count.toLocaleString('en-IN')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
