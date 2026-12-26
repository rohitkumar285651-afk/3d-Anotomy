import { Expand, Eye, Focus, RotateCcw, Sparkles } from 'lucide-react';
import { useAnatomyStore, type SkinDisplayMode } from '../store/anatomyStore';
import type { CameraPreset } from '../types/anatomy';

export function ViewControls() {
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const isolatedId = useAnatomyStore((s) => s.isolatedId);
  const skinMode = useAnatomyStore((s) => s.skinMode);
  const skinOpacity = useAnatomyStore((s) => s.skinOpacity);
  const explodedAmount = useAnatomyStore((s) => s.explodedAmount);
  const cameraPreset = useAnatomyStore((s) => s.cameraPreset);
  const triggerCameraPreset = useAnatomyStore((s) => s.triggerCameraPreset);
  const resetAll = useAnatomyStore((s) => s.resetAll);
  const setSkinMode = useAnatomyStore((s) => s.setSkinMode);
  const setSkinOpacity = useAnatomyStore((s) => s.setSkinOpacity);
  const setExplodedAmount = useAnatomyStore((s) => s.setExplodedAmount);
  const toggleIsolate = useAnatomyStore((s) => s.toggleIsolate);

  const presets: Array<{ id: CameraPreset; label: string }> = [
    { id: 'front', label: 'Front' },
    { id: 'back', label: 'Back' },
    { id: 'left', label: 'Left' },
    { id: 'right', label: 'Right' },
  ];

  const skinModes: Array<{ id: SkinDisplayMode; label: string }> = [
    { id: 'translucent', label: 'Ghost Skin' },
    { id: 'solid', label: 'Solid Skin' },
    { id: 'hidden', label: 'No Skin' },
  ];

  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-col items-center gap-2">
      <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-800/90 bg-slate-950/85 px-3 py-2 shadow-2xl backdrop-blur-xl">
        {/* Camera view angles */}
        <div className="flex items-center gap-1 rounded-xl border border-slate-800/80 bg-slate-900/80 p-1">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => triggerCameraPreset(p.id)}
              className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                cameraPreset === p.id
                  ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={resetAll}
            title="Reset camera, layers, isolation, and exploded view"
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-cyan-300"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>
        </div>

        {/* Skin display controls */}
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800/80 bg-slate-900/80 p-1">
          <Eye className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
          {skinModes.map((sm) => (
            <button
              key={sm.id}
              type="button"
              onClick={() => setSkinMode(sm.id)}
              className={`rounded-lg px-2 py-1 text-[11px] font-medium transition ${
                skinMode === sm.id
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {sm.label}
            </button>
          ))}
          {skinMode === 'translucent' && (
            <div className="hidden items-center gap-1.5 px-1.5 sm:flex">
              <input
                type="range"
                min={0.05}
                max={0.65}
                step={0.01}
                value={skinOpacity}
                onChange={(e) => setSkinOpacity(parseFloat(e.target.value))}
                aria-label="Skin opacity slider"
                className="medical-slider w-16"
              />
            </div>
          )}
        </div>

        {/* Exploded View slider */}
        <div className="flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-900/80 px-2.5 py-1.5">
          <Expand className="h-3.5 w-3.5 text-cyan-400" />
          <span className="text-[11px] font-medium text-slate-300">Explode</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explodedAmount}
            onChange={(e) => setExplodedAmount(parseFloat(e.target.value))}
            aria-label="Exploded anatomy view slider"
            className="medical-slider w-20"
          />
          <span className="w-7 text-right font-mono text-[10px] text-cyan-300">
            {Math.round(explodedAmount * 100)}%
          </span>
        </div>

        {/* Isolate Selected Structure */}
        <button
          type="button"
          disabled={!selectedId}
          onClick={() => toggleIsolate()}
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition ${
            isolatedId
              ? 'border-cyan-400/60 bg-cyan-500/25 text-cyan-200 shadow-sm'
              : selectedId
              ? 'border-slate-700 bg-slate-900/90 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300'
              : 'cursor-not-allowed border-slate-800/70 bg-slate-900/40 text-slate-600'
          }`}
          title={
            selectedId
              ? isolatedId
                ? 'Show full anatomy again'
                : 'Isolate currently selected structure in 3D'
              : 'Select any structure to enable Isolate Mode'
          }
        >
          {isolatedId ? <Sparkles className="h-3.5 w-3.5" /> : <Focus className="h-3.5 w-3.5" />}
          <span>{isolatedId ? 'Isolated' : 'Isolate'}</span>
        </button>
      </div>
    </div>
  );
}
