import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Crosshair,
  Flame,
  Focus,
  GraduationCap,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';
import {
  ANATOMY_SYSTEMS,
  CURATED_BY_ID,
  isAvailableInSex,
  QUIZ_QUESTIONS,
  SYSTEM_BY_ID,
} from '../utils/anatomyMapping';
import type { AnatomySystemId, QuizQuestion } from '../types/anatomy';

function prepare3DChallengeScene(q: QuizQuestion) {
  const store = useAnatomyStore.getState();
  store.setQuizTargetStructureId(q.targetStructureId ?? null);

  if (q.kind !== 'identification-3d' || !q.targetStructureId) {
    return;
  }

  const target = CURATED_BY_ID.get(q.targetStructureId);
  if (!target) return;

  const setupVisibility = () => {
    const s = useAnatomyStore.getState();
    s.setExplodedAmount(0);
    s.setSkinMode('translucent');
    s.setSkinOpacity(0.11);
    s.selectStructure(null);

    // Peel obstructing muscles & skeletal thorax when target is an internal organ
    if (target.system !== 'muscular') {
      if (s.systemVisibility.muscular) s.toggleSystemVisibility('muscular');
    } else if (!s.systemVisibility.muscular) {
      s.toggleSystemVisibility('muscular');
    }

    if (target.system !== 'skeletal' && target.system !== 'muscular') {
      if (s.systemVisibility.skeletal) s.toggleSystemVisibility('skeletal');
    }

    if (!s.systemVisibility[target.system]) {
      s.toggleSystemVisibility(target.system);
    }
    s.triggerCameraPreset('front');
  };

  if (!isAvailableInSex(q.targetStructureId, store.sex)) {
    const reqSex = target.availability === 'female-only' ? 'female' : 'male';
    store.setSex(reqSex);
    setTimeout(setupVisibility, 90);
  } else {
    setupVisibility();
  }
}

export function QuizView() {
  const selectedId = useAnatomyStore((s) => s.selectedId);
  const selectStructure = useAnatomyStore((s) => s.selectStructure);
  const navigateStructure = useAnatomyStore((s) => s.navigateStructure);
  const setActiveMode = useAnatomyStore((s) => s.setActiveMode);
  const setQuizTargetStructureId = useAnatomyStore((s) => s.setQuizTargetStructureId);

  const quizSession = useAnatomyStore((s) => s.quizSession);
  const recordQuizAnswer = useAnatomyStore((s) => s.recordQuizAnswer);
  const nextQuizQuestion = useAnatomyStore((s) => s.nextQuizQuestion);
  const resetQuizSession = useAnatomyStore((s) => s.resetQuizSession);
  const setReturnToQuizPrompt = useAnatomyStore((s) => s.setReturnToQuizPrompt);

  const {
    systemFilter,
    difficultyFilter,
    currentIdx,
    selectedOption,
    picked3DMessage,
    score,
    answeredCount,
    streak,
    finished,
  } = quizSession;

  const filteredQuestions = useMemo(() => {
    return QUIZ_QUESTIONS.filter((q) => {
      if (systemFilter !== 'all' && q.system !== systemFilter) return false;
      if (difficultyFilter !== 'all' && q.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [systemFilter, difficultyFilter]);

  const currentQuestion = filteredQuestions[currentIdx] ?? null;
  const isAnswered = selectedOption !== null || picked3DMessage !== null;

  const armed3DQuestionIdRef = useRef<string | null>(null);

  const armQuestion = useCallback(
    (q: QuizQuestion | null, alreadyAnswered: boolean) => {
      armed3DQuestionIdRef.current = null;
      if (!q) {
        setQuizTargetStructureId(null);
        return;
      }
      // Preserve camera and selection when returning from "Inspect Answer in 3D"
      if (alreadyAnswered) {
        setQuizTargetStructureId(q.targetStructureId ?? null);
        return;
      }
      prepare3DChallengeScene(q);
      if (q.kind === 'identification-3d') {
        setTimeout(() => {
          armed3DQuestionIdRef.current = q.id;
        }, 150);
      }
    },
    [setQuizTargetStructureId]
  );

  useEffect(() => {
    armQuestion(currentQuestion, isAnswered);
    return () => {
      setQuizTargetStructureId(null);
    };
  }, [currentQuestion, isAnswered, armQuestion, setQuizTargetStructureId]);

  // Evaluate direct 3D mesh clicks during interactive 3D Identification questions
  useEffect(() => {
    if (!currentQuestion || currentQuestion.kind !== 'identification-3d') return;
    if (!selectedId || isAnswered) return;
    if (armed3DQuestionIdRef.current !== currentQuestion.id) return;

    const targetId = currentQuestion.targetStructureId;
    if (!targetId) return;

    const target = CURATED_BY_ID.get(targetId);
    const isMatch = selectedId === targetId;

    if (isMatch) {
      recordQuizAnswer({
        selectedOption: currentQuestion.correctIndex,
        picked3DMessage: `Direct 3D Hit! Identified ${target?.anatomicalName ?? targetId}.`,
        isCorrect: true,
      });
      if (target) {
        navigateStructure(target.id, target.system, target.availability);
      } else {
        selectStructure(targetId, { focus: true });
      }
    } else {
      const clickedName = CURATED_BY_ID.get(selectedId)?.commonName ?? selectedId;
      recordQuizAnswer({
        selectedOption: -1,
        picked3DMessage: `You clicked ${clickedName}. Inspecting the correct structure now!`,
        isCorrect: false,
      });
      setTimeout(() => {
        if (target) {
          useAnatomyStore.getState().navigateStructure(target.id, target.system, target.availability);
        } else {
          useAnatomyStore.getState().selectStructure(targetId, { focus: true });
        }
      }, 320);
    }
  }, [selectedId, currentQuestion, isAnswered, recordQuizAnswer, navigateStructure, selectStructure]);

  const handleChooseOption = (optIndex: number) => {
    if (!currentQuestion || isAnswered) return;
    const correct = optIndex === currentQuestion.correctIndex;
    recordQuizAnswer({ selectedOption: optIndex, isCorrect: correct });

    if (currentQuestion.targetStructureId) {
      const target = CURATED_BY_ID.get(currentQuestion.targetStructureId);
      if (target) {
        navigateStructure(target.id, target.system, target.availability);
      } else {
        selectStructure(currentQuestion.targetStructureId, { focus: true });
      }
    }
  };

  const handleInspectAnswerIn3D = () => {
    if (!currentQuestion?.targetStructureId) return;
    const target = CURATED_BY_ID.get(currentQuestion.targetStructureId);
    setReturnToQuizPrompt(true);
    setActiveMode('explorer');
    if (target) {
      navigateStructure(target.id, target.system, target.availability);
    } else {
      selectStructure(currentQuestion.targetStructureId, { focus: true });
    }
  };

  const handleNextQuestion = () => {
    nextQuizQuestion(filteredQuestions.length);
  };

  const resetQuiz = (
    nextSys: 'all' | Exclude<AnatomySystemId, 'overview'> = systemFilter,
    nextDiff: 'all' | QuizQuestion['difficulty'] = difficultyFilter
  ) => {
    resetQuizSession(nextSys, nextDiff);
  };

  const accuracyPct = answeredCount > 0 ? Math.round((score / answeredCount) * 100) : 0;

  return (
    <aside className="flex h-72 w-full shrink-0 flex-col border-t border-slate-800/80 bg-slate-950/90 backdrop-blur-xl md:h-full md:w-96 md:border-l md:border-t-0 xl:w-[26rem]">
      {/* Quiz Header & Telemetry */}
      <div className="border-b border-slate-800/80 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30">
              <GraduationCap className="h-4 w-4" />
            </div>
            <h2 className="text-sm font-semibold text-slate-100">Anatomy Quiz</h2>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-300">
              <Flame className="h-3 w-3" /> {streak}
            </span>
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-mono font-semibold text-cyan-300">
              {score}/{answeredCount} ({accuracyPct}%)
            </span>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <select
            value={systemFilter}
            onChange={(e) => resetQuiz(e.target.value as typeof systemFilter, difficultyFilter)}
            aria-label="Filter quiz by body system"
            className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">All Systems ({QUIZ_QUESTIONS.length})</option>
            {ANATOMY_SYSTEMS.filter((s) => s.id !== 'overview' && s.id !== 'integumentary').map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => resetQuiz(systemFilter, e.target.value as typeof difficultyFilter)}
            aria-label="Filter quiz by difficulty"
            className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-[11px] text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="all">All Levels</option>
            <option value="foundation">Foundation</option>
            <option value="intermediate">Intermediate</option>
            <option value="clinical">Clinical Focus</option>
          </select>
        </div>
      </div>

      {/* Body */}
      <div className="anatomy-scroll flex-1 overflow-y-auto p-4 text-xs">
        {filteredQuestions.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-center text-slate-400">
            No questions match this filter combination.
            <button
              type="button"
              onClick={() => resetQuiz('all', 'all')}
              className="mt-3 block w-full rounded-lg bg-cyan-500/20 py-2 font-medium text-cyan-300 hover:bg-cyan-500/30"
            >
              Show All Questions
            </button>
          </div>
        ) : finished ? (
          <div className="rounded-2xl border border-cyan-500/35 bg-slate-900/80 p-5 text-center">
            <Award className="mx-auto mb-3 h-10 w-10 text-amber-400" />
            <h3 className="text-base font-bold text-slate-100">Assessment Complete</h3>
            <p className="mt-1 text-xs text-slate-400">
              Final Score:{' '}
              <span className="font-semibold text-cyan-300">
                {score} / {filteredQuestions.length} ({Math.round((score / filteredQuestions.length) * 100)}%)
              </span>
            </p>
            <button
              type="button"
              onClick={() => resetQuiz(systemFilter, difficultyFilter)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retake Quiz
            </button>
          </div>
        ) : (
          currentQuestion && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] text-slate-400">
                  Question {currentIdx + 1} of {filteredQuestions.length}
                </span>
                <div className="flex items-center gap-1.5">
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-100"
                    style={{
                      backgroundColor: `${SYSTEM_BY_ID.get(currentQuestion.system)?.accentColor ?? '#38bdf8'}30`,
                    }}
                  >
                    {SYSTEM_BY_ID.get(currentQuestion.system)?.shortName}
                  </span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] capitalize text-slate-300">
                    {currentQuestion.kind === 'identification-3d' ? '3D Click' : currentQuestion.difficulty}
                  </span>
                </div>
              </div>

              {currentQuestion.kind === 'identification-3d' && !isAnswered && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                  <Crosshair className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>Click directly on the structure in the 3D viewport (or select below).</span>
                </div>
              )}

              <p className="text-sm font-medium leading-relaxed text-slate-100">
                {currentQuestion.prompt}
              </p>

              <div className="space-y-2">
                {currentQuestion.options.map((opt, idx) => {
                  const isCorrectOpt = idx === currentQuestion.correctIndex;
                  const isPicked = selectedOption === idx;

                  let style =
                    'border-slate-800 bg-slate-900/80 text-slate-200 hover:border-cyan-500/50 hover:bg-slate-800';
                  if (isAnswered) {
                    if (isCorrectOpt) {
                      style = 'border-emerald-500/70 bg-emerald-500/20 text-emerald-100';
                    } else if (isPicked) {
                      style = 'border-rose-500/70 bg-rose-500/20 text-rose-100';
                    } else {
                      style = 'border-slate-800/50 bg-slate-900/40 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleChooseOption(idx)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${style}`}
                    >
                      <span>{opt}</span>
                      {isAnswered && isCorrectOpt && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      )}
                      {isAnswered && isPicked && !isCorrectOpt && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div className="space-y-2 rounded-xl border border-slate-700/80 bg-slate-900/90 p-3.5">
                  {picked3DMessage && (
                    <div
                      className={`text-[11px] font-semibold ${
                        selectedOption === currentQuestion.correctIndex
                          ? 'text-emerald-300'
                          : 'text-amber-300'
                      }`}
                    >
                      {picked3DMessage}
                    </div>
                  )}
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    {currentQuestion.explanation}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {currentQuestion.targetStructureId ? (
                      <button
                        type="button"
                        onClick={handleInspectAnswerIn3D}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-[11px] font-medium text-cyan-300 transition hover:bg-cyan-500/20 hover:text-cyan-200"
                      >
                        <Focus className="h-3.5 w-3.5" />
                        Inspect Answer in 3D
                      </button>
                    ) : (
                      <span />
                    )}

                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="inline-flex items-center gap-1 rounded-xl bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
                    >
                      {currentIdx + 1 >= filteredQuestions.length ? 'Finish Quiz' : 'Next Question'}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        )}
      </div>
    </aside>
  );
}
