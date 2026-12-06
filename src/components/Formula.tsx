import type { Reaction, Species } from '../types';
import { formulaSegments, reactionConditionText } from '../lib/chem';
import { cn } from '../lib/cn';

export function Formula({
  formula,
  className,
}: {
  formula: string;
  className?: string;
}) {
  return (
    <span className={cn('font-equation', className)}>
      {formulaSegments(formula).map((segment, index) =>
        segment.sub ? (
          <sub key={`${segment.text}-${index}`}>{segment.text}</sub>
        ) : (
          <span key={`${segment.text}-${index}`}>{segment.text}</span>
        ),
      )}
    </span>
  );
}

export function SpeciesToken({
  species,
  showCoefficient = true,
  className,
}: {
  species: Species;
  showCoefficient?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-baseline font-equation', className)}>
      {showCoefficient && species.coefficient !== 1 ? (
        <span className="mr-0.5">{species.coefficient}</span>
      ) : null}
      <Formula formula={species.formula} />
    </span>
  );
}

const sizeClasses = {
  sm: 'text-base gap-x-1.5',
  md: 'text-xl gap-x-2',
  lg: 'text-2xl gap-x-2.5 sm:text-[28px]',
};

export function EquationView({
  reaction,
  size = 'md',
  showConditions = true,
  className,
}: {
  reaction: Reaction;
  size?: 'sm' | 'md' | 'lg';
  showConditions?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-center font-equation text-ink',
        sizeClasses[size],
        className,
      )}
    >
      {reaction.reactants.map((species, index) => (
        <span key={`r-${species.formula}-${index}`} className="inline-flex items-center">
          {index > 0 ? <span className="mx-1.5 text-muted">+</span> : null}
          <SpeciesToken species={species} />
        </span>
      ))}

      <span className="mx-2.5 flex flex-col items-center self-center">
        {showConditions ? (
          <span className="mb-0.5 select-none whitespace-nowrap font-sans text-[9px] font-semibold tracking-[0.08em] text-teal-700">
            {reactionConditionText(reaction)}
          </span>
        ) : null}
        <svg width="62" height="10" viewBox="0 0 62 10" fill="none" aria-hidden="true">
          <path d="M1 5H55" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M54 1.4L60.4 5L54 8.6"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      {reaction.products.map((species, index) => (
        <span key={`p-${species.formula}-${index}`} className="inline-flex items-center">
          {index > 0 ? <span className="mx-1.5 text-muted">+</span> : null}
          <SpeciesToken species={species} />
        </span>
      ))}
    </div>
  );
}
