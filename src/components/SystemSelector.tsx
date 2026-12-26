import { ChevronDown, ChevronRight, Eye, EyeOff, Layers } from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';
import {
  ANATOMY_SYSTEMS,
  CURATED_BY_ID,
  isAvailableInSex,
} from '../utils/anatomyMapping';
import type { VisualLayerId } from '../types/anatomy';

const LAYER_PRESETS: Array<{ id: VisualLayerId; label: string; dot: string }> = [
  { id: 'skin', label: 'Skin', dot: '#e2b095' },
  { id: 'muscles', label: 'Muscles', dot: '#dc584c' },
  { id: 'skeleton', label: 'Skeleton', dot: '#e2d6b5' },
  { id: 'organs', label: 'Organs', dot: '#fb923c' },
  { id: 'vascular', label: 'Vessels', dot: '#ef4444' },
  { id: 'nervous', label: 'Nerves', dot: '#facc15' },
];

export function SystemSelector() {
  const sex = useAnatomyStore((s) => s.sex);
  const activeSystem = useAnatomyStore((s) => s.activeSystem);
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const systemVisibility = useAnatomyStore((s) => s.systemVisibility);
  const setActiveSystem = useAnatomyStore((s) => s.setActiveSystem);
  const toggleSystemVisibility = useAnatomyStore((s) => s.toggleSystemVisibility);
  const setAllSystemsVisible = useAnatomyStore((s) => s.setAllSystemsVisible);
  const applyLayerPreset = useAnatomyStore((s) => s.applyLayerPreset);
  const navigateStructure = useAnatomyStore((s) => s.navigateStructure);
  const setMobileSidebarOpen = useAnatomyStore((s) => s.setMobileSidebarOpen);

  const handleSelectKeyStructure = (id: string) => {
    setMobileSidebarOpen(false);
    const curated = CURATED_BY_ID.get(id);
    if (!curated) return;
    navigateStructure(id, curated.system, curated.availability);
  };

  return (
    <div className="space-y-4">
      {/* Layer Presets */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Layers className="h-3.5 w-3.5 text-cyan-400" />
            Layer Dissection
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {LAYER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyLayerPreset(preset.id)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800/90 bg-slate-900/75 px-2 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-cyan-500/40 hover:bg-slate-800 hover:text-white"
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: preset.dot }}
              />
              <span className="truncate">{preset.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Systems Visibility Header */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Body Systems
          </span>
          <div className="flex items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setAllSystemsVisible(true)}
              className="rounded px-1.5 py-0.5 text-cyan-400 transition hover:bg-cyan-500/10"
            >
              Show All
            </button>
            <span className="text-slate-700">|</span>
            <button
              type="button"
              onClick={() => setAllSystemsVisible(false)}
              className="rounded px-1.5 py-0.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
            >
              Hide All
            </button>
          </div>
        </div>

        <div className="space-y-1">
          {ANATOMY_SYSTEMS.map((sys) => {
            const systemKey = sys.id === 'overview' ? null : sys.id;
            const isOverview = systemKey === null;
            const isActive = activeSystem === sys.id;
            const isVisible = systemKey === null ? true : systemVisibility[systemKey];
            const sexNotes =
              sex === 'female' ? sys.unavailableInFemale : sys.unavailableInMale;

            return (
              <div
                key={sys.id}
                className={`rounded-xl border transition ${
                  isActive
                    ? 'border-cyan-500/40 bg-slate-900/95 shadow-sm'
                    : 'border-slate-800/70 bg-slate-900/45 hover:border-slate-700/80'
                }`}
              >
                <div className="flex items-center justify-between gap-1 px-2.5 py-2">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveSystem(isActive && !isOverview ? 'overview' : sys.id)
                    }
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-slate-950/60"
                      style={{ backgroundColor: sys.accentColor }}
                    />
                    <span
                      className={`truncate text-xs font-medium ${
                        isActive ? 'text-cyan-200' : isVisible ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      {sys.shortName}
                    </span>
                    {!isOverview &&
                      (isActive ? (
                        <ChevronDown className="ml-auto h-3.5 w-3.5 shrink-0 text-cyan-400" />
                      ) : (
                        <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-slate-600" />
                      ))}
                  </button>

                  {systemKey !== null && (
                    <button
                      type="button"
                      onClick={() => toggleSystemVisibility(systemKey)}
                      aria-label={`${isVisible ? 'Hide' : 'Show'} ${sys.shortName} layer`}
                      className={`rounded-md p-1 transition ${
                        isVisible
                          ? 'text-slate-300 hover:bg-slate-800 hover:text-cyan-300'
                          : 'text-slate-600 hover:bg-slate-800 hover:text-slate-300'
                      }`}
                    >
                      {isVisible ? (
                        <Eye className="h-3.5 w-3.5" />
                      ) : (
                        <EyeOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                </div>

                {/* Expanded system key structures list */}
                {isActive && (
                  <div className="border-t border-slate-800/80 px-2.5 pb-2.5 pt-2">
                    <p className="mb-2 text-[11px] leading-relaxed text-slate-400">
                      {sys.beginnerOverview}
                    </p>

                    {sexNotes && sexNotes.length > 0 && (
                      <div className="mb-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2 py-1.5 text-[10px] leading-snug text-amber-200/90">
                        {sexNotes[0]}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1">
                      {sys.keyStructures.map((stId) => {
                        const curated = CURATED_BY_ID.get(stId);
                        if (!curated) return null;
                        const avail = isAvailableInSex(stId, sex);
                        const isSel = selectedId === stId;
                        return (
                          <button
                            key={stId}
                            type="button"
                            onClick={() => handleSelectKeyStructure(stId)}
                            className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                              isSel
                                ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                                : avail
                                ? 'bg-slate-800/85 text-slate-300 hover:bg-slate-700 hover:text-white'
                                : 'border border-slate-800 bg-slate-950/60 text-slate-500 hover:border-amber-500/35 hover:text-amber-200'
                            }`}
                            title={
                              avail
                                ? `Focus ${curated.anatomicalName} in 3D`
                                : `${curated.anatomicalName} (${curated.availability === 'female-only' ? 'Female model' : 'Male model'} — click to switch)`
                            }
                          >
                            {curated.commonName}
                            {!avail && (
                              <span className="ml-1 text-[9px] text-amber-400">
                                {curated.availability === 'female-only' ? '(F)' : '(M)'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
