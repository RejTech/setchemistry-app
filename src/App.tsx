import { useEffect } from 'react';
import CoachPanel from './components/CoachPanel';
import CurriculumMode from './components/CurriculumMode';
import DetectiveMode from './components/DetectiveMode';
import Header from './components/Header';
import LabMode from './components/LabMode';
import ReactionStage from './components/ReactionStage';
import { MODE_INTROS, useGameStore } from './store/gameStore';

export default function App() {
  const mode = useGameStore((state) => state.mode);
  const revealReaction = useGameStore((state) => state.revealReaction);
  const pushCoach = useGameStore((state) => state.pushCoach);

  useEffect(() => {
    revealReaction(null);
    if (useGameStore.getState().messages.length === 0) {
      pushCoach(MODE_INTROS[mode], 'neutral');
    }
  }, [mode, revealReaction, pushCoach]);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto grid max-w-[1500px] gap-5 px-5 pb-10 pt-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(360px,0.92fr)] lg:gap-6 lg:px-8 lg:pt-7">
        <div className="min-w-0">
          {mode === 'detective' ? (
            <DetectiveMode />
          ) : mode === 'lab' ? (
            <LabMode />
          ) : (
            <CurriculumMode />
          )}
        </div>
        <aside className="min-w-0 space-y-5">
          <ReactionStage />
          <CoachPanel />
        </aside>
      </main>
      <footer className="border-t border-line/80 pb-7 pt-5">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2 px-5 text-[10px] text-muted lg:px-8">
          <span>反应实验室 · Electron 桌面端 · 本地知识推理，无需联网</span>
          <span className="font-equation tracking-wide">
            2H₂ + O₂ —点燃→ 2H₂O
          </span>
        </div>
      </footer>
    </div>
  );
}
