import { useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';
import {
  searchStructures,
  SYSTEM_BY_ID,
  type MaleIndex,
  type SearchResultItem,
} from '../utils/anatomyMapping';

interface SearchBarProps {
  maleIndex: MaleIndex | null;
}

export function SearchBar({ maleIndex }: SearchBarProps) {
  const sex = useAnatomyStore((s) => s.sex);
  const searchQuery = useAnatomyStore((s) => s.searchQuery);
  const setSearchQuery = useAnatomyStore((s) => s.setSearchQuery);
  const navigateStructure = useAnatomyStore((s) => s.navigateStructure);
  const setMobileSidebarOpen = useAnatomyStore((s) => s.setMobileSidebarOpen);

  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    if (!focused && searchQuery.trim() === '') return [];
    return searchStructures(searchQuery, sex, maleIndex, 18);
  }, [searchQuery, sex, maleIndex, focused]);

  const handlePick = (item: SearchResultItem) => {
    setFocused(false);
    setMobileSidebarOpen(false);
    navigateStructure(item.id, item.system, item.availability);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            // Delay briefly so clicks on dropdown results register before closing
            setTimeout(() => setFocused(false), 160);
          }}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setFocused(true);
          }}
          placeholder="Search heart, femur, uterus, TA2..."
          aria-label="Search anatomical structures"
          className="w-full rounded-lg border border-slate-700/80 bg-slate-900/90 py-2 pl-8 pr-8 text-xs text-slate-100 placeholder-slate-500 transition focus:border-cyan-500/70 focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search query"
            className="absolute right-2 rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {focused && results.length > 0 && (
        <div
          role="listbox"
          className="anatomy-scroll absolute left-0 right-0 top-full z-50 mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-slate-700/90 bg-slate-950/95 p-1.5 shadow-2xl backdrop-blur-xl"
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {searchQuery.trim() ? `Matches (${results.length})` : 'Quick Anatomy Jump'}
          </div>
          {results.map((item) => {
            const sys = SYSTEM_BY_ID.get(item.system);
            return (
              <button
                key={item.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handlePick(item);
                }}
                className="flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition hover:bg-slate-800/80"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: sys?.accentColor ?? '#38bdf8' }}
                    />
                    <span className="truncate text-xs font-medium text-slate-100">
                      {item.label}
                    </span>
                  </div>
                  {(item.commonName || item.latinName) && (
                    <div className="mt-0.5 truncate pl-3.5 text-[11px] text-slate-400">
                      {item.commonName && item.commonName !== item.label ? `${item.commonName} · ` : ''}
                      {item.latinName && <span className="italic">{item.latinName}</span>}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-0.5">
                  <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300">
                    {sys?.shortName ?? item.system}
                  </span>
                  {!item.availableInActiveSex && (
                    <span className="text-[9px] font-medium text-amber-400">
                      {item.availability === 'female-only' ? 'Switch → Female' : 'Switch → Male'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
