import { useMemo, useState } from 'react';
import { CONDITION_META, checkDetective, difficultyLabel } from '../lib/chem';
import { createDetectiveRound, hintsForDetective } from '../lib/ai';
import type { ConditionKey, DetectiveCheck, DetectiveRound } from '../types';
import { useGameStore } from '../store/gameStore';
import { cn } from '../lib/cn';
import { ConditionChip, SubstanceChip } from './Chips';
import { EquationView } from './Formula';

function StatusTag({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold',
        ok ? 'bg-teal-50 text-teal-700' : 'bg-flame-50 text-flame-700',
      )}
    >
      {ok ? '✓' : '·'} {label}
    </span>
  );
}

function Slots({
  formulas,
  limit,
  onRemove,
}: {
  formulas: string[];
  limit: number;
  onRemove: (formula: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {Array.from({ length: limit }).map((_, index) => {
        const formula = formulas[index];
        if (formula) {
          return (
            <SubstanceChip
              key={`${formula}-${index}`}
              formula={formula}
              selected
              showName={false}
              onClick={() => onRemove(formula)}
            />
          );
        }
        return (
          <div
            key={`empty-${index}`}
            className="inline-flex items-center rounded-full border border-dashed border-line px-4 py-2 text-[11px] text-muted/60"
          >
            未选择
          </div>
        );
      })}
    </div>
  );
}

export default function DetectiveMode() {
  const mastered = useGameStore((state) => state.mastered);
  const attempts = useGameStore((state) => state.attempts);
  const streak = useGameStore((state) => state.streak);
  const award = useGameStore((state) => state.award);
  const penalize = useGameStore((state) => state.penalize);
  const pushCoach = useGameStore((state) => state.pushCoach);
  const revealReaction = useGameStore((state) => state.revealReaction);

  const [round, setRound] = useState<DetectiveRound>(() =>
    createDetectiveRound({ mastered, attempts, streak }),
  );
  const [roundNo, setRoundNo] = useState(1);
  const [selectedReactants, setSelectedReactants] = useState<string[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [selectedConditions, setSelectedConditions] = useState<ConditionKey[]>([]);
  const [validation, setValidation] = useState<DetectiveCheck | null>(null);
  const [solved, setSolved] = useState(false);
  const [tries, setTries] = useState(0);
  const [hintIndex, setHintIndex] = useState(0);
  const [earned, setEarned] = useState(0);

  const reaction = round.reaction;
  const reactantLimit = reaction.reactants.length;
  const productLimit = reaction.products.length;

  const canCheck = useMemo(
    () =>
      selectedReactants.length > 0 &&
      selectedProducts.length > 0 &&
      selectedConditions.length > 0,
    [selectedReactants, selectedProducts, selectedConditions],
  );

  const toggleReactant = (formula: string) => {
    if (solved) return;
    setSelectedReactants((previous) => {
      if (previous.includes(formula)) return previous.filter((item) => item !== formula);
      if (previous.length >= reactantLimit) return previous;
      return [...previous, formula];
    });
    setValidation(null);
    setHintIndex(0);
  };

  const toggleProduct = (formula: string) => {
    if (solved) return;
    setSelectedProducts((previous) => {
      if (previous.includes(formula)) return previous.filter((item) => item !== formula);
      if (previous.length >= productLimit) return previous;
      return [...previous, formula];
    });
    setValidation(null);
    setHintIndex(0);
  };

  const toggleCondition = (condition: ConditionKey) => {
    if (solved) return;
    setSelectedConditions((previous) => {
      if (previous.includes(condition)) return previous.filter((item) => item !== condition);
      if (condition === '催化剂') {
        return previous.length >= 2 ? previous : [...previous, condition];
      }
      const catalyst = previous.filter((item) => item === '催化剂');
      return [...catalyst, condition];
    });
    setValidation(null);
    setHintIndex(0);
  };

  const clearAll = () => {
    if (solved) return;
    setSelectedReactants([]);
    setSelectedProducts([]);
    setSelectedConditions([]);
    setValidation(null);
    setHintIndex(0);
  };

  const check = () => {
    if (solved || !canCheck) return;
    const result = checkDetective(
      reaction,
      selectedReactants,
      selectedProducts,
      selectedConditions,
    );
    setValidation(result);

    if (result.all) {
      const state = useGameStore.getState();
      const points = Math.max(
        30,
        100 + reaction.difficulty * 15 + state.streak * 10 - tries * 12,
      );
      setSolved(true);
      setEarned(points);
      award(reaction.id, points);
      revealReaction(reaction);
      pushCoach(
        `方程式还原成功！${reaction.name}，现象是：${reaction.phenomena} 本次获得 ${points} 分。`,
        'good',
      );
      return;
    }

    setTries((value) => value + 1);
    penalize(reaction.id, 4);
    const hints = hintsForDetective(
      reaction,
      selectedReactants,
      selectedProducts,
      selectedConditions,
    );
    pushCoach(hints[0]?.text ?? '再仔细看看现象描述。', hints[0]?.tone ?? 'warn');
  };

  const askHint = () => {
    if (solved) return;
    const hints = hintsForDetective(
      reaction,
      selectedReactants,
      selectedProducts,
      selectedConditions,
    );
    const hint = hints[hintIndex % hints.length];
    pushCoach(`提示：${hint.text}`, hint.tone);
    setHintIndex((value) => value + 1);
  };

  const nextRound = () => {
    const state = useGameStore.getState();
    const next = createDetectiveRound({
      excludeId: reaction.id,
      mastered: state.mastered,
      attempts: state.attempts,
      streak: state.streak,
    });
    setRound(next);
    setSelectedReactants([]);
    setSelectedProducts([]);
    setSelectedConditions([]);
    setValidation(null);
    setSolved(false);
    setTries(0);
    setHintIndex(0);
    setEarned(0);
    setRoundNo((value) => value + 1);
    revealReaction(null);
    pushCoach('新任务已生成。先读现象，再决定反应物、条件和生成物。', 'neutral');
  };

  const reactantDisabled = (formula: string) =>
    !solved &&
    !selectedReactants.includes(formula) &&
    selectedReactants.length >= reactantLimit;
  const productDisabled = (formula: string) =>
    !solved &&
    !selectedProducts.includes(formula) &&
    selectedProducts.length >= productLimit;

  return (
    <div className="space-y-5">
      <section className="card card-pad animate-rise">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="eyebrow">
              任务 {String(roundNo).padStart(2, '0')} · {difficultyLabel(reaction.difficulty)}
            </div>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-ink">
              根据现象，还原化学方程式
            </h2>
            <p className="mt-1 text-[11px] text-muted">
              找出反应物、生成物与反应条件。答错会扣分，但不会揭晓答案。
            </p>
          </div>
          <span className="tag border-teal-200 bg-teal-50 text-teal-700">
            方程式侦探
          </span>
        </div>

        <div className="mt-4 rounded-2xl border border-line bg-[#faf7f0] p-4">
          <div className="flex items-center gap-2">
            <span className="eyebrow text-flame-700">实验现象</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <p className="mt-2 text-[13px] leading-6 text-ink/90">{reaction.phenomena}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <span className="tag bg-white">{reaction.type}</span>
            <span className="tag bg-white">{reaction.energy}反应</span>
            <span className="tag bg-white">难度 {difficultyLabel(reaction.difficulty)}</span>
          </div>
        </div>
      </section>

      <section className="card animate-rise" style={{ animationDelay: '60ms' }}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <div className="eyebrow">组装台</div>
            <div className="text-[13px] font-semibold text-ink">补齐方程式的三个部分</div>
          </div>
          <button type="button" onClick={clearAll} disabled={solved} className="btn-ghost">
            清空选择
          </button>
        </div>

        <div className="space-y-6 p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-ink text-[9px] font-semibold text-paper">
                  1
                </span>
                <span className="text-[12px] font-semibold text-ink">反应物</span>
                <span className="text-[10px] text-muted">选择 {reactantLimit} 种</span>
              </div>
              {validation ? (
                <StatusTag ok={validation.reactants.correct} label="反应物" />
              ) : null}
            </div>
            <div className="mt-2.5">
              <Slots formulas={selectedReactants} limit={reactantLimit} onRemove={toggleReactant} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {round.reactantOptions.map((formula) => (
                <SubstanceChip
                  key={formula}
                  formula={formula}
                  selected={selectedReactants.includes(formula)}
                  disabled={reactantDisabled(formula)}
                  onClick={() => toggleReactant(formula)}
                />
              ))}
            </div>
          </div>

          <div className="h-px bg-line" />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-flame-500 text-[9px] font-semibold text-white">
                  2
                </span>
                <span className="text-[12px] font-semibold text-ink">反应条件</span>
                <span className="text-[10px] text-muted">可多选，注意催化剂</span>
              </div>
              {validation ? (
                <StatusTag ok={validation.conditions.correct} label="条件" />
              ) : null}
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {selectedConditions.length === 0 ? (
                <div className="inline-flex items-center rounded-full border border-dashed border-line px-4 py-2 text-[11px] text-muted/60">
                  尚未选择条件
                </div>
              ) : (
                selectedConditions.map((condition) => (
                  <ConditionChip
                    key={condition}
                    condition={condition}
                    selected
                    onClick={() => toggleCondition(condition)}
                  />
                ))
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {round.conditionOptions.map((condition) => (
                <ConditionChip
                  key={condition}
                  condition={condition}
                  selected={selectedConditions.includes(condition)}
                  disabled={solved}
                  onClick={() => toggleCondition(condition)}
                />
              ))}
            </div>
            {selectedConditions.length > 0 ? (
              <p className="mt-2 text-[10px] leading-relaxed text-muted">
                {selectedConditions.map((condition) => CONDITION_META[condition].hint).join(' ')}
              </p>
            ) : null}
          </div>

          <div className="h-px bg-line" />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-teal-600 text-[9px] font-semibold text-white">
                  3
                </span>
                <span className="text-[12px] font-semibold text-ink">生成物</span>
                <span className="text-[10px] text-muted">选择 {productLimit} 种</span>
              </div>
              {validation ? (
                <StatusTag ok={validation.products.correct} label="生成物" />
              ) : null}
            </div>
            <div className="mt-2.5">
              <Slots formulas={selectedProducts} limit={productLimit} onRemove={toggleProduct} />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {round.productOptions.map((formula) => (
                <SubstanceChip
                  key={formula}
                  formula={formula}
                  selected={selectedProducts.includes(formula)}
                  disabled={productDisabled(formula)}
                  onClick={() => toggleProduct(formula)}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#fdfcf9] px-5 py-4">
          <div className="text-[10px] leading-relaxed text-muted">
            {validation && !solved
              ? `还需修正：${[
                  !validation.reactants.correct ? '反应物' : null,
                  !validation.conditions.correct ? '条件' : null,
                  !validation.products.correct ? '生成物' : null,
                ]
                  .filter(Boolean)
                  .join('、')}${tries > 0 ? ` · 已尝试 ${tries} 次` : ''}`
              : solved
                ? `本题得分 +${earned}`
                : '根据现象判断，答案以实验事实为准'}
          </div>
          <div className="flex items-center gap-2">
            {solved ? (
              <button type="button" onClick={nextRound} className="btn-primary">
                下一题
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M5 12h13M12 5l7 7-7 7"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            ) : (
              <>
                <button type="button" onClick={askHint} className="btn-secondary">
                  智能提示
                </button>
                <button
                  type="button"
                  onClick={check}
                  disabled={!canCheck}
                  className="btn-primary"
                >
                  验证方程式
                </button>
              </>
            )}
          </div>
        </div>

        {solved ? (
          <div className="border-t border-teal-100 bg-teal-50/60 px-5 py-4">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-teal-800">
              <span>✓</span> 还原成功
              <span className="ml-auto font-equation text-[13px]">
                +{earned} 分
              </span>
            </div>
            <div className="mt-2 rounded-xl bg-white/80 px-3 py-2">
              <EquationView reaction={reaction} size="sm" showConditions />
            </div>
            {reaction.note ? (
              <p className="mt-2 text-[10px] leading-relaxed text-teal-800/80">
                实验提醒：{reaction.note}
              </p>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
}
