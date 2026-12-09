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
  government_url: z.string().nullable().optional(),
  head_of_state_office_url: z.string().nullable().optional(),
  head_of_government_office_url: z.string().nullable().optional(),
  central_bank_url: z.string().nullable().optional(),
  provenance: ProvenanceSchema,
});

export type CountryGovernanceResponse = z.infer<typeof CountryGovernanceResponseSchema>;

export const OfficialLinkSchema = z.object({
  label: z.string(),
  url: z.string(),
  kind: z.enum([
    'central_bank',
    'government',
    'head_of_state',
    'head_of_gov',
    'statistics',
    'data_portal',
    'treaty',
  ]),
});

export type OfficialLinkItem = z.infer<typeof OfficialLinkSchema>;

export const HqCoordsSchema = z.object({
  city: z.string(),
  label: z.string(),
  lat: z.number(),
  lng: z.number(),
});

export type HqCoords = z.infer<typeof HqCoordsSchema>;

export const PowerSummarySchema = z.object({
  iso3: Iso3Schema,
  name: z.string(),
  official_name: z.string(),
  capital: z.string(),
  flag_svg: z.string(),
  role_summary: z.string(),
  currency_code: z.string().nullable(),
  rate_per_usd: z.string().nullable(),
  central_bank: z.string(),
  head_of_state: z.string(),
  head_of_government: z.string(),
  indicators: z.object({
    gdp_usd: MacroIndicatorSchema,
    gdp_per_capita_usd: MacroIndicatorSchema,
    inflation_pct: MacroIndicatorSchema,
    population: MacroIndicatorSchema,
  }),
  official_links: z.array(OfficialLinkSchema),
  macro_source: z.string(),
});

export type PowerSummary = z.infer<typeof PowerSummarySchema>;

export const BlocSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  short_name: z.string(),
  headquarters: z.string(),
  founded_year: z.number().int().optional(),
  mandate_focus: z.string().optional(),
  hq_coords: HqCoordsSchema.nullable().optional(),
  summary: z.string(),
  primary_currency: z.string().nullable(),
  primary_rate_per_usd: z.string().nullable(),
  member_iso3s: z.array(z.string()),
  member_currencies: z.array(
    z.object({
      code: z.string(),
      rate_per_usd: z.string().nullable(),
    })
  ),
  macro_aggregate: z
    .object({
      gdp_usd: MacroIndicatorSchema,
      gdp_per_capita_usd: MacroIndicatorSchema,
      inflation_pct: MacroIndicatorSchema,
      population: MacroIndicatorSchema,
    })
    .nullable(),
  official_links: z.array(OfficialLinkSchema),
});

export type BlocSummary = z.infer<typeof BlocSummarySchema>;

export const CurrencyZoneSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  short_name: z.string(),
  headquarters: z.string(),
  founded_year: z.number().int(),
  mandate_focus: z.string(),
  hq_coords: HqCoordsSchema.nullable(),
  currency_label: z.string(),
  description: z.string(),
  swatch_class: z.string(),
  member_iso3s: z.array(z.string()),
  member_currencies: z.array(
    z.object({
      code: z.string(),
      rate_per_usd: z.string().nullable(),
    })
  ),
  official_links: z.array(OfficialLinkSchema),
});

export type CurrencyZoneSummary = z.infer<typeof CurrencyZoneSummarySchema>;

export const GlobalInstitutionSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  short_name: z.string(),
  headquarters: z.string(),
  mandate: z.string(),
  borderless_integration: z.string(),
  official_links: z.array(OfficialLinkSchema),
});

export type GlobalInstitutionSummary = z.infer<typeof GlobalInstitutionSummarySchema>;

export const InstitutionsDashboardResponseSchema = z.object({
  powers: z.array(PowerSummarySchema),
  blocs: z.array(BlocSummarySchema),
  currency_zones: z.array(CurrencyZoneSummarySchema).optional(),
  global_institutions: z.array(GlobalInstitutionSummarySchema),
  fx_source: z.string(),
  provenance: ProvenanceSchema,
});

export type InstitutionsDashboardResponse = z.infer<
  typeof InstitutionsDashboardResponseSchema
>;

export const ApiErrorSchema = z.object({
  error: z.string(),
  details: z.string().optional(),
});
