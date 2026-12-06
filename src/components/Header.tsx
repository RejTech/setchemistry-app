import { cn } from '../lib/cn';
import { useGameStore } from '../store/gameStore';

const setLogoUrl = new URL('../../SETLogo.svg', import.meta.url).href;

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
          <div className="grid h-11 w-9 place-items-center overflow-hidden rounded-xl border border-line bg-white">
            <img
              src={setLogoUrl}
              alt="SET 迅教科技"
              className="h-10 w-8 object-contain p-0.5 text-ink"
            />
          </div>
          <div className="hidden leading-tight sm:block">
            <div className="text-[8px] font-semibold uppercase tracking-[0.16em] text-teal-700">
              SET · 迅教科技
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <h1 className="text-[15px] font-semibold tracking-tight text-ink">反应实验室</h1>
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[9px] font-semibold tracking-[0.12em] text-teal-700">
                AI
              </span>
            </div>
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
