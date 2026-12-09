'use client';

import { useQuery } from '@tanstack/react-query';
import type { CountryMetaItem, GeoCollection } from '@/lib/data/geoCurrency';
import {
  type CorrelationsResponse,
  CorrelationsResponseSchema,
  type CountryGovernanceResponse,
  CountryGovernanceResponseSchema,
  type CountryProfileResponse,
  CountryProfileResponseSchema,
  type FxHistoryResponse,
  FxHistoryResponseSchema,
  type FxRatesResponse,
  FxRatesResponseSchema,
  type InstitutionsDashboardResponse,
  InstitutionsDashboardResponseSchema,
} from '@/lib/schemas';

export function useCountriesGeo() {
  return useQuery<GeoCollection>({
    queryKey: ['static', 'countries-geojson'],
    queryFn: async () => {
      const res = await fetch('/data/countries.geojson');
      if (!res.ok) throw new Error('Failed to load countries.geojson');
      return (await res.json()) as GeoCollection;
    },
    staleTime: Infinity,
  });
}

export function useCountryMetaList() {
  return useQuery<CountryMetaItem[]>({
    queryKey: ['static', 'country-meta'],
    queryFn: async () => {
      const res = await fetch('/data/country-meta.json');
      if (!res.ok) throw new Error('Failed to load country-meta.json');
      return (await res.json()) as CountryMetaItem[];
    },
    staleTime: Infinity,
  });
}

export function useFxRates(base: string) {
  return useQuery<FxRatesResponse>({
    queryKey: ['fx', 'rates', base.toUpperCase()],
    queryFn: async () => {
      const res = await fetch(`/api/fx/rates?base=${encodeURIComponent(base)}`);
      if (!res.ok) throw new Error(`Rates error (${res.status})`);
      return FxRatesResponseSchema.parse(await res.json());
    },
  });
}

export function useFxHistory(
  from: string,
  to: string,
  days: 30 | 90 | 180 | 365
) {
  return useQuery<FxHistoryResponse>({
    queryKey: ['fx', 'history', from.toUpperCase(), to.toUpperCase(), days],
    enabled: Boolean(from && to && from.toUpperCase() !== to.toUpperCase()),
    queryFn: async () => {
      const res = await fetch(
        `/api/fx/history?from=${encodeURIComponent(from)}&to=${encodeURIComponent(
          to
        )}&days=${days}`
      );
      if (!res.ok) throw new Error(`History error (${res.status})`);
      return FxHistoryResponseSchema.parse(await res.json());
    },
  });
}

export function useFxCorrelations(base: string, days: 30 | 90 | 365) {
  return useQuery<CorrelationsResponse>({
    queryKey: ['fx', 'correlations', base.toUpperCase(), days],
    queryFn: async () => {
      const res = await fetch(
        `/api/fx/correlations?base=${encodeURIComponent(base)}&days=${days}`
      );
      if (!res.ok) throw new Error(`Correlations error (${res.status})`);
      return CorrelationsResponseSchema.parse(await res.json());
    },
  });
}

export function useCountryProfile(iso3: string | null) {
  return useQuery<CountryProfileResponse>({
    queryKey: ['country', 'profile', iso3?.toUpperCase()],
    enabled: Boolean(iso3 && /^[A-Z]{3}$/i.test(iso3)),
    queryFn: async () => {
      const res = await fetch(`/api/country/${encodeURIComponent(iso3!)}`);
      if (!res.ok) throw new Error(`Country profile error (${res.status})`);
      return CountryProfileResponseSchema.parse(await res.json());
    },
  });
}

export function useCountryGovernance(iso3: string | null) {
  return useQuery<CountryGovernanceResponse>({
    queryKey: ['country', 'governance', iso3?.toUpperCase()],
    enabled: Boolean(iso3 && /^[A-Z]{3}$/i.test(iso3)),
    queryFn: async () => {
      const res = await fetch(
        `/api/country/${encodeURIComponent(iso3!)}/governance`
      );
      if (!res.ok) throw new Error(`Governance error (${res.status})`);
      return CountryGovernanceResponseSchema.parse(await res.json());
    },
  });
}

export function useInstitutionsDashboard() {
  return useQuery<InstitutionsDashboardResponse>({
    queryKey: ['institutions', 'dashboard'],
    queryFn: async () => {
      const res = await fetch('/api/institutions');
      if (!res.ok) throw new Error(`Institutions error (${res.status})`);
      return InstitutionsDashboardResponseSchema.parse(await res.json());
    },
    staleTime: 5 * 60 * 1000,
  });
}
