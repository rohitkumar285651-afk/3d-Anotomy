import { Focus, GitCompare, X } from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';
import {
  CURATED_BY_ID,
  CURATED_STRUCTURES,
  SYSTEM_BY_ID,
} from '../utils/anatomyMapping';

export function CompareModal() {
  const isCompareOpen = useAnatomyStore((s) => s.isCompareOpen);
  const compareIds = useAnatomyStore((s) => s.compareIds);
  const setCompareOpen = useAnatomyStore((s) => s.setCompareOpen);
  const setCompareSlot = useAnatomyStore((s) => s.setCompareSlot);
  const navigateStructure = useAnatomyStore((s) => s.navigateStructure);
  const setActiveMode = useAnatomyStore((s) => s.setActiveMode);

  if (!isCompareOpen) return null;

  const left = compareIds[0] ? CURATED_BY_ID.get(compareIds[0]) : CURATED_STRUCTURES[0];
  const right = compareIds[1] ? CURATED_BY_ID.get(compareIds[1]) : CURATED_STRUCTURES[1];

  const handleInspect = (id: string) => {
    const item = CURATED_BY_ID.get(id);
    if (!item) return;
    setCompareOpen(false);
    setActiveMode('explorer');
    navigateStructure(item.id, item.system, item.availability);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Compare Anatomical Structures"
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30">
              <GitCompare className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Side-by-Side Structure Comparison
              </h2>
              <p className="text-[11px] text-slate-400">
                Contrast morphology, anatomical relationships, and clinical relevance
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCompareOpen(false)}
            aria-label="Close comparison dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="anatomy-scroll flex-1 overflow-y-auto p-5">
          {/* Structure Pickers */}
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { slot: 0 as const, item: left, label: 'Structure A' },
              { slot: 1 as const, item: right, label: 'Structure B' },
            ].map(({ slot, item, label }) => {
              const sys = item ? SYSTEM_BY_ID.get(item.system) : undefined;
              return (
                <div
                  key={slot}
                  className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`compare-slot-${slot}`}
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-400"
                    >
                      {label}
                    </label>
                    {item && (
                      <button
                        type="button"
                        onClick={() => handleInspect(item.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-cyan-500/15 px-2 py-0.5 text-[11px] font-medium text-cyan-300 transition hover:bg-cyan-500/25"
                      >
                        <Focus className="h-3 w-3" />
                        Inspect in 3D
                      </button>
                    )}
                  </div>

                  <select
                    id={`compare-slot-${slot}`}
                    value={item?.id ?? ''}
                    onChange={(e) => setCompareSlot(slot, e.target.value)}
                    className="mb-4 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                  >
                    {CURATED_STRUCTURES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.commonName} — {st.anatomicalName}
                      </option>
                    ))}
                  </select>

                  {item && (
                    <div className="space-y-3 text-xs">
                      <div>
                        <span
                          className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-100"
                          style={{ backgroundColor: `${sys?.accentColor ?? '#38bdf8'}30` }}
                        >
                          {sys?.name}
                        </span>
                        <h3 className="mt-1.5 text-base font-bold text-slate-100">
                          {item.anatomicalName}
                        </h3>
                        {item.latinName && (
                          <p className="text-[11px] italic text-slate-400">{item.latinName}</p>
                        )}
                      </div>

                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Location
                        </div>
                        <p className="mt-0.5 leading-relaxed text-slate-300">{item.location}</p>
                      </div>

                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Primary Function
                        </div>
                        <p className="mt-0.5 leading-relaxed text-slate-300">
                          {item.primaryFunction}
                        </p>
                      </div>

                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Structure
                        </div>
                        <p className="mt-0.5 leading-relaxed text-slate-300">
                          {item.structureDescription}
                        </p>
                      </div>

                      <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                          Clinical Relevance
                        </div>
                        <p className="mt-0.5 leading-relaxed text-slate-300">
                          {item.medicalRelevance}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
