import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Gender, Progress, UserInfo } from '../types/slides';

const INITIAL_USER: UserInfo = { firstName: '', lastName: '', gender: '' };

const INITIAL_PROGRESS: Progress = {
  currentSlideId: '',
  user: INITIAL_USER,
  visitedStates: {},
  filledFields: {},
  quizAnswers: {},
  puzzleStates: {},
  completedSlides: [],
  clickedHotspots: {},
};

interface CourseState extends Progress {
  hydrated: boolean;
  setCurrentSlide: (slideId: string) => void;
  setUserField: (field: keyof UserInfo, value: string) => void;
  setGender: (gender: Gender) => void;
  setField: (field: string, value: unknown) => void;
  visitState: (slideId: string, stateId: string) => void;
  setQuizAnswer: (quizId: string, answerIndex: number, correct: boolean) => void;
  clickHotspot: (slideId: string, hotspotId: string) => void;
  setPuzzlePlacement: (slideId: string, slotId: string, pieceId: string) => void;
  removePuzzlePlacement: (slideId: string, slotId: string) => void;
  setPuzzleSolved: (slideId: string, solved: boolean) => void;
  resetPuzzle: (slideId: string) => void;
  markCompleted: (slideId: string) => void;
  resetSlide: (slideId: string) => void;
  resetAll: () => void;
}

export const useCourseStore = create<CourseState>()(
  persist(
    (set) => ({
      ...INITIAL_PROGRESS,
      hydrated: false,

      setCurrentSlide: (slideId) =>
        set((state) => ({
          currentSlideId: slideId,
          completedSlides: state.completedSlides.includes(slideId)
            ? state.completedSlides
            : state.completedSlides,
        })),

      setUserField: (field, value) =>
        set((state) => ({
          user: { ...state.user, [field]: value },
        })),

      setGender: (gender) =>
        set((state) => ({
          user: { ...state.user, gender },
        })),

      setField: (field, value) =>
        set((state) => ({
          filledFields: { ...state.filledFields, [field]: value },
        })),

      visitState: (slideId, stateId) =>
        set((state) => {
          const current = state.visitedStates[slideId] ?? [];
          if (current.includes(stateId)) return {};
          return {
            visitedStates: {
              ...state.visitedStates,
              [slideId]: [...current, stateId],
            },
          };
        }),

      setQuizAnswer: (quizId, answerIndex, correct) =>
        set((state) => ({
          quizAnswers: {
            ...state.quizAnswers,
            [quizId]: { answerIndex, correct },
          },
        })),

      clickHotspot: (slideId, hotspotId) =>
        set((state) => {
          const current = state.clickedHotspots[slideId] ?? [];
          if (current.includes(hotspotId)) return {};
          return {
            clickedHotspots: {
              ...state.clickedHotspots,
              [slideId]: [...current, hotspotId],
            },
          };
        }),

      setPuzzlePlacement: (slideId, slotId, pieceId) =>
        set((state) => {
          const prev = state.puzzleStates[slideId] ?? { solved: false, placements: {} };
          const placements = { ...prev.placements };
          for (const [sId, pId] of Object.entries(placements)) {
            if (pId === pieceId && sId !== slotId) delete placements[sId];
          }
          placements[slotId] = pieceId;
          return {
            puzzleStates: {
              ...state.puzzleStates,
              [slideId]: { ...prev, placements },
            },
          };
        }),

      removePuzzlePlacement: (slideId, slotId) =>
        set((state) => {
          const prev = state.puzzleStates[slideId] ?? { solved: false, placements: {} };
          const placements = { ...prev.placements };
          delete placements[slotId];
          return {
            puzzleStates: {
              ...state.puzzleStates,
              [slideId]: { ...prev, placements },
            },
          };
        }),

      setPuzzleSolved: (slideId, solved) =>
        set((state) => {
          const prev = state.puzzleStates[slideId] ?? { solved: false, placements: {} };
          return {
            puzzleStates: {
              ...state.puzzleStates,
              [slideId]: { ...prev, solved },
            },
          };
        }),

      resetPuzzle: (slideId) =>
        set((state) => ({
          puzzleStates: {
            ...state.puzzleStates,
            [slideId]: { solved: false, placements: {} },
          },
        })),

      markCompleted: (slideId) =>
        set((state) => {
          if (state.completedSlides.includes(slideId)) return {};
          return { completedSlides: [...state.completedSlides, slideId] };
        }),

      resetSlide: (slideId) =>
        set((state) => {
          const visitedStates = { ...state.visitedStates };
          delete visitedStates[slideId];
          const puzzleStates = { ...state.puzzleStates };
          delete puzzleStates[slideId];
          const clickedHotspots = { ...state.clickedHotspots };
          delete clickedHotspots[slideId];
          return { visitedStates, puzzleStates, clickedHotspots };
        }),

      resetAll: () => set({ ...INITIAL_PROGRESS, hydrated: true }),
    }),
    {
      name: 'course-progress',
      version: 1,
      partialize: (state) => ({
        currentSlideId: state.currentSlideId,
        user: state.user,
        visitedStates: state.visitedStates,
        filledFields: state.filledFields,
        quizAnswers: state.quizAnswers,
        puzzleStates: state.puzzleStates,
        completedSlides: state.completedSlides,
        clickedHotspots: state.clickedHotspots,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);

export const hasSavedProgress = (): boolean => {
  try {
    const raw = localStorage.getItem('course-progress');
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { state?: Progress };
    return Boolean(parsed.state?.currentSlideId);
  } catch {
    return false;
  }
};
