import { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Focus,
  GraduationCap,
  X,
} from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';
import {
  CURATED_BY_ID,
  LEARNING_MODULES,
  SYSTEM_BY_ID,
} from '../utils/anatomyMapping';
import type { LearningStep } from '../types/anatomy';

function activateLearningStepIn3D(step: LearningStep) {
  const curated = CURATED_BY_ID.get(step.structureId);
  if (!curated) return;

  const store = useAnatomyStore.getState();
  store.setExplodedAmount(0);
  store.navigateStructure(step.structureId, curated.system, curated.availability);

  if (curated.secondarySystems) {
    setTimeout(() => {
      const s = useAnatomyStore.getState();
      for (const sec of curated.secondarySystems!) {
        if (!s.systemVisibility[sec]) s.toggleSystemVisibility(sec);
      }
    }, 100);
  }
}

export function LearningLeftSidebar() {
  const activeLearningModuleId = useAnatomyStore((s) => s.activeLearningModuleId);
  const activeLearningStepIndex = useAnatomyStore((s) => s.activeLearningStepIndex);
  const learningProgress = useAnatomyStore((s) => s.learningProgress);
  const isMobileSidebarOpen = useAnatomyStore((s) => s.isMobileSidebarOpen);
  const setMobileSidebarOpen = useAnatomyStore((s) => s.setMobileSidebarOpen);
  const setLearningModule = useAnatomyStore((s) => s.setLearningModule);
  const setLearningStepIndex = useAnatomyStore((s) => s.setLearningStepIndex);

  const activeModule =
    LEARNING_MODULES.find((m) => m.id === activeLearningModuleId) ?? LEARNING_MODULES[0];

  const handleChooseModule = (moduleId: string, stepIdx = 0) => {
    setLearningModule(moduleId, stepIdx);
    const mod = LEARNING_MODULES.find((m) => m.id === moduleId);
    if (mod?.steps[stepIdx]) {
      activateLearningStepIn3D(mod.steps[stepIdx]);
    }
    setMobileSidebarOpen(false);
  };

  const inner = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-cyan-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Guided Curriculum
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
          aria-label="Close curriculum menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="anatomy-scroll flex-1 space-y-2.5 overflow-y-auto p-3">
        {LEARNING_MODULES.map((mod) => {
          const isCurrent = mod.id === activeModule.id;
          const sys = SYSTEM_BY_ID.get(mod.systemId);
          const doneIds = learningProgress[mod.id] ?? [];
          const pct = Math.round((doneIds.length / mod.steps.length) * 100);

          return (
            <div
              key={mod.id}
              className={`rounded-xl border transition ${
                isCurrent
                  ? 'border-cyan-500/50 bg-slate-900/95'
                  : 'border-slate-800/80 bg-slate-900/50 hover:border-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={() => handleChooseModule(mod.id, 0)}
                className="w-full p-3 text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: sys?.accentColor ?? '#38bdf8' }}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: sys?.accentColor ?? '#38bdf8' }}
                    />
                    {sys?.shortName} · {mod.estimatedMinutes} min
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {doneIds.length}/{mod.steps.length}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-100">{mod.title}</div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-cyan-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </button>

              {isCurrent && (
                <div className="space-y-1 border-t border-slate-800/80 px-2.5 py-2">
                  {mod.steps.map((st, idx) => {
                    const completed = doneIds.includes(st.id);
                    const stepActive = idx === activeLearningStepIndex;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setLearningStepIndex(idx);
                          activateLearningStepIn3D(st);
                          setMobileSidebarOpen(false);
                        }}
                        className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] transition ${
                          stepActive
                            ? 'bg-cyan-500/20 font-medium text-cyan-200'
                            : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                        }`}
                      >
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            completed ? 'text-emerald-400' : stepActive ? 'text-cyan-400' : 'text-slate-700'
                          }`}
                        />
                        <span className="truncate">{st.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden h-full w-72 shrink-0 flex-col border-r border-slate-800/80 bg-slate-950/85 backdrop-blur-xl md:flex lg:w-80">
        {inner}
      </aside>
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-50 flex h-full w-80 max-w-[85vw] flex-col border-r border-slate-800 bg-slate-950 shadow-2xl">
            {inner}
          </aside>
        </div>
      )}
    </>
  );
}

export function LearningRightPanel() {
  const activeLearningModuleId = useAnatomyStore((s) => s.activeLearningModuleId);
  const activeLearningStepIndex = useAnatomyStore((s) => s.activeLearningStepIndex);
  const learningProgress = useAnatomyStore((s) => s.learningProgress);
  const detailDepth = useAnatomyStore((s) => s.detailDepth);
  const setDetailDepth = useAnatomyStore((s) => s.setDetailDepth);
  const setLearningStepIndex = useAnatomyStore((s) => s.setLearningStepIndex);
  const markLearningStepComplete = useAnatomyStore((s) => s.markLearningStepComplete);
  const setLearningModule = useAnatomyStore((s) => s.setLearningModule);
  const setActiveMode = useAnatomyStore((s) => s.setActiveMode);
  const [didInitialSync, setDidInitialSync] = useState(false);

  const activeModule =
    LEARNING_MODULES.find((m) => m.id === activeLearningModuleId) ?? LEARNING_MODULES[0];
  const step = activeModule.steps[activeLearningStepIndex] ?? activeModule.steps[0];
  const curated = CURATED_BY_ID.get(step.structureId);
  const sys = SYSTEM_BY_ID.get(activeModule.systemId);
  const doneIds = learningProgress[activeModule.id] ?? [];
  const isCompleted = doneIds.includes(step.id);

  // Focus first lesson step upon entering Learning Mode
  useEffect(() => {
    if (!didInitialSync && step) {
      activateLearningStepIn3D(step);
      setDidInitialSync(true);
    }
  }, [didInitialSync, step]);

  const handleNext = () => {
    markLearningStepComplete(activeModule.id, step.id);
    if (activeLearningStepIndex < activeModule.steps.length - 1) {
      const nextIdx = activeLearningStepIndex + 1;
      setLearningStepIndex(nextIdx);
      activateLearningStepIn3D(activeModule.steps[nextIdx]);
    } else {
      const modIdx = LEARNING_MODULES.findIndex((m) => m.id === activeModule.id);
      const nextMod = LEARNING_MODULES[(modIdx + 1) % LEARNING_MODULES.length];
      setLearningModule(nextMod.id, 0);
      activateLearningStepIn3D(nextMod.steps[0]);
    }
  };

  const handlePrev = () => {
    if (activeLearningStepIndex > 0) {
      const prevIdx = activeLearningStepIndex - 1;
      setLearningStepIndex(prevIdx);
      activateLearningStepIn3D(activeModule.steps[prevIdx]);
    }
  };

  return (
    <aside className="flex h-64 w-full shrink-0 flex-col border-t border-slate-800/80 bg-slate-950/90 backdrop-blur-xl md:h-full md:w-80 md:border-l md:border-t-0 xl:w-96">
      <div className="border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <span
            className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-100"
            style={{ backgroundColor: `${sys?.accentColor ?? '#38bdf8'}30` }}
          >
            {sys?.name} · Step {activeLearningStepIndex + 1}/{activeModule.steps.length}
          </span>
          <div className="flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setDetailDepth('beginner')}
              className={`rounded-md px-2 py-0.5 font-medium ${
                detailDepth === 'beginner'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'text-slate-400'
              }`}
            >
              Beginner
            </button>
            <button
              type="button"
              onClick={() => setDetailDepth('clinical')}
              className={`rounded-md px-2 py-0.5 font-medium ${
                detailDepth === 'clinical'
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400'
              }`}
            >
              Clinical
            </button>
          </div>
        </div>

        <h2 className="mt-2 text-base font-bold text-slate-50">{step.title}</h2>
        {curated && (
          <p className="text-xs text-cyan-300">
            Target: {curated.anatomicalName}{' '}
            {curated.latinName && <span className="italic text-slate-400">({curated.latinName})</span>}
          </p>
        )}
      </div>

      <div className="anatomy-scroll flex-1 space-y-3.5 overflow-y-auto p-4 text-xs">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Spatial Learning Objective
          </div>
          <p className="mt-1 leading-relaxed text-slate-200">{step.learningObjective}</p>
        </div>

        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-400">
            {detailDepth === 'beginner' ? 'Beginner Explanation' : 'Clinical & Physiological Correlate'}
          </div>
          <p className="mt-1 leading-relaxed text-slate-300">
            {detailDepth === 'beginner' ? step.beginnerNote : step.clinicalNote}
          </p>
        </div>

        {curated && (
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Anatomical Relevance
            </div>
            <p className="mt-1 leading-relaxed text-slate-300">{curated.medicalRelevance}</p>
          </div>
        )}

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
            Key Takeaway
          </div>
          <p className="mt-1 font-medium leading-relaxed text-emerald-100">{step.keyTakeaway}</p>
        </div>
      </div>

      {/* Footer stepper controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-slate-950/90 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activeLearningStepIndex === 0}
            onClick={handlePrev}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <button
            type="button"
            onClick={() => activateLearningStepIn3D(step)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-cyan-300 transition hover:border-cyan-500/40"
            title="Re-center camera onto this step's 3D structure"
          >
            <Focus className="h-3.5 w-3.5" />
            Refocus
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveMode('quiz')}
            className="hidden items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 sm:inline-flex"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            Quiz
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <span>
              {activeLearningStepIndex < activeModule.steps.length - 1
                ? isCompleted
                  ? 'Next Step'
                  : 'Complete & Next'
                : 'Next Module'}
            </span>
            {curated?.availability === 'female-only' ? (
              <ArrowRightLeft className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
}
