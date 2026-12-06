import { useMemo, useState } from 'react';
import { REACTIONS } from '../data/reactions';
import { SUBSTANCES } from '../data/substances';
import {
  CATEGORY_ORDER,
  CONDITION_OPTIONS,
  LAB_REACTANTS,
  matchReaction,
  primaryCondition,
} from '../lib/chem';
import { labFeedback } from '../lib/ai';
import type { ConditionKey, MatchResult, SubstanceCategory } from '../types';
import { useGameStore } from '../store/gameStore';
import { cn } from '../lib/cn';
import { ConditionChip, SubstanceChip } from './Chips';
import { EquationView } from './Formula';

type Filter = '全部' | SubstanceCategory;

const PRIMARY = CONDITION_OPTIONS.filter((item) => item !== '催化剂');
const FILTERS: Filter[] = ['全部', ...CATEGORY_ORDER];

export default function LabMode() {
  const award = useGameStore((state) => state.award);
  const pushCoach = useGameStore((state) => state.pushCoach);
  const revealReaction = useGameStore((state) => state.revealReaction);
  const mastered = useGameStore((state) => state.mastered);

  const [selected, setSelected] = useState<string[]>([]);
  const [primary, setPrimary] = useState<ConditionKey>('常温');
  const [catalyst, setCatalyst] = useState(false);
  const [filter, setFilter] = useState<Filter>('全部');
  const [result, setResult] = useState<MatchResult | null>(null);
  const [earned, setEarned] = useState(0);

  const conditions = useMemo<ConditionKey[]>(
    () => (catalyst ? [primary, '催化剂'] : [primary]),
    [primary, catalyst],
  );

  const visibleReactants = useMemo(
    () =>
      LAB_REACTANTS.filter(
        (formula) => filter === '全部' || SUBSTANCES[formula]?.category === filter,
      ),
    [filter],
  );

  const toggleReactant = (formula: string) => {
    setSelected((previous) =>
      previous.includes(formula)
        ? previous.filter((item) => item !== formula)
        : [...previous, formula],
    );
    setResult(null);
  };

  const choosePrimary = (condition: ConditionKey) => {
    setPrimary(condition);
    setResult(null);
  };

  const toggleCatalyst = () => {
    setCatalyst((value) => !value);
    setResult(null);
  };

  const clearAll = () => {
    setSelected([]);
    setPrimary('常温');
    setCatalyst(false);
    setResult(null);
    setEarned(0);
  };

  const start = () => {
    if (selected.length === 0) {
      pushCoach('先从反应物库里选择至少一种物质，再设定反应条件。', 'warn');
      return;
    }
    const match = matchReaction(selected, conditions);
    setResult(match);
    if (match.status === 'match' && match.reaction) {
      const points = Math.max(
        40,
        80 + match.reaction.difficulty * 10 + useGameStore.getState().streak * 5,
      );
      setEarned(points);
      award(match.reaction.id, points);
      revealReaction(match.reaction);
      pushCoach(
        `匹配成功：${match.reaction.name}。${match.reaction.phenomena} 获得 ${points} 分。`,
        'good',
      );
    } else {
      revealReaction(null);
      const feedback = labFeedback(match);
      pushCoach(feedback.text, feedback.tone);
    }
  };

  const nextExperiment = () => {
    setSelected([]);
    setPrimary('常温');
    setCatalyst(false);
    setResult(null);
    setEarned(0);
  };

  return (
    <div className="space-y-5">
      <section className="card card-pad animate-rise">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="eyebrow">反应工坊 · 自动匹配</div>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-ink">
              调配反应物与条件，观察生成物
            </h2>
            <p className="mt-1 text-[11px] text-muted">
              从反应物库中自由组合，设定温度或能量条件，系统会匹配方程式并实时演示。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="tag">反应库 {REACTIONS.length} 条</span>
            <span className="tag border-teal-200 bg-teal-50 text-teal-700">
              已解锁 {mastered.length}
            </span>
          </div>
        </div>
      </section>

      <section className="card animate-rise" style={{ animationDelay: '60ms' }}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <div className="eyebrow">第 1 步</div>
            <div className="text-[13px] font-semibold text-ink">选择反应物</div>
          </div>
          <div className="text-[10px] text-muted">
            已选 <span className="font-equation text-ink">{selected.length}</span> 种
          </div>
        </div>

        <div className="p-5">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-[10px] font-medium transition',
                  filter === item
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-white text-muted hover:text-ink',
                )}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-3 max-h-[236px] overflow-y-auto pr-1">
            <div className="flex flex-wrap gap-1.5">
              {visibleReactants.map((formula) => (
                <SubstanceChip
                  key={formula}
                  formula={formula}
                  selected={selected.includes(formula)}
                  onClick={() => toggleReactant(formula)}
                />
              ))}
            </div>
          </div>

          {selected.length > 0 ? (
            <div className="mt-4 rounded-2xl border border-line bg-[#faf7f0] p-3">
              <div className="eyebrow text-teal-700">已投放</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {selected.map((formula) => (
                  <SubstanceChip
                    key={`selected-${formula}`}
                    formula={formula}
                    selected
                    showName={false}
                    onClick={() => toggleReactant(formula)}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-line px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow">第 2 步</div>
              <div className="text-[13px] font-semibold text-ink">设定反应条件</div>
            </div>
            <span className="text-[10px] text-muted">能量条件单选 · 催化剂可叠加</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {PRIMARY.map((condition) => (
              <ConditionChip
                key={condition}
                condition={condition}
                selected={primary === condition}
                onClick={() => choosePrimary(condition)}
              />
            ))}
            <button
              type="button"
              onClick={toggleCatalyst}
              aria-pressed={catalyst}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition',
                catalyst
                  ? 'border-teal-500 bg-teal-50 text-teal-800'
                  : 'border-line bg-white text-ink hover:border-ink/25 hover:bg-[#faf8f3]',
              )}
            >
              催化剂 MnO₂
              {catalyst ? <span className="text-[10px] font-semibold">✓</span> : null}
            </button>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-muted">
            当前条件：{primary}
            {catalyst ? ' + 催化剂 MnO₂' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-[#fdfcf9] px-5 py-4">
          <div className="text-[10px] leading-relaxed text-muted">
            {selected.length === 0
              ? '先选择反应物，再开始反应'
              : conditions.some((item) => item === '催化剂')
                ? '系统会同时校验能量条件与催化剂'
                : '系统会自动匹配反应库中的方程式'}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearAll}
              disabled={selected.length === 0 && !result}
              className="btn-secondary"
            >
              清空
            </button>
            <button
              type="button"
              onClick={start}
              disabled={selected.length === 0 || result?.status === 'match'}
              className="btn-primary"
            >
              开始反应
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 12h12M12 6v12"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {result ? (
          result.status === 'match' && result.reaction ? (
            <div className="border-t border-teal-100 bg-teal-50/60 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-teal-800">
                <span>✓ 匹配成功 · {result.reaction.name}</span>
                <span className="ml-auto font-equation">+{earned} 分</span>
              </div>
              <div className="mt-3 rounded-xl bg-white px-3 py-3">
                <EquationView reaction={result.reaction} size="sm" showConditions />
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-teal-900/80">
                {result.reaction.phenomena}
              </p>
              {result.reaction.note ? (
                <p className="mt-1.5 text-[10px] leading-relaxed text-teal-800/70">
                  实验提醒：{result.reaction.note}
                </p>
              ) : null}
              <button
                type="button"
                onClick={nextExperiment}
                className="mt-3 rounded-full border border-teal-300 bg-white px-4 py-2 text-[11px] font-medium text-teal-800 transition hover:bg-teal-50"
              >
                再试一组
              </button>
            </div>
          ) : (
            <div className="border-t border-flame-100 bg-flame-50/50 px-5 py-4">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-flame-800">
                <span>未匹配到反应</span>
                <span className="ml-auto text-[10px] font-normal text-flame-700/80">
                  调整反应物或条件再试
                </span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-flame-900/80">
                {labFeedback(result).text}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="tag bg-white">
                  {conditions.map((item) => (item === '催化剂' ? 'MnO₂' : item)).join(' + ')}
                </span>
                <span className="tag bg-white">
                  反应物 {selected.length} 种
                </span>
              </div>
            </div>
          )
        ) : (
          <div className="border-t border-line px-5 py-4">
            <p className="text-[10px] leading-relaxed text-muted">
              提示：很多反应需要特定条件，例如燃烧需要「点燃」，实验室制氧气常需要「加热」。
              匹配成功后，右侧观察窗会实时演示反应过程。
            </p>
          </div>
        )}
      </section>

      <section className="card animate-rise px-5 py-4" style={{ animationDelay: '120ms' }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="eyebrow">已解锁反应</div>
            <div className="text-[12px] font-medium text-ink">
              每成功匹配一次，就会记录到知识覆盖中
            </div>
          </div>
          <span className="font-equation text-xl text-teal-700">
            {mastered.length}
            <span className="text-xs text-muted">/{REACTIONS.length}</span>
          </span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#f1eee7]">
          <div
            className="h-full rounded-full bg-teal-500 transition-all duration-500"
            style={{ width: `${(mastered.length / REACTIONS.length) * 100}%` }}
          />
        </div>
        {mastered.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {mastered.slice(-6).map((id) => {
              const reaction = REACTIONS.find((item) => item.id === id);
              return reaction ? (
                <span key={id} className="tag bg-white">
                  {reaction.name}
                  {primaryCondition(reaction) === '常温' ? '' : ` · ${primaryCondition(reaction)}`}
                </span>
              ) : null;
            })}
          </div>
        ) : (
          <p className="mt-2 text-[10px] text-muted">
            还没有解锁记录。试着从「锌 + 稀硫酸 + 常温」或「铁 + 硫酸铜 + 常温」开始。
          </p>
        )}
      </section>
    </div>
  );
}
