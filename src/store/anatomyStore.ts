import { create } from 'zustand';
import type {
  AnatomySystemId,
  AppMode,
  CameraPreset,
  DetailDepth,
  SexModel,
  VisualLayerId,
} from '../types/anatomy';

export type SkinDisplayMode = 'translucent' | 'solid' | 'hidden';

export type SystemVisibilityMap = Record<Exclude<AnatomySystemId, 'overview'>, boolean>;

const DEFAULT_SYSTEM_VISIBILITY: SystemVisibilityMap = {
  skeletal: true,
  muscular: true,
  nervous: true,
  cardiovascular: true,
  respiratory: true,
  digestive: true,
  urinary: true,
  reproductive: true,
  lymphatic: true,
  integumentary: true,
};

function loadLearningProgress(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem('anatosphere_learning_progress_v1');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLearningProgress(progress: Record<string, string[]>) {
  try {
    localStorage.setItem('anatosphere_learning_progress_v1', JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export interface AnatomyState {
  sex: SexModel;
  activeMode: AppMode;
  selectedId: string | null;
  hoveredId: string | null;
  hoveredLabel: string | null;
  hoveredSystem: string | null;
  activeSystem: AnatomySystemId;
  systemVisibility: SystemVisibilityMap;
  skinMode: SkinDisplayMode;
  skinOpacity: number;
  isolatedId: string | null;
  explodedAmount: number;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  focusTrigger: number;
  detailDepth: DetailDepth;
  searchQuery: string;
  compareIds: [string | null, string | null];
  isCompareOpen: boolean;
  isAttributionOpen: boolean;
  isMobileSidebarOpen: boolean;
  isMobileInfoOpen: boolean;

  // Loading telemetry
  loadedCount: number;
  totalCount: number;
  isInitialReady: boolean;
  loadingMessage: string;

  // Learning mode state
  activeLearningModuleId: string;
  activeLearningStepIndex: number;
  learningProgress: Record<string, string[]>;

  // Quiz mode state & 3D target override
  quizTargetStructureId: string | null;
  quizSession: {
    systemFilter: 'all' | Exclude<AnatomySystemId, 'overview'>;
    difficultyFilter: 'all' | 'foundation' | 'intermediate' | 'clinical';
    currentIdx: number;
    selectedOption: number | null;
    picked3DMessage: string | null;
    score: number;
    answeredCount: number;
    streak: number;
    finished: boolean;
    returnToQuizPrompt: boolean;
  };

  // Actions
  setSex: (sex: SexModel) => void;
  setActiveMode: (mode: AppMode) => void;
  selectStructure: (id: string | null, options?: { focus?: boolean }) => void;
  navigateStructure: (
    id: string,
    system: Exclude<AnatomySystemId, 'overview'>,
    availability: 'both' | 'male-only' | 'female-only'
  ) => void;
  setHovered: (id: string | null, label?: string | null, system?: string | null) => void;
  setActiveSystem: (system: AnatomySystemId) => void;
  toggleSystemVisibility: (system: Exclude<AnatomySystemId, 'overview'>) => void;
  setAllSystemsVisible: (visible: boolean) => void;
  applyLayerPreset: (layer: VisualLayerId) => void;
  setSkinMode: (mode: SkinDisplayMode) => void;
  setSkinOpacity: (opacity: number) => void;
  toggleIsolate: (id?: string | null) => void;
  setExplodedAmount: (amount: number) => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  resetAll: () => void;
  setDetailDepth: (depth: DetailDepth) => void;
  setSearchQuery: (q: string) => void;
  setCompareSlot: (slot: 0 | 1, id: string | null) => void;
  addToCompare: (id: string) => void;
  setCompareOpen: (open: boolean) => void;
  setAttributionOpen: (open: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setMobileInfoOpen: (open: boolean) => void;
  setLoadingProgress: (loaded: number, total: number, ready: boolean, message?: string) => void;
  setLearningModule: (moduleId: string, stepIndex?: number) => void;
  setLearningStepIndex: (index: number) => void;
  markLearningStepComplete: (moduleId: string, stepId: string) => void;
  setQuizTargetStructureId: (id: string | null) => void;
  recordQuizAnswer: (payload: {
    selectedOption: number;
    picked3DMessage?: string | null;
    isCorrect: boolean;
  }) => void;
  nextQuizQuestion: (totalCount: number) => void;
  resetQuizSession: (
    systemFilter?: 'all' | Exclude<AnatomySystemId, 'overview'>,
    difficultyFilter?: 'all' | 'foundation' | 'intermediate' | 'clinical'
  ) => void;
  setReturnToQuizPrompt: (open: boolean) => void;
}

export const useAnatomyStore = create<AnatomyState>((set, get) => ({
  sex: 'male',
  activeMode: 'explorer',
  selectedId: null,
  hoveredId: null,
  hoveredLabel: null,
  hoveredSystem: null,
  activeSystem: 'overview',
  systemVisibility: { ...DEFAULT_SYSTEM_VISIBILITY },
  skinMode: 'translucent',
  skinOpacity: 0.14,
  isolatedId: null,
  explodedAmount: 0,
  cameraPreset: 'front',
  cameraTrigger: 0,
  focusTrigger: 0,
  detailDepth: 'clinical',
  searchQuery: '',
  compareIds: ['heart', 'right-lung'],
  isCompareOpen: false,
  isAttributionOpen: false,
  isMobileSidebarOpen: false,
  isMobileInfoOpen: false,

  loadedCount: 0,
  totalCount: 1,
  isInitialReady: false,
  loadingMessage: 'Initializing 3D anatomical atlas...',

  activeLearningModuleId: 'cardiovascular-pathway',
  activeLearningStepIndex: 0,
  learningProgress: loadLearningProgress(),

  quizTargetStructureId: null,
  quizSession: {
    systemFilter: 'all',
    difficultyFilter: 'all',
    currentIdx: 0,
    selectedOption: null,
    picked3DMessage: null,
    score: 0,
    answeredCount: 0,
    streak: 0,
    finished: false,
    returnToQuizPrompt: false,
  },

  setSex: (sex) =>
    set((state) => ({
      sex,
      selectedId: null,
      isolatedId: null,
      hoveredId: null,
      hoveredLabel: null,
      hoveredSystem: null,
      isInitialReady: false,
      loadedCount: 0,
      cameraPreset: 'front',
      cameraTrigger: state.cameraTrigger + 1,
    })),

  setActiveMode: (activeMode) =>
    set((state) => ({
      activeMode,
      quizTargetStructureId: activeMode === 'quiz' ? state.quizTargetStructureId : null,
      isolatedId: activeMode === 'explorer' ? state.isolatedId : null,
      quizSession:
        activeMode === 'explorer'
          ? state.quizSession
          : { ...state.quizSession, returnToQuizPrompt: false },
    })),

  selectStructure: (id, options) => {
    const focus = options?.focus ?? true;
    set((state) => ({
      selectedId: id,
      focusTrigger: id && focus ? state.focusTrigger + 1 : state.focusTrigger,
      isMobileInfoOpen: id ? true : false,
      isolatedId: id ? state.isolatedId : null,
    }));
  },

  navigateStructure: (id, system, availability) => {
    const state = get();
    const needsSexSwitch =
      (availability === 'male-only' && state.sex !== 'male') ||
      (availability === 'female-only' && state.sex !== 'female');

    const applyReveal = () => {
      set((s) => {
        const nextVis = { ...s.systemVisibility, [system]: true };
        // Peel superficial shells so deep organs/vessels/brain glow unobstructed in 3D
        if (system !== 'muscular' && system !== 'integumentary') {
          nextVis.muscular = false;
        }
        if (system !== 'skeletal' && system !== 'muscular' && system !== 'integumentary') {
          nextVis.skeletal = false;
        }
        const nextSkinMode =
          id === 'body-surface'
            ? s.skinMode === 'hidden'
              ? 'translucent'
              : s.skinMode
            : s.skinMode === 'solid'
            ? 'translucent'
            : s.skinMode;

        return {
          systemVisibility: nextVis,
          skinMode: nextSkinMode,
          skinOpacity: nextSkinMode === 'translucent' ? Math.min(s.skinOpacity || 0.14, 0.14) : s.skinOpacity,
          isolatedId: null,
          selectedId: id,
          focusTrigger: s.focusTrigger + 1,
          isMobileInfoOpen: true,
        };
      });
    };

    if (needsSexSwitch) {
      const targetSex = availability === 'female-only' ? 'female' : 'male';
      state.setSex(targetSex);
      setTimeout(applyReveal, 80);
    } else {
      applyReveal();
    }
  },

  setHovered: (hoveredId, hoveredLabel = null, hoveredSystem = null) =>
    set({ hoveredId, hoveredLabel, hoveredSystem }),

  setActiveSystem: (system) =>
    set((state) => {
      if (system === 'overview') {
        return {
          activeSystem: 'overview',
          systemVisibility: { ...DEFAULT_SYSTEM_VISIBILITY },
          isolatedId: null,
        };
      }
      // Make sure the chosen system is visible when focused from the sidebar
      return {
        activeSystem: system,
        systemVisibility: {
          ...state.systemVisibility,
          [system]: true,
        },
        isolatedId: null,
      };
    }),

  toggleSystemVisibility: (system) =>
    set((state) => {
      const nextVal = !state.systemVisibility[system];
      return {
        systemVisibility: {
          ...state.systemVisibility,
          [system]: nextVal,
        },
        skinMode:
          system === 'integumentary'
            ? nextVal
              ? state.skinMode === 'hidden'
                ? 'translucent'
                : state.skinMode
              : 'hidden'
            : state.skinMode,
      };
    }),

  setAllSystemsVisible: (visible) =>
    set({
      activeSystem: visible ? 'overview' : get().activeSystem,
      isolatedId: null,
      systemVisibility: {
        skeletal: visible,
        muscular: visible,
        nervous: visible,
        cardiovascular: visible,
        respiratory: visible,
        digestive: visible,
        urinary: visible,
        reproductive: visible,
        lymphatic: visible,
        integumentary: visible,
      },
      skinMode: visible ? 'translucent' : 'hidden',
    }),

  applyLayerPreset: (layer) =>
    set(() => {
      const base: SystemVisibilityMap = {
        skeletal: false,
        muscular: false,
        nervous: false,
        cardiovascular: false,
        respiratory: false,
        digestive: false,
        urinary: false,
        reproductive: false,
        lymphatic: false,
        integumentary: false,
      };
      switch (layer) {
        case 'skin':
          return {
            activeSystem: 'integumentary',
            systemVisibility: { ...base, integumentary: true, skeletal: true, muscular: true },
            skinMode: 'solid',
            skinOpacity: 0.92,
            isolatedId: null,
          };
        case 'muscles':
          return {
            activeSystem: 'muscular',
            systemVisibility: { ...base, muscular: true, skeletal: true },
            skinMode: 'hidden',
            isolatedId: null,
          };
        case 'skeleton':
          return {
            activeSystem: 'skeletal',
            systemVisibility: { ...base, skeletal: true },
            skinMode: 'hidden',
            isolatedId: null,
          };
        case 'organs':
          return {
            activeSystem: 'overview',
            systemVisibility: {
              ...base,
              cardiovascular: true,
              respiratory: true,
              digestive: true,
              urinary: true,
              reproductive: true,
              lymphatic: true,
              integumentary: true,
            },
            skinMode: 'translucent',
            skinOpacity: 0.12,
            isolatedId: null,
          };
        case 'vascular':
          return {
            activeSystem: 'cardiovascular',
            systemVisibility: { ...base, cardiovascular: true },
            skinMode: 'translucent',
            skinOpacity: 0.1,
            isolatedId: null,
          };
        case 'nervous':
          return {
            activeSystem: 'nervous',
            systemVisibility: { ...base, nervous: true, skeletal: true },
            skinMode: 'hidden',
            isolatedId: null,
          };
      }
    }),

  setSkinMode: (skinMode) =>
    set((state) => ({
      skinMode,
      skinOpacity: skinMode === 'solid' ? 0.94 : skinMode === 'translucent' ? 0.16 : 0,
      systemVisibility: {
        ...state.systemVisibility,
        integumentary: skinMode !== 'hidden',
      },
    })),

  setSkinOpacity: (skinOpacity) =>
    set((state) => ({
      skinOpacity,
      skinMode: skinOpacity <= 0.02 ? 'hidden' : skinOpacity >= 0.85 ? 'solid' : 'translucent',
      systemVisibility: {
        ...state.systemVisibility,
        integumentary: skinOpacity > 0.02,
      },
    })),

  toggleIsolate: (id) =>
    set((state) => {
      const target = id ?? state.selectedId;
      if (!target) return { isolatedId: null };
      const next = state.isolatedId === target ? null : target;
      return {
        isolatedId: next,
        selectedId: target,
        focusTrigger: state.focusTrigger + 1,
      };
    }),

  setExplodedAmount: (explodedAmount) => set({ explodedAmount }),

  triggerCameraPreset: (cameraPreset) =>
    set((state) => ({
      cameraPreset,
      cameraTrigger: state.cameraTrigger + 1,
    })),

  resetAll: () =>
    set((state) => ({
      selectedId: null,
      isolatedId: null,
      explodedAmount: 0,
      activeSystem: 'overview',
      systemVisibility: { ...DEFAULT_SYSTEM_VISIBILITY },
      skinMode: 'translucent',
      skinOpacity: 0.14,
      cameraPreset: 'reset',
      cameraTrigger: state.cameraTrigger + 1,
    })),

  setDetailDepth: (detailDepth) => set({ detailDepth }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setCompareSlot: (slot, id) =>
    set((state) => {
      const next: [string | null, string | null] = [...state.compareIds];
      next[slot] = id;
      return { compareIds: next };
    }),

  addToCompare: (id) =>
    set((state) => {
      const [a, b] = state.compareIds;
      if (a === id || b === id) {
        return { isCompareOpen: true };
      }
      if (!a) return { compareIds: [id, b], isCompareOpen: true };
      return { compareIds: [a, id], isCompareOpen: true };
    }),

  setCompareOpen: (isCompareOpen) => set({ isCompareOpen }),
  setAttributionOpen: (isAttributionOpen) => set({ isAttributionOpen }),
  setMobileSidebarOpen: (isMobileSidebarOpen) => set({ isMobileSidebarOpen }),
  setMobileInfoOpen: (isMobileInfoOpen) => set({ isMobileInfoOpen }),

  setLoadingProgress: (loadedCount, totalCount, isInitialReady, loadingMessage) =>
    set((state) => ({
      loadedCount,
      totalCount,
      isInitialReady,
      loadingMessage: loadingMessage ?? state.loadingMessage,
    })),

  setLearningModule: (activeLearningModuleId, activeLearningStepIndex = 0) =>
    set({ activeLearningModuleId, activeLearningStepIndex }),

  setLearningStepIndex: (activeLearningStepIndex) => set({ activeLearningStepIndex }),

  markLearningStepComplete: (moduleId, stepId) =>
    set((state) => {
      const prev = state.learningProgress[moduleId] ?? [];
      if (prev.includes(stepId)) return state;
      const next = { ...state.learningProgress, [moduleId]: [...prev, stepId] };
      saveLearningProgress(next);
      return { learningProgress: next };
    }),

  setQuizTargetStructureId: (quizTargetStructureId) => set({ quizTargetStructureId }),

  recordQuizAnswer: ({ selectedOption, picked3DMessage = null, isCorrect }) =>
    set((state) => ({
      quizSession: {
        ...state.quizSession,
        selectedOption,
        picked3DMessage,
        answeredCount: state.quizSession.answeredCount + 1,
        score: isCorrect ? state.quizSession.score + 1 : state.quizSession.score,
        streak: isCorrect ? state.quizSession.streak + 1 : 0,
      },
    })),

  nextQuizQuestion: (totalCount) =>
    set((state) => {
      const nextIdx = state.quizSession.currentIdx + 1;
      if (nextIdx >= totalCount) {
        return {
          quizSession: {
            ...state.quizSession,
            finished: true,
            selectedOption: null,
            picked3DMessage: null,
            returnToQuizPrompt: false,
          },
        };
      }
      return {
        quizSession: {
          ...state.quizSession,
          currentIdx: nextIdx,
          selectedOption: null,
          picked3DMessage: null,
          returnToQuizPrompt: false,
        },
      };
    }),

  resetQuizSession: (systemFilter, difficultyFilter) =>
    set((state) => ({
      quizSession: {
        systemFilter: systemFilter ?? state.quizSession.systemFilter,
        difficultyFilter: difficultyFilter ?? state.quizSession.difficultyFilter,
        currentIdx: 0,
        selectedOption: null,
        picked3DMessage: null,
        score: 0,
        answeredCount: 0,
        streak: 0,
        finished: false,
        returnToQuizPrompt: false,
      },
    })),

  setReturnToQuizPrompt: (open) =>
    set((state) => ({
      quizSession: {
        ...state.quizSession,
        returnToQuizPrompt: open,
      },
    })),
}));
