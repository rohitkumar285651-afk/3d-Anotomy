import {
  Activity,
  ArrowLeft,
  ArrowRightLeft,
  BookOpen,
  Focus,
  GitCompare,
  HeartPulse,
  MapPin,
  ShieldAlert,
  Sparkles,
  Stethoscope,
  X,
} from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';
import { useAnatomySelection } from '../hooks/useAnatomySelection';
import {
  CURATED_BY_ID,
  isAvailableInSex,
  SYSTEM_BY_ID,
  type MaleIndex,
} from '../utils/anatomyMapping';
import type { FemaleManifest } from '../types/anatomy';

interface InformationPanelProps {
  maleIndex: MaleIndex | null;
  femaleManifest: FemaleManifest | null;
}

const FEATURED_QUICK_JUMPS = [
  { id: 'heart', label: 'Heart' },
  { id: 'brain', label: 'Brain' },
  { id: 'right-lung', label: 'Right Lung' },
  { id: 'liver', label: 'Liver' },
  { id: 'stomach', label: 'Stomach' },
  { id: 'kidneys', label: 'Kidneys' },
  { id: 'femur', label: 'Femur' },
  { id: 'uterus', label: 'Uterus (Female)' },
];

export function InformationPanel({ maleIndex, femaleManifest }: InformationPanelProps) {
  const detailDepth = useAnatomyStore((s) => s.detailDepth);
  const setDetailDepth = useAnatomyStore((s) => s.setDetailDepth);
  const isMobileInfoOpen = useAnatomyStore((s) => s.isMobileInfoOpen);
  const setMobileInfoOpen = useAnatomyStore((s) => s.setMobileInfoOpen);
  const navigateStructure = useAnatomyStore((s) => s.navigateStructure);
  const setActiveMode = useAnatomyStore((s) => s.setActiveMode);
  const returnToQuizPrompt = useAnatomyStore((s) => s.quizSession.returnToQuizPrompt);
  const quizCurrentIdx = useAnatomyStore((s) => s.quizSession.currentIdx);
  const setReturnToQuizPrompt = useAnatomyStore((s) => s.setReturnToQuizPrompt);

  const {
    sex,
    selectedId,
    isolatedId,
    resolvedInfo,
    isSelectedAvailableInActiveSex,
    selectStructure,
    toggleIsolate,
    switchSexAndSelect,
    addToCompare,
  } = useAnatomySelection(maleIndex, femaleManifest);

  const handleJump = (targetId: string) => {
    const curated = CURATED_BY_ID.get(targetId);
    if (curated) {
      navigateStructure(targetId, curated.system, curated.availability);
    } else {
      selectStructure(targetId, { focus: true });
    }
  };

  const renderBody = () => {
    if (!resolvedInfo || !selectedId) {
      return (
        <div className="flex h-full flex-col justify-between p-5">
          <div>
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-500/15 ring-1 ring-cyan-400/30">
              <Stethoscope className="h-5 w-5 text-cyan-300" />
            </div>
            <h2 className="text-base font-semibold text-slate-100">
              Interactive Anatomy Inspector
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Click any organ, bone, muscle, blood vessel, or nerve directly on the 3D human body
              to smoothly zoom the camera, highlight the exact 3D mesh, and explore medical notes.
            </p>

            <div className="mt-6">
              <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Featured Structures
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {FEATURED_QUICK_JUMPS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleJump(item.id)}
                    className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 hover:bg-slate-800 hover:text-cyan-300"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-800/80 bg-slate-900/55 p-3.5 text-xs text-slate-300">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" />
                Pro Exploration Tips
              </div>
              <ul className="space-y-1 text-[11px] text-slate-400">
                <li>• Translucent skin lets you click straight through onto internal organs.</li>
                <li>• Drag the Explode slider to separate overlapping muscle & bone layers.</li>
                <li>• Toggle between Male and Female models in the top navigation bar.</li>
              </ul>
            </div>
          </div>

          <p className="mt-6 border-t border-slate-800/80 pt-3 text-[10px] leading-relaxed text-slate-500">
            AnatoSphere 3D is an educational anatomy platform. It is not intended to replace
            professional medical advice, diagnosis, or treatment.
          </p>
        </div>
      );
    }

    const sysInfo = SYSTEM_BY_ID.get(resolvedInfo.system);
    const isIsolatedHere = isolatedId === selectedId;

    return (
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className="border-b border-slate-800/80 p-4">
          {returnToQuizPrompt && (
            <button
              type="button"
              onClick={() => {
                setReturnToQuizPrompt(false);
                setActiveMode('quiz');
              }}
              className="mb-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Quiz (Question {quizCurrentIdx + 1})
            </button>
          )}
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-100 ring-1 ring-white/10"
                style={{ backgroundColor: `${sysInfo?.accentColor ?? '#06b6d4'}25` }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: sysInfo?.accentColor ?? '#06b6d4' }}
                />
                {sysInfo?.name ?? resolvedInfo.system}
              </span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] capitalize text-slate-300">
                {resolvedInfo.category}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                selectStructure(null);
                setMobileInfoOpen(false);
              }}
              aria-label="Close structure details"
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h2 className="mt-2.5 text-lg font-bold leading-snug text-slate-50">
            {resolvedInfo.anatomicalName}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <span className="font-medium text-cyan-300">{resolvedInfo.commonName}</span>
            {resolvedInfo.latinName && (
              <>
                <span className="text-slate-600">·</span>
                <span className="italic text-slate-400">{resolvedInfo.latinName}</span>
              </>
            )}
          </div>

          {/* Sub-structure parent link */}
          {!resolvedInfo.isCurated && resolvedInfo.parentCuratedId && resolvedInfo.parentCuratedName && (
            <button
              type="button"
              onClick={() => selectStructure(resolvedInfo.parentCuratedId!, { focus: true })}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-300 transition hover:bg-cyan-500/20"
            >
              <BookOpen className="h-3 w-3" />
              Part of {resolvedInfo.parentCuratedName} — View full group
            </button>
          )}

          {/* Action Toolbar */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => selectStructure(selectedId, { focus: true })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-300"
            >
              <Focus className="h-3 w-3" />
              Focus
            </button>

            <button
              type="button"
              onClick={() => toggleIsolate(selectedId)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                isIsolatedHere
                  ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              {isIsolatedHere ? 'Un-isolate' : 'Isolate'}
            </button>

            {resolvedInfo.isCurated && (
              <button
                type="button"
                onClick={() => addToCompare(selectedId)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-300"
              >
                <GitCompare className="h-3 w-3" />
                Compare
              </button>
            )}

            {/* Beginner vs Clinical depth toggle */}
            <div className="ml-auto flex items-center rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[10px]">
              <button
                type="button"
                onClick={() => setDetailDepth('beginner')}
                className={`rounded-md px-2 py-0.5 font-medium transition ${
                  detailDepth === 'beginner'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Beginner
              </button>
              <button
                type="button"
                onClick={() => setDetailDepth('clinical')}
                className={`rounded-md px-2 py-0.5 font-medium transition ${
                  detailDepth === 'clinical'
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Clinical
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable details body */}
        <div className="anatomy-scroll flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {/* Sex-specific model switch notice */}
          {!isSelectedAvailableInActiveSex && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-amber-100">
              <p className="text-[11px] leading-relaxed">
                {resolvedInfo.unavailableNote ??
                  'This anatomical structure is modeled in the complementary sex atlas.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  switchSexAndSelect(
                    resolvedInfo.availability === 'female-only' ? 'female' : 'male',
                    selectedId
                  )
                }
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-amber-300"
              >
                <ArrowRightLeft className="h-3 w-3" />
                Switch to {resolvedInfo.availability === 'female-only' ? 'Female' : 'Male'} 3D Model
              </button>
            </div>
          )}

          {/* Location */}
          <section className="space-y-1">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-cyan-400" />
              Anatomical Location
            </h3>
            <p className="leading-relaxed text-slate-200">{resolvedInfo.location}</p>
          </section>

          {/* Primary Function */}
          <section className="space-y-1">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              Primary Function
            </h3>
            <p className="leading-relaxed text-slate-200">{resolvedInfo.primaryFunction}</p>
          </section>

          {/* Structure / Beginner vs Clinical */}
          <section className="space-y-1">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <HeartPulse className="h-3.5 w-3.5 text-sky-400" />
              {detailDepth === 'beginner' ? 'Plain-Language Overview' : 'Structure & Morphology'}
            </h3>
            <p className="leading-relaxed text-slate-300">
              {detailDepth === 'beginner'
                ? resolvedInfo.beginnerSummary
                : resolvedInfo.structureDescription}
            </p>
          </section>

          {/* Medical Relevance */}
          <section className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-3">
            <h3 className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              Medical & Clinical Relevance
            </h3>
            <p className="leading-relaxed text-slate-300">{resolvedInfo.medicalRelevance}</p>
          </section>

          {/* Related Structures */}
          {resolvedInfo.relatedStructures.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Related Structures
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {resolvedInfo.relatedStructures.map((relId) => {
                  const rel = CURATED_BY_ID.get(relId);
                  if (!rel) return null;
                  const avail = isAvailableInSex(relId, sex);
                  return (
                    <button
                      key={relId}
                      type="button"
                      onClick={() => handleJump(relId)}
                      className="rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-cyan-500/50 hover:bg-slate-800 hover:text-cyan-300"
                    >
                      {rel.commonName}
                      {!avail && (
                        <span className="ml-1 text-[9px] text-amber-400">
                          {rel.availability === 'female-only' ? '(F)' : '(M)'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Interesting Facts */}
          {resolvedInfo.interestingFacts.length > 0 && (
            <section className="space-y-1.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                High-Yield Facts
              </h3>
              <ul className="space-y-1.5 text-[11px] leading-relaxed text-slate-300">
                {resolvedInfo.interestingFacts.map((fact, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg border border-slate-800/70 bg-slate-900/40 px-2.5 py-2"
                  >
                    {fact}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Credit + Mandatory Disclaimer */}
          <div className="border-t border-slate-800/80 pt-3 text-[10px] leading-relaxed text-slate-500">
            {resolvedInfo.sourceCredit && (
              <div className="mb-1 text-slate-400">Reference: {resolvedInfo.sourceCredit}</div>
            )}
            <p>
              AnatoSphere 3D is an educational anatomy platform. It is not intended to replace
              professional medical advice, diagnosis, or treatment.
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop right information panel */}
      <aside className="hidden h-full w-80 shrink-0 flex-col border-l border-slate-800/80 bg-slate-950/85 backdrop-blur-xl md:flex xl:w-96">
        {renderBody()}
      </aside>

      {/* Mobile slide-up inspection sheet */}
      {isMobileInfoOpen && selectedId && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex max-h-[68vh] flex-col rounded-t-2xl border-t border-slate-700 bg-slate-950/95 shadow-2xl backdrop-blur-xl md:hidden">
          {renderBody()}
        </div>
      )}
    </>
  );
}
