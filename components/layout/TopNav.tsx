'use client';

import { Globe2, Landmark, Network, Scale } from 'lucide-react';

export type ActiveTab = 'converter' | 'leaders' | 'compare' | 'correlations';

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
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
            <Globe2 className="h-4 w-4" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-foreground">
            BorderLess
          </span>
        </div>

        <nav
          aria-label="Primary navigation"
          className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-card/80 p-1"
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
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30'
                    : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden text-xs text-muted-foreground xl:block">
          160+ Spot FX • Live Atlas
        </div>
      </div>
    </header>
  );
}
