import { z } from 'zod';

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
