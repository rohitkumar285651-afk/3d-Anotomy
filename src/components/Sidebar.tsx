import { X } from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';
import type { MaleIndex } from '../utils/anatomyMapping';
import { SearchBar } from './SearchBar';
import { SystemSelector } from './SystemSelector';

interface SidebarProps {
  maleIndex: MaleIndex | null;
}

export function Sidebar({ maleIndex }: SidebarProps) {
  const isMobileSidebarOpen = useAnatomyStore((s) => s.isMobileSidebarOpen);
  const setMobileSidebarOpen = useAnatomyStore((s) => s.setMobileSidebarOpen);
  const sex = useAnatomyStore((s) => s.sex);

  const content = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3.5 py-2.5 md:hidden">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Systems & Search
        </span>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close anatomy sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-slate-800/70 p-3">
        <SearchBar maleIndex={maleIndex} />
      </div>

      <div className="anatomy-scroll flex-1 overflow-y-auto p-3">
        <SystemSelector />
      </div>

      <div className="border-t border-slate-800/80 bg-slate-950/60 px-3.5 py-2.5 text-[11px] text-slate-400">
        Active Atlas:{' '}
        <span className="font-medium text-slate-200">
          {sex === 'male' ? 'Adult Male (3,898 meshes)' : 'Adult Female (29 ref organs)'}
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden h-full w-72 shrink-0 flex-col border-r border-slate-800/80 bg-slate-950/80 backdrop-blur-xl md:flex lg:w-80">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-50 flex h-full w-80 max-w-[85vw] flex-col border-r border-slate-800 bg-slate-950 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
