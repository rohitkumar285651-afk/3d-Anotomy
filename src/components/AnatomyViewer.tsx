import { Component, useRef, type ErrorInfo, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AlertTriangle, ArrowLeft, Crosshair, Eye, Layers, Sparkles, X } from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';
import { SYSTEM_BY_ID, type MaleIndex } from '../utils/anatomyMapping';
import type { FemaleManifest } from '../types/anatomy';
import { AnatomyControls } from '../anatomy/AnatomyControls';
import { AnatomyModel } from '../anatomy/AnatomyLayers';
import { CameraController } from '../anatomy/CameraController';
import { ViewControls } from './ViewControls';

interface ErrorBoundaryProps {
  children: ReactNode;
}
interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class WebGLErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'WebGL context failed to initialize.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D Viewport Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-slate-950 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-rose-500/30 bg-slate-900/90 p-6 shadow-2xl">
            <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-amber-400" />
            <h2 className="text-base font-semibold text-slate-100">
              3D Graphics Context Unavailable
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {this.state.message} Please ensure hardware WebGL rendering is enabled in your
              browser settings and reload AnatoSphere 3D.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              Reload 3D Viewport
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface AnatomyViewerProps {
  maleIndex: MaleIndex | null;
  femaleManifest: FemaleManifest | null;
  manifestError: string | null;
}

export function AnatomyViewer({
  maleIndex,
  femaleManifest,
  manifestError,
}: AnatomyViewerProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const sex = useAnatomyStore((s) => s.sex);
  const activeMode = useAnatomyStore((s) => s.activeMode);
  const hoveredId = useAnatomyStore((s) => s.hoveredId);
  const hoveredLabel = useAnatomyStore((s) => s.hoveredLabel);
  const hoveredSystem = useAnatomyStore((s) => s.hoveredSystem);
  const isolatedId = useAnatomyStore((s) => s.isolatedId);
  const loadedCount = useAnatomyStore((s) => s.loadedCount);
  const totalCount = useAnatomyStore((s) => s.totalCount);
  const isInitialReady = useAnatomyStore((s) => s.isInitialReady);
  const loadingMessage = useAnatomyStore((s) => s.loadingMessage);
  const toggleIsolate = useAnatomyStore((s) => s.toggleIsolate);
  const quizTargetStructureId = useAnatomyStore((s) => s.quizTargetStructureId);
  const setActiveMode = useAnatomyStore((s) => s.setActiveMode);
  const returnToQuizPrompt = useAnatomyStore((s) => s.quizSession.returnToQuizPrompt);
  const quizCurrentIdx = useAnatomyStore((s) => s.quizSession.currentIdx);
  const setReturnToQuizPrompt = useAnatomyStore((s) => s.setReturnToQuizPrompt);

  const progressPct = totalCount > 0 ? Math.min(100, Math.round((loadedCount / totalCount) * 100)) : 0;
  const hoveredSysInfo = hoveredSystem
    ? SYSTEM_BY_ID.get(hoveredSystem as import('../types/anatomy').AnatomySystemId)
    : undefined;

  return (
    <div className="relative flex-1 overflow-hidden bg-[radial-gradient(ellipse_at_center,_#111c33_0%,_#070b14_72%)]">
      {/* Subtle anatomical grid overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.22) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Top HUD Overlay Bar */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-start justify-between gap-2">
        {/* Left: Orientation + Live Hover Tooltip */}
        <div className="flex flex-col gap-1.5">
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-950/75 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span>
              {sex === 'male' ? 'Adult Male Atlas' : 'Adult Female Atlas'}
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">Drag rotate · Scroll zoom · Right-drag pan</span>
          </div>

          {hoveredId && hoveredLabel && (
            <div className="inline-flex items-center gap-2 self-start rounded-xl border border-cyan-500/40 bg-slate-950/90 px-3 py-1.5 shadow-xl backdrop-blur-md">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: hoveredSysInfo?.accentColor ?? '#38bdf8' }}
              />
              <span className="text-xs font-semibold text-cyan-100">{hoveredLabel}</span>
              {hoveredSysInfo && (
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                  {hoveredSysInfo.shortName}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right/Center Status Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {isolatedId && (
            <button
              type="button"
              onClick={() => toggleIsolate(isolatedId)}
              className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-500/20 px-3 py-1.5 text-xs font-medium text-cyan-200 shadow-lg backdrop-blur-md transition hover:bg-cyan-500/30"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Isolated Structure Active</span>
              <X className="ml-1 h-3.5 w-3.5" />
            </button>
          )}

          {activeMode === 'explorer' && returnToQuizPrompt && (
            <button
              type="button"
              onClick={() => {
                setReturnToQuizPrompt(false);
                setActiveMode('quiz');
              }}
              className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-md transition hover:bg-amber-500/30"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Quiz (Q{quizCurrentIdx + 1})</span>
            </button>
          )}

          {activeMode === 'quiz' && quizTargetStructureId && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-md">
              <Crosshair className="h-3.5 w-3.5 text-amber-300" />
              <span>3D Identification Active — Rotate & click directly on the organ!</span>
            </div>
          )}
        </div>
      </div>

      {/* Manifest fetch error */}
      {manifestError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/90 p-6">
          <div className="max-w-md rounded-2xl border border-rose-500/30 bg-slate-900 p-6 text-center">
            <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-rose-400" />
            <h3 className="text-sm font-semibold text-slate-100">Dataset Load Error</h3>
            <p className="mt-1.5 text-xs text-slate-400">{manifestError}</p>
          </div>
        </div>
      )}

      {/* Initial Blocking Loading Overlay */}
      {!isInitialReady && !manifestError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-md">
          <div className="w-72 rounded-2xl border border-slate-800 bg-slate-900/90 p-6 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/15 ring-1 ring-cyan-400/35">
              <Layers className="h-6 w-6 animate-pulse text-cyan-400" />
            </div>
            <h2 className="text-sm font-semibold text-slate-100">AnatoSphere 3D</h2>
            <p className="mt-1 text-xs text-slate-400">{loadingMessage}</p>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-sky-400 transition-all duration-300"
                style={{ width: `${Math.max(8, progressPct)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>Loading volumetric meshes</span>
              <span className="font-mono text-cyan-300">{progressPct}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Subtle non-blocking background streaming badge */}
      {isInitialReady && loadedCount < totalCount && (
        <div className="pointer-events-none absolute right-3 top-14 z-20 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-[11px] text-slate-400 backdrop-blur-md">
          <Eye className="h-3 w-3 animate-pulse text-cyan-400" />
          <span>
            Streaming details ({loadedCount}/{totalCount})
          </span>
        </div>
      )}

      {/* Three.js Canvas */}
      <WebGLErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0.94, 2.55], fov: 42, near: 0.02, far: 40 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
            powerPreference: 'high-performance',
          }}
          className="h-full w-full touch-none"
        >
          <AnatomyControls controlsRef={controlsRef} />
          <CameraController
            controlsRef={controlsRef}
            maleIndex={maleIndex}
            femaleManifest={femaleManifest}
          />
          <AnatomyModel maleIndex={maleIndex} femaleManifest={femaleManifest} />
        </Canvas>
      </WebGLErrorBoundary>

      <ViewControls />
    </div>
  );
}
