'use client';

import { useState } from 'react';
import { CountryCompareView } from '@/components/compare/CountryCompareView';
import { ConverterCard } from '@/components/converter/ConverterCard';
import { CountryDrawer } from '@/components/converter/CountryDrawer';
import { CorrelationsView } from '@/components/correlations/CorrelationsView';
import { GlobeWorkspace } from '@/components/globe/GlobeWorkspace';
import { PowersBlocsView } from '@/components/institutions/PowersBlocsView';
import { type ActiveTab, TopNav } from '@/components/layout/TopNav';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('converter');
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('INR');
  const [drawerIso3, setDrawerIso3] = useState<string | null>(null);
  const [highlightedZoneId, setHighlightedZoneId] = useState<string | null>(null);

  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const handleConvertFromAtlas = (currencyCode: string) => {
    if (currencyCode === toCurrency) {
      setFromCurrency(currencyCode);
      setToCurrency(fromCurrency === currencyCode ? 'USD' : fromCurrency);
    } else {
      setFromCurrency(currencyCode);
    }
    setActiveTab('converter');
  };

  const handleOpenPairChart = (from: string, to: string) => {
    setFromCurrency(from);
    setToCurrency(to);
    setActiveTab('converter');
  };

  const handleHighlightZoneOnMap = (zoneId: string) => {
    setHighlightedZoneId(zoneId);
    setActiveTab('leaders');
  };

  const showGlobeWorkspace = activeTab === 'converter' || activeTab === 'leaders';

  return (
    <div className="flex min-h-[100dvh] flex-col text-foreground">
      <TopNav activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-3 py-4 sm:px-6 sm:py-5 lg:py-6">
        {showGlobeWorkspace ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
            <div className={activeTab === 'leaders' ? 'min-w-0 lg:col-span-12' : 'min-w-0 lg:col-span-7'}>
              <GlobeWorkspace
                mode={activeTab === 'leaders' ? 'leaders' : 'converter'}
                fromCurrency={fromCurrency}
                toCurrency={toCurrency}
                highlightedZoneId={highlightedZoneId}
                onHighlightedZoneChange={setHighlightedZoneId}
                onSetFromCurrency={setFromCurrency}
                onSetToCurrency={setToCurrency}
                onOpenCountryInfo={setDrawerIso3}
                onConvertFromAtlas={handleConvertFromAtlas}
              />
            </div>

            {activeTab === 'converter' && (
              <div className="min-w-0 lg:col-span-5">
                <ConverterCard
                  from={fromCurrency}
                  to={toCurrency}
                  onChangeFrom={setFromCurrency}
                  onChangeTo={setToCurrency}
                  onSwap={handleSwap}
                  onOpenCountryInfo={setDrawerIso3}
                />
              </div>
            )}
          </div>
        ) : activeTab === 'compare' ? (
          <CountryCompareView />
        ) : activeTab === 'correlations' ? (
          <CorrelationsView onOpenPairChart={handleOpenPairChart} />
        ) : (
          <PowersBlocsView
            onOpenCountryInfo={setDrawerIso3}
            onConvertCurrency={handleConvertFromAtlas}
            onHighlightZoneOnMap={handleHighlightZoneOnMap}
          />
        )}
      </main>

      <footer className="border-t border-border/80 bg-white/60 py-3">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2 px-4 text-[11px] text-muted-foreground sm:px-6">
          <span>
            BorderLess Global FX &amp; Macro Atlas &mdash; Spot rates, ECB history, World Bank &amp; IMF indicators, Wikidata governance &amp; official portals.
          </span>
          <span>
            Map boundaries: Survey of India (IND) &amp; Natural Earth 50m.
          </span>
        </div>
      </footer>

      <CountryDrawer iso3={drawerIso3} onClose={() => setDrawerIso3(null)} />
    </div>
  );
}
