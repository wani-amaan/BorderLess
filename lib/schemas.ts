import { z } from 'zod';

export const CurrencyCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Currency code must be a 3-letter ISO 4217 code');

export const Iso3Schema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Country code must be a 3-letter ISO3 code');

export const HistoryDaysSchema = z.union([
  z.literal(30),
  z.literal(90),
  z.literal(180),
  z.literal(365),
]);

export const CorrelationDaysSchema = z.union([
  z.literal(30),
  z.literal(90),
  z.literal(365),
]);

export const FreshnessStatusSchema = z.enum([
  'LIVE',
  'CACHED',
  'HISTORICAL',
  'UNAVAILABLE',
]);

export type FreshnessStatus = z.infer<typeof FreshnessStatusSchema>;

export const ProvenanceSchema = z.object({
  source: z.string(),
  observation_date: z.string().nullable(),
  freshness_status: FreshnessStatusSchema,
});

export type Provenance = z.infer<typeof ProvenanceSchema>;

export const HealthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('borderless'),
  version: z.string(),
  timestamp: z.string(),
  dependencies: z.object({
    supabase_configured: z.boolean(),
    ai_providers_configured: z.array(z.string()),
  }),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const FxRatesResponseSchema = z.object({
  base: CurrencyCodeSchema,
  rates: z.record(z.string(), z.string()),
  currencies: z.record(z.string(), z.string()),
  provenance: ProvenanceSchema,
});

export type FxRatesResponse = z.infer<typeof FxRatesResponseSchema>;

export const FxSeriesPointSchema = z.object({
  date: z.string(),
  rate: z.string(),
});

export type FxSeriesPoint = z.infer<typeof FxSeriesPointSchema>;

export const FxHistoryStatsSchema = z.object({
  change_pct: z.string(),
  high: z.string(),
  low: z.string(),
  volatility_pct: z.string(),
});

export type FxHistoryStats = z.infer<typeof FxHistoryStatsSchema>;

export const FxHistoryResponseSchema = z.object({
  from: CurrencyCodeSchema,
  to: CurrencyCodeSchema,
  days: HistoryDaysSchema,
  supported: z.boolean(),
  unavailable_reason: z.string().nullable(),
  series: z.array(FxSeriesPointSchema),
  stats: FxHistoryStatsSchema.nullable(),
  provenance: ProvenanceSchema,
});

export type FxHistoryResponse = z.infer<typeof FxHistoryResponseSchema>;

export const CorrelationStrengthSchema = z.enum([
  'STRONG_POS',
  'MODERATE_POS',
  'WEAK',
  'MODERATE_NEG',
  'STRONG_NEG',
  'INSUFFICIENT',
]);

export type CorrelationStrength = z.infer<typeof CorrelationStrengthSchema>;

export const CorrelationPairSchema = z.object({
  currency: CurrencyCodeSchema,
  pearson_r: z.number().min(-1).max(1).nullable(),
  overlap_days: z.number().int().nonnegative(),
  strength: CorrelationStrengthSchema,
});

export type CorrelationPair = z.infer<typeof CorrelationPairSchema>;

export const CorrelationMatrixCellSchema = z.object({
  a: CurrencyCodeSchema,
  b: CurrencyCodeSchema,
  pearson_r: z.number().min(-1).max(1).nullable(),
  overlap_days: z.number().int().nonnegative(),
});

export type CorrelationMatrixCell = z.infer<typeof CorrelationMatrixCellSchema>;

export const CorrelationsResponseSchema = z.object({
  base: CurrencyCodeSchema,
  days: CorrelationDaysSchema,
  min_overlap_days: z.number().int().positive(),
  pairs: z.array(CorrelationPairSchema),
  matrix: z.array(CorrelationMatrixCellSchema),
  note: z.string(),
  provenance: ProvenanceSchema,
});

export type CorrelationsResponse = z.infer<typeof CorrelationsResponseSchema>;
