import { create } from "zustand";
import { Flashcard, EvaluationResult } from "../types";

export type QuizStatus = "idle" | "uploaded" | "evaluating" | "evaluated" | "finished" | "error";

interface FlashcardState {
  // State
  flashcards: Flashcard[];
  currentIndex: number;
  userAttempt: string;
  isRecording: boolean;
  status: QuizStatus;
  evaluationResult: EvaluationResult | null;
  errorMessage: string | null;
  score: number;
  history: Record<string, { attempt: string; result: EvaluationResult }>;

  // Actions
  setFlashcards: (cards: Flashcard[]) => void;
  setUserAttempt: (attempt: string) => void;
  setRecordingState: (isRecording: boolean) => void;
  setEvaluationResult: (result: EvaluationResult) => void;
  setErrorMessage: (msg: string | null) => void;
  setStatus: (status: QuizStatus) => void;
  nextCard: () => void;
  prevCard: () => void;
  skipCard: () => void;
  resetQuiz: () => void;
}

export const useFlashcardStore = create<FlashcardState>((set, get) => ({
  // Initial State
  flashcards: [],
  currentIndex: 0,
  userAttempt: "",
  isRecording: false,
  status: "idle",
  evaluationResult: null,
  errorMessage: null,
  score: 0,
  history: {},

  // Actions
  setFlashcards: (cards) =>
    set({
      flashcards: cards,
      currentIndex: 0,
      userAttempt: "",
      status: cards.length > 0 ? "uploaded" : "idle",
      evaluationResult: null,
      errorMessage: null,
      score: 0,
      history: {},
    }),

  setUserAttempt: (attempt) => set({ userAttempt: attempt }),

  setRecordingState: (isRecording) => set({ isRecording }),

  setEvaluationResult: (result) => {
    const { flashcards, currentIndex, score, history, userAttempt } = get();
    const currentCard = flashcards[currentIndex];
    
    // Construct new history record
    const updatedHistory = {
      ...history,
      [currentCard.id]: {
        attempt: userAttempt,
        result: result,
      },
    };

    set({
      evaluationResult: result,
      status: "evaluated",
      score: result.is_correct ? score + 1 : score,
      history: updatedHistory,
    });
  },

  setErrorMessage: (msg) => set({ errorMessage: msg, status: msg ? "error" : "idle" }),

  setStatus: (status) => set({ status }),

  nextCard: () => {
    const { currentIndex, flashcards } = get();
    if (currentIndex < flashcards.length - 1) {
      set({
        currentIndex: currentIndex + 1,
        userAttempt: "",
        evaluationResult: null,
        status: "uploaded",
        errorMessage: null,
      });
    } else {
      set({
        status: "finished",
        evaluationResult: null,
      });
    }
  },

  prevCard: () => {
    const { currentIndex } = get();
    if (currentIndex > 0) {
      set({
        currentIndex: currentIndex - 1,
        userAttempt: "",
        evaluationResult: null,
        status: "uploaded",
        errorMessage: null,
      });
    }
  },

  skipCard: () => {
    const { currentIndex, flashcards, history, score } = get();
    const currentCard = flashcards[currentIndex];

    // Log skipped state in history with zero score
    const dummyResult: EvaluationResult = {
      is_correct: false,
      similarity_score: 0.0,
      matched_tokens: [],
    };

    const updatedHistory = {
      ...history,
      [currentCard.id]: {
        attempt: "[Skipped]",
        result: dummyResult,
      },
    };

    if (currentIndex < flashcards.length - 1) {
      set({
        currentIndex: currentIndex + 1,
        userAttempt: "",
        evaluationResult: null,
        status: "uploaded",
        errorMessage: null,
        history: updatedHistory,
      });
    } else {
      set({
        status: "finished",
        evaluationResult: null,
        history: updatedHistory,
      });
    }
  },

  resetQuiz: () =>
    set({
      flashcards: [],
      currentIndex: 0,
      userAttempt: "",
      isRecording: false,
      status: "idle",
      evaluationResult: null,
      errorMessage: null,
      score: 0,
      history: {},
    }),
}));
