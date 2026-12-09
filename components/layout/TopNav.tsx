'use client';

import { Building2, Globe2, Landmark, Network, Scale } from 'lucide-react';

export type ActiveTab =
  | 'converter'
  | 'leaders'
  | 'compare'
  | 'correlations'
  | 'institutions';

interface TopNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

export function TopNav({ activeTab, onTabChange }: TopNavProps) {
  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof Globe2 }> = [
    { id: 'converter', label: 'Converter & Globe', icon: Globe2 },
    { id: 'leaders', label: 'Leaders & Banks', icon: Landmark },
    { id: 'compare', label: 'Compare Countries', icon: Scale },
    { id: 'correlations', label: 'Correlations', icon: Network },
    { id: 'institutions', label: 'Powers & Blocs', icon: Building2 },
  ];

  return (
    <header className="border-b border-border/90 bg-white/95 backdrop-blur-md md:sticky md:top-0 md:z-30">
      <div className="mx-auto flex max-w-[1380px] flex-col gap-2 px-3 py-2 sm:px-6 md:flex-row md:items-center md:justify-between md:gap-4 md:py-2.5">
        <div className="flex shrink-0 items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/20 bg-accent text-primary shadow-2xs sm:h-8 sm:w-8">
              <Globe2 className="h-4 w-4" />
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-lg font-medium tracking-tight text-foreground sm:text-xl">
                BorderLess
              </span>
              <span className="hidden border-l border-border pl-2.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase sm:inline">
                FX &amp; Macro Atlas
              </span>
            </div>
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="no-scrollbar flex w-full snap-x snap-mandatory items-center gap-1 overflow-x-auto rounded-lg border border-border/80 bg-[#f6f4ee] p-1 md:w-auto md:max-w-full"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[40px] shrink-0 snap-start items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-all duration-150 focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none sm:px-3 sm:text-[13px] md:min-h-0 ${
                  active
                    ? 'bg-white text-primary shadow-xs ring-1 ring-border/70'
                    : 'text-muted-foreground hover:bg-white/60 hover:text-foreground'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    active ? 'text-primary' : 'text-muted-foreground'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
