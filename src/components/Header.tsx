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

  return (
    <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper/95 shadow-[0_-10px_30px_-24px_rgba(31,35,32,0.65)] backdrop-blur">
      <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3 px-4 py-3 lg:px-8">
        <div className="flex shrink-0 items-center gap-2.5">
          <FlaskMark />
          <div className="hidden leading-tight sm:block">
            <div className="flex items-center gap-2">
              <h1 className="text-[15px] font-semibold tracking-tight text-ink">反应实验室</h1>
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-teal-700">
                AI
              </span>
            </div>
            <p className="mt-0.5 text-[8px] font-medium uppercase tracking-[0.18em] text-muted">
              Reaction Lab · Chemistry
            </p>
          </div>
        </div>

        <nav className="flex min-w-0 flex-1 justify-end" aria-label="模式切换">
          <div className="flex w-full max-w-md rounded-full border border-line bg-white p-1">
            {modes.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setMode(item.key)}
                aria-pressed={mode === item.key}
                className={cn(
                  'min-w-0 flex-1 rounded-full px-3 py-2 text-xs font-medium transition sm:px-5',
                  mode === item.key
                    ? 'bg-ink text-paper shadow-sm'
                    : 'text-muted hover:text-ink',
                )}
              >
                <span className="sm:hidden">{item.short}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>
        </nav>
      </div>
    </footer>
  );
}
