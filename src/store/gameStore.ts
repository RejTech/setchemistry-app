import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CoachMessage, Reaction } from '../types';

export type GameMode = 'detective' | 'lab';

let messageSeed = 0;
const nextId = () => `msg-${Date.now()}-${messageSeed++}`;

const introMessages: Record<GameMode, string> = {
  detective:
    '欢迎来到方程式侦探。我会给出反应现象，你来还原反应物、生成物和条件。需要线索时点「智能提示」。',
  lab: '这里是反应工坊。挑选反应物并设定条件，我会自动匹配方程式，并在实验观察窗里实时演示反应过程。',
};

interface GameStore {
  mode: GameMode;
  score: number;
  streak: number;
  bestStreak: number;
  mastered: string[];
  attempts: Record<string, number>;
  activeReactionId: string | null;
  stageRun: number;
  messages: CoachMessage[];
  setMode: (mode: GameMode) => void;
  revealReaction: (reaction: Reaction | null) => void;
  replay: () => void;
  award: (reactionId: string, points: number) => void;
  penalize: (reactionId: string, points: number) => void;
  pushCoach: (text: string, tone?: CoachMessage['tone']) => void;
  pushUser: (text: string) => void;
  resetProgress: () => void;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      mode: 'detective',
      score: 0,
      streak: 0,
      bestStreak: 0,
      mastered: [],
      attempts: {},
      activeReactionId: null,
      stageRun: 0,
      messages: [
        {
          id: nextId(),
          role: 'coach',
          tone: 'neutral',
          text: introMessages.detective,
        },
      ],

      setMode: (mode) => {
        if (get().mode === mode) return;
        set((state) => ({
          mode,
          messages: [
            ...state.messages,
            {
              id: nextId(),
              role: 'coach',
              tone: 'neutral',
              text: introMessages[mode],
            },
          ].slice(-40),
        }));
      },

      revealReaction: (reaction) =>
        set((state) => ({
          activeReactionId: reaction ? reaction.id : null,
          stageRun: state.stageRun + 1,
        })),

      replay: () => set((state) => ({ stageRun: state.stageRun + 1 })),

      award: (reactionId, points) =>
        set((state) => {
          const streak = state.streak + 1;
          return {
            score: state.score + points,
            streak,
            bestStreak: Math.max(state.bestStreak, streak),
            mastered: state.mastered.includes(reactionId)
              ? state.mastered
              : [...state.mastered, reactionId],
            attempts: {
              ...state.attempts,
              [reactionId]: (state.attempts[reactionId] ?? 0) + 1,
            },
          };
        }),

      penalize: (reactionId, points) =>
        set((state) => ({
          score: Math.max(0, state.score - points),
          streak: 0,
          attempts: {
            ...state.attempts,
            [reactionId]: (state.attempts[reactionId] ?? 0) + 1,
          },
        })),

      pushCoach: (text, tone = 'neutral') =>
        set((state) => ({
          messages: [
            ...state.messages,
            { id: nextId(), role: 'coach', text, tone },
          ].slice(-40),
        })),

      pushUser: (text) =>
        set((state) => ({
          messages: [...state.messages, { id: nextId(), role: 'user', text }].slice(-40),
        })),

      resetProgress: () =>
        set({
          score: 0,
          streak: 0,
          bestStreak: 0,
          mastered: [],
          attempts: {},
          activeReactionId: null,
          stageRun: 0,
          messages: [
            {
              id: nextId(),
              role: 'coach',
              tone: 'neutral',
              text: introMessages[get().mode],
            },
          ],
        }),
    }),
    {
      name: 'reaction-lab-progress-v1',
      version: 1,
      partialize: (state) => ({
        mode: state.mode,
        score: state.score,
        streak: state.streak,
        bestStreak: state.bestStreak,
        mastered: state.mastered,
        attempts: state.attempts,
      }),
    },
  ),
);
