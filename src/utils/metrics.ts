// Metrics calculation utilities

export interface MetricsData {
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  revenue: number;
  engagements?: number;
}

export interface CalculatedMetrics extends MetricsData {
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
  engagementRate?: number;
}

export const calculateMetrics = (data: MetricsData): CalculatedMetrics => {
  const { impressions, clicks, conversions, spend, revenue, engagements = 0 } = data;

  // CTR = (Clicks / Impressions) × 100
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;

  // CPC = Spend / Clicks
  const cpc = clicks > 0 ? spend / clicks : 0;

  // CPA = Spend / Conversions
  const cpa = conversions > 0 ? spend / conversions : 0;

  // ROAS = Revenue / Spend
  const roas = spend > 0 ? revenue / spend : 0;

  // Engagement Rate = (Engagements / Impressions) × 100
  const engagementRate = impressions > 0 ? (engagements / impressions) * 100 : 0;

  return {
    impressions,
    clicks,
    conversions,
    spend,
    revenue,
    ctr: parseFloat(ctr.toFixed(2)),
    cpc: parseFloat(cpc.toFixed(2)),
    cpa: parseFloat(cpa.toFixed(2)),
    roas: parseFloat(roas.toFixed(2)),
    engagementRate: parseFloat(engagementRate.toFixed(2)),
  };
};

export const aggregateMetrics = (metrics: MetricsData[]): CalculatedMetrics => {
  const totals = metrics.reduce(
    (acc, curr) => ({
      impressions: acc.impressions + curr.impressions,
      clicks: acc.clicks + curr.clicks,
      conversions: acc.conversions + curr.conversions,
      spend: acc.spend + curr.spend,
      revenue: acc.revenue + curr.revenue,
      engagements: (acc.engagements || 0) + (curr.engagements || 0),
    }),
    { impressions: 0, clicks: 0, conversions: 0, spend: 0, revenue: 0, engagements: 0 }
  );

  return calculateMetrics(totals);
};

export const calculateGrowthRate = (current: number, previous: number): number => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
};

export const calculateMovingAverage = (values: number[], window: number): number[] => {
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - window + 1);
    const subset = values.slice(start, i + 1);
    const avg = subset.reduce((sum, val) => sum + val, 0) / subset.length;
    result.push(avg);
  }
  return result;
};

