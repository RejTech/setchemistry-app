import type { ConditionKey } from '../types';
import { CONDITION_META, prettyFormula } from '../lib/chem';
import { SUBSTANCES } from '../data/substances';
import { cn } from '../lib/cn';
import { Formula } from './Formula';

export function SubstanceChip({
  formula,
  selected = false,
  disabled = false,
  showName = true,
  onClick,
}: {
  formula: string;
  selected?: boolean;
  disabled?: boolean;
  showName?: boolean;
  onClick?: () => void;
}) {
  const substance = SUBSTANCES[formula];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      title={`${substance?.name ?? formula} · ${prettyFormula(formula)}`}
      className={cn(
        'group inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-left transition',
        selected
          ? 'border-teal-600 bg-teal-50 text-teal-900 shadow-[inset_0_0_0_1px_rgba(21,127,109,0.18)]'
          : 'border-line bg-white text-ink hover:border-ink/25 hover:bg-[#faf8f3]',
        disabled && 'cursor-not-allowed opacity-40 hover:border-line hover:bg-white',
      )}
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full ring-2 ring-white"
        style={{ backgroundColor: substance?.color ?? '#8b999e' }}
      />
      <Formula formula={formula} className="text-[15px] leading-none" />
      {showName ? (
        <span className="hidden text-[11px] text-muted sm:inline">
          {substance?.name ?? ''}
        </span>
      ) : null}
      {selected ? (
        <span className="ml-0.5 text-[11px] font-semibold text-teal-700">✓</span>
      ) : null}
    </button>
  );
}

export function ConditionChip({
  condition,
  selected = false,
  disabled = false,
  onClick,
}: {
  condition: ConditionKey;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const meta = CONDITION_META[condition];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      title={meta.hint}
      className={cn(
        'inline-flex items-center rounded-full border px-3.5 py-2 text-xs font-medium transition',
        selected
          ? 'border-flame-500 bg-flame-50 text-flame-700'
          : 'border-line bg-white text-ink hover:border-ink/25 hover:bg-[#faf8f3]',
        disabled && 'cursor-not-allowed opacity-40',
      )}
    >
      {meta.label}
      {selected ? <span className="ml-1.5 text-[10px] font-semibold">✓</span> : null}
    </button>
  );
}
