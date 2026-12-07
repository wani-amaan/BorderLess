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
  supported: z.boolean(),
  unavailable_reason: z.string().nullable(),
  pairs: z.array(CorrelationPairSchema),
  matrix: z.array(CorrelationMatrixCellSchema),
  note: z.string(),
  provenance: ProvenanceSchema,
});

export type CorrelationsResponse = z.infer<typeof CorrelationsResponseSchema>;

export const WorldBankPointSchema = z.object({
  year: z.number().int(),
  value: z.number().nullable(),
});

export type WorldBankPoint = z.infer<typeof WorldBankPointSchema>;

export const MacroIndicatorSchema = z.object({
  value: z.number().nullable(),
  year: z.number().int().nullable(),
  source: z.string(),
});

export type MacroIndicator = z.infer<typeof MacroIndicatorSchema>;

export const CountryProfileResponseSchema = z.object({
  iso3: Iso3Schema,
  cca2: z.string().nullable(),
  name: z.string(),
  official_name: z.string(),
  capital: z.string(),
  flag_svg: z.string(),
  region: z.string(),
  subregion: z.string(),
  currency_code: z.string().nullable(),
  currency_name: z.string().nullable(),
  latlng: z.tuple([z.number(), z.number()]),
  indicators: z.object({
    gdp_usd: MacroIndicatorSchema,
    gdp_per_capita_usd: MacroIndicatorSchema,
    inflation_pct: MacroIndicatorSchema,
    population: MacroIndicatorSchema,
  }),
  series_10y: z.object({
    gdp_usd: z.array(WorldBankPointSchema),
    gdp_per_capita_usd: z.array(WorldBankPointSchema),
    inflation_pct: z.array(WorldBankPointSchema),
    population: z.array(WorldBankPointSchema),
  }),
  provenance: ProvenanceSchema,
});

export type CountryProfileResponse = z.infer<typeof CountryProfileResponseSchema>;

export const CountryGovernanceResponseSchema = z.object({
  iso3: Iso3Schema,
  head_of_state: z.string(),
  head_of_government: z.string(),
  central_bank: z.string(),
  provenance: ProvenanceSchema,
});

export type CountryGovernanceResponse = z.infer<typeof CountryGovernanceResponseSchema>;

export const ApiErrorSchema = z.object({
  error: z.string(),
  details: z.string().optional(),
});
export const AiProviderSchema = z.enum(['gemini', 'groq', 'openrouter']);

export type AiProvider = z.infer<typeof AiProviderSchema>;

export const AiActiveContextSchema = z
  .object({
    tab: z.enum(['converter', 'leaders', 'compare', 'correlations']).optional(),
    from_currency: CurrencyCodeSchema.optional(),
    to_currency: CurrencyCodeSchema.optional(),
    amount: z.string().max(32).optional(),
    converted_amount: z.string().max(32).optional(),
    rate: z.string().max(32).optional(),
    selected_country: z.string().max(80).optional(),
    selected_iso3: Iso3Schema.optional(),
    compare_countries: z.array(z.string().max(80)).max(3).optional(),
  })
  .optional();

export type AiActiveContext = z.infer<typeof AiActiveContextSchema>;

export const AiRequestSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, 'Please enter a question.')
    .max(400, 'Question must be 400 characters or fewer.'),
  active_context: AiActiveContextSchema,
});

export const AiResponseSchema = z.object({
  answer: z.string(),
  provider_used: AiProviderSchema,
  remaining_requests: z.number().int().nonnegative(),
  provenance_note: z.string(),
});

export type AiResponse = z.infer<typeof AiResponseSchema>;
