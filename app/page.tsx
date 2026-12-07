'use client';

import { X } from 'lucide-react';
import { useState } from 'react';
import { AskAiDrawer } from '@/components/ai/AskAiDrawer';
import { CountryCompareView } from '@/components/compare/CountryCompareView';
import { ConverterCard } from '@/components/converter/ConverterCard';
import { CountryDrawer } from '@/components/converter/CountryDrawer';
import { CorrelationsView } from '@/components/correlations/CorrelationsView';
import { GlobeWorkspace } from '@/components/globe/GlobeWorkspace';
import { type ActiveTab, TopNav } from '@/components/layout/TopNav';
import { useIntroDismissed } from '@/lib/hooks/useLocalPrefs';
import type { AiActiveContext } from '@/lib/schemas';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('converter');
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('INR');
  const [drawerIso3, setDrawerIso3] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const { dismissed, dismiss } = useIntroDismissed();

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

  const showGlobeWorkspace = activeTab === 'converter' || activeTab === 'leaders';

  const activeContext: AiActiveContext = {
    tab: activeTab,
    from_currency: fromCurrency,
    to_currency: toCurrency,
    ...(drawerIso3 ? { selected_iso3: drawerIso3 } : {}),
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenAi={() => setAiOpen(true)}
      />

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {showGlobeWorkspace ? (
          <div className="space-y-4">
            {activeTab === 'converter' && !dismissed && (
              <div
                data-testid="intro-banner"
                className="flex items-center justify-between gap-3 rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-100 sm:text-sm"
              >
                <p>
                  Type any currency pair on the right, or click countries
                  directly on the Earth to set currencies and inspect live
                  macro data.
                </p>
                <button
                  type="button"
                  data-testid="dismiss-intro-banner"
                  aria-label="Dismiss intro message"
                  onClick={dismiss}
                  className="shrink-0 rounded-md p-1 text-cyan-200 hover:bg-cyan-500/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
              <div className={activeTab === 'leaders' ? 'lg:col-span-12' : 'lg:col-span-7'}>
                <GlobeWorkspace
                  mode={activeTab === 'leaders' ? 'leaders' : 'converter'}
                  fromCurrency={fromCurrency}
                  toCurrency={toCurrency}
                  onSetFromCurrency={setFromCurrency}
                  onSetToCurrency={setToCurrency}
                  onOpenCountryInfo={setDrawerIso3}
                  onConvertFromAtlas={handleConvertFromAtlas}
                />
              </div>

              {activeTab === 'converter' && (
                <div className="lg:col-span-5">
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
          </div>
        ) : activeTab === 'compare' ? (
          <CountryCompareView />
        ) : (
          <CorrelationsView onOpenPairChart={handleOpenPairChart} />
        )}
      </main>

      <CountryDrawer iso3={drawerIso3} onClose={() => setDrawerIso3(null)} />
      <AskAiDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        activeContext={activeContext}
      />
    </div>
  );
}
