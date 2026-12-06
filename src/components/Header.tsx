import { REACTIONS } from '../data/reactions';
import { formatPoints } from '../lib/chem';
import { cn } from '../lib/cn';
import { useGameStore } from '../store/gameStore';

function FlaskMark() {
  return (
    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-ink shadow-[0_6px_16px_-8px_rgba(31,35,32,0.6)]">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M9.2 3h5.6M10.5 3v6.2L5.6 18a2.3 2.3 0 0 0 2 3.4h8.8a2.3 2.3 0 0 0 2-3.4l-4.9-8.8V3"
          stroke="#fbfaf7"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.1 15.2h7.8l2.1 3.8a1.2 1.2 0 0 1-1 1.8H7a1.2 1.2 0 0 1-1-1.8l2.1-3.8Z"
          fill="#42a996"
        />
        <circle cx="10.4" cy="17.6" r="0.9" fill="#d6efe8" />
        <circle cx="13.6" cy="18.6" r="0.65" fill="#d6efe8" />
      </svg>
    </div>
  );
}

const modes = [
  { key: 'detective' as const, label: '方程式侦探', short: '侦探' },
  { key: 'lab' as const, label: '反应工坊', short: '工坊' },
  { key: 'curriculum' as const, label: '教材图鉴', short: '图鉴' },
];

export default function Header() {
  const mode = useGameStore((state) => state.mode);
  const setMode = useGameStore((state) => state.setMode);
  const score = useGameStore((state) => state.score);
  const streak = useGameStore((state) => state.streak);
  const mastered = useGameStore((state) => state.mastered);
  const resetProgress = useGameStore((state) => state.resetProgress);

  const handleReset = () => {
    if (window.confirm('确定要清空积分、连击与已掌握记录吗？')) {
      resetProgress();
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-6 gap-y-3 px-5 py-3.5 lg:px-8">
        <div className="flex items-center gap-3">
          <FlaskMark />
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <h1 className="text-[17px] font-semibold tracking-tight text-ink">
                反应实验室
              </h1>
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-teal-700">
                AI
              </span>
            </div>
            <p className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.2em] text-muted">
              Reaction Lab · Chemistry
            </p>
          </div>
        </div>

        <nav
          className="order-3 flex w-full rounded-full border border-line bg-white p-1 sm:order-none sm:ml-2 sm:w-auto"
          aria-label="模式切换"
        >
          {modes.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setMode(item.key)}
              aria-pressed={mode === item.key}
              className={cn(
                'flex-1 rounded-full px-4 py-2 text-xs font-medium transition sm:flex-none sm:px-5',
                mode === item.key
                  ? 'bg-ink text-paper shadow-sm'
                  : 'text-muted hover:text-ink',
              )}
            >
              <span className="sm:hidden">{item.short}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-4 rounded-full border border-line bg-white px-4 py-1.5">
            <div className="leading-none">
              <div className="text-[9px] font-medium uppercase tracking-[0.16em] text-muted">
                积分
              </div>
              <div className="mt-1 font-equation text-base tabular-nums text-ink">
                {formatPoints(score)}
              </div>
            </div>
            <span className="h-6 w-px bg-line" />
            <div className="leading-none">
              <div className="text-[9px] font-medium uppercase tracking-[0.16em] text-muted">
                连击
              </div>
              <div
                className={cn(
                  'mt-1 font-equation text-base tabular-nums',
                  streak > 0 ? 'text-flame-600' : 'text-ink',
                )}
              >
                {streak}×
              </div>
            </div>
            <span className="hidden h-6 w-px bg-line md:block" />
            <div className="hidden leading-none md:block">
              <div className="text-[9px] font-medium uppercase tracking-[0.16em] text-muted">
                已掌握
              </div>
              <div className="mt-1 font-equation text-base tabular-nums text-ink">
                {mastered.length}
                <span className="text-xs text-muted">/{REACTIONS.length}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="btn-ghost hidden lg:inline-flex"
            title="清空学习记录"
          >
            重置
          </button>
        </div>
      </div>
    </header>
  );
}
