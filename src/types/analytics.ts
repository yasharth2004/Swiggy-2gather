import type { BadgeTone } from '@/components';

export type AnalyticsDateRange = '7d' | '30d' | '90d';

export interface AnalyticsRangeOption {
  value: AnalyticsDateRange;
  label: string;
}

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  footnote: string;
  footnoteTone?: 'default' | 'positive';
  badge?: {
    label: string;
    tone: BadgeTone;
  };
}

export interface FunnelStage {
  id: string;
  label: string;
  count: number;
  percentOfTop: number;
  note: string;
  highlight?: boolean;
}

export interface PlatformSegment {
  id: string;
  label: string;
  description: string;
  count: number;
  percent: number;
  color: string;
}

export interface RevenueImpact {
  headlineValue: string;
  headlineLabel: string;
  detailNote: string;
  dualBookingPercent: number;
  dualBookingCount: number;
  singleCategoryCount: number;
}

export interface InterventionRecord {
  id: string;
  planName: string;
  groupSize: number;
  detectedSignal: string;
  recommendedAction: string;
  outcomeLabel: string;
  outcomeTone: BadgeTone;
}

export interface BookingOutcomeRecord {
  id: string;
  reference: string;
  title: string;
  platform: 'Dineout' | 'Scenes' | 'Dineout + Scenes';
  groupSize: number;
  amountLabel: string;
  timestamp: string;
  statusLabel: string;
  statusTone: BadgeTone;
}

export interface AdminAnalyticsSnapshot {
  range: AnalyticsDateRange;
  rangeLabel: string;
  kpis: KpiMetric[];
  funnelLiftLabel: string;
  funnel: FunnelStage[];
  revenueImpact: RevenueImpact;
  platformBreakdown: PlatformSegment[];
  interventions: InterventionRecord[];
  recentOutcomes: BookingOutcomeRecord[];
}
