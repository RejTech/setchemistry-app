import { useMemo, useState } from 'react';
import { CURRICULUM_EXTRA } from '../data/curriculum';
import { REACTIONS } from '../data/reactions';
import { reactionConditionText } from '../lib/chem';
import { parseSpeciesSide, splitEquation } from '../lib/equation';
import { cn } from '../lib/cn';
import type { Reaction } from '../types';
import { useGameStore } from '../store/gameStore';
import { EquationView, SpeciesToken } from './Formula';

interface GalleryItem {
  id: string;
  title: string;
  topic: string;
  condition: string;
  searchText: string;
  reaction?: Reaction;
  equation?: string;
  phenomena?: string;
  note?: string;
}

const TOPIC_ORDER = ['基础实验', '必修一', '有机化学', '必修一 · 拓展', '有机化学 · 拓展'];

function speciesSideText(reaction: Reaction, side: 'reactants' | 'products'): string {
  return reaction[side]
    .map((item) => `${item.coefficient !== 1 ? item.coefficient : ''}${item.formula}`)
    .join(' + ');
}

function RawEquation({ equation }: { equation: string }) {
  const [left, right] = splitEquation(equation);
  const reactants = parseSpeciesSide(left);
  const products = parseSpeciesSide(right);

  return (
    <div className="flex flex-wrap items-center justify-center font-equation text-[15px] leading-relaxed text-ink">
      {reactants.map((species, index) => (
        <span key={`raw-r-${species.formula}-${index}`} className="inline-flex items-center">
          {index > 0 ? <span className="mx-1.5 text-muted">+</span> : null}
          <SpeciesToken species={species} />
        </span>
      ))}
      <span className="mx-2 text-muted">→</span>
      {products.map((species, index) => (
        <span key={`raw-p-${species.formula}-${index}`} className="inline-flex items-center">
          {index > 0 ? <span className="mx-1.5 text-muted">+</span> : null}
          <SpeciesToken species={species} />
        </span>
      ))}
    </div>
  );
}

export default function CurriculumMode() {
  const revealReaction = useGameStore((state) => state.revealReaction);
  const pushCoach = useGameStore((state) => state.pushCoach);
  const activeReactionId = useGameStore((state) => state.activeReactionId);

  const [topic, setTopic] = useState('全部');
  const [keyword, setKeyword] = useState('');

  const items = useMemo<GalleryItem[]>(() => {
    const playable: GalleryItem[] = REACTIONS.map((reaction) => {
      const left = speciesSideText(reaction, 'reactants');
      const right = speciesSideText(reaction, 'products');
      return {
        id: reaction.id,
        title: reaction.name,
        topic: reaction.topic ?? '基础实验',
        condition: reactionConditionText(reaction),
        searchText: `${reaction.name} ${left} ${right} ${reaction.phenomena} ${reaction.note ?? ''} ${reactionConditionText(reaction)}`,
        reaction,
        equation: `${left} -> ${right}`,
        phenomena: reaction.phenomena,
        note: reaction.note,
      };
    });

    const extra: GalleryItem[] = CURRICULUM_EXTRA.map((entry) => ({
      id: entry.id,
      title: entry.title,
      topic: entry.topic,
      condition: entry.condition ?? '常温',
      searchText: `${entry.title} ${entry.equation} ${entry.condition ?? ''} ${entry.note ?? ''}`,
      equation: entry.equation,
      note: entry.note,
    }));

    return [...playable, ...extra];
  }, []);

  const topics = useMemo(() => {
    const present = new Set(items.map((item) => item.topic));
    const ordered = TOPIC_ORDER.filter((item) => present.has(item));
    const rest = [...present].filter((item) => !TOPIC_ORDER.includes(item)).sort();
    return ['全部', ...ordered, ...rest];
  }, [items]);

  const visible = useMemo(() => {
    const query = keyword.trim().toLowerCase();
    return items.filter((item) => {
      if (topic !== '全部' && item.topic !== topic) return false;
      if (!query) return true;
      return item.searchText.toLowerCase().includes(query);
    });
  }, [items, keyword, topic]);

  const handleDemo = (reaction: Reaction) => {
    revealReaction(reaction);
    pushCoach(`正在观察窗演示：${reaction.name}。${reaction.phenomena}`, 'neutral');
  };

  return (
    <div className="space-y-5">
      <section className="card card-pad animate-rise">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-[540px]">
            <div className="eyebrow">教材图鉴 · 方程式总览</div>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-ink">
              必修一无机 + 高中重要有机反应
            </h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              收录教材与常见资料中的方程式，按主题检索；可演示的反应可直接在右侧观察窗播放。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="tag">图鉴 {items.length} 条</span>
            <span className="tag border-teal-200 bg-teal-50 text-teal-700">
              可演示 {REACTIONS.length} 条
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4">
          <label className="relative block">
            <span className="sr-only">搜索方程式</span>
            <input
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="搜索物质、反应名称或条件，例如：乙烯、浓硫酸、Fe"
              className="w-full rounded-full border border-line bg-[#faf8f3] px-4 py-2.5 text-xs text-ink outline-none transition placeholder:text-muted/70 focus:border-teal-400 focus:bg-white"
            />
            {keyword ? (
              <button
                type="button"
                onClick={() => setKeyword('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-[10px] text-muted transition hover:bg-[#f1eee7] hover:text-ink"
              >
                清除
              </button>
            ) : null}
          </label>

          <div className="flex flex-wrap gap-1.5">
            {topics.map((item) => {
              const count =
                item === '全部'
                  ? items.length
                  : items.filter((entry) => entry.topic === item).length;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTopic(item)}
                  aria-pressed={topic === item}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-[10px] font-medium transition',
                    topic === item
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line bg-white text-muted hover:text-ink',
                  )}
                >
                  {item}
                  <span className={cn('ml-1', topic === item ? 'text-paper/60' : 'text-muted/60')}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {visible.length === 0 ? (
        <section className="card card-pad text-center">
          <p className="text-sm text-ink">没有找到匹配的方程式</p>
          <p className="mt-1 text-[11px] text-muted">换一个关键词，或切换到「全部」主题看看。</p>
        </section>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((item, index) => {
            const playing = item.reaction && item.reaction.id === activeReactionId;
            return (
              <article
                key={item.id}
                className={cn(
                  'card animate-rise flex flex-col p-4 transition',
                  playing ? 'border-teal-300 ring-1 ring-teal-200' : '',
                )}
                style={{ animationDelay: `${Math.min(index, 12) * 22}ms` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
                      {item.topic}
                    </div>
                    <h3 className="mt-0.5 text-[13px] font-semibold leading-snug text-ink">
                      {item.title}
                    </h3>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2 py-0.5 text-[9px] font-semibold',
                      item.reaction
                        ? 'bg-teal-50 text-teal-700'
                        : 'bg-[#f3f0e8] text-muted',
                    )}
                  >
                    {item.reaction ? '可演示' : '图鉴收录'}
                  </span>
                </div>

                <div className="mt-3 rounded-xl border border-line/80 bg-[#fdfcf9] px-3 py-3">
                  {item.reaction ? (
                    <EquationView reaction={item.reaction} size="sm" showConditions={false} />
                  ) : (
                    <RawEquation equation={item.equation ?? ''} />
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px] text-muted">
                  <span className="rounded-full border border-line bg-white px-2 py-0.5 font-medium text-ink">
                    {item.condition}
                  </span>
                  {item.note ? <span className="leading-relaxed">{item.note}</span> : null}
                </div>

                {item.reaction && item.phenomena ? (
                  <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-muted">
                    {item.phenomena}
                  </p>
                ) : null}

                <div className="mt-auto flex items-center justify-end pt-3">
                  {item.reaction ? (
                    <button
                      type="button"
                      onClick={() => handleDemo(item.reaction as Reaction)}
                      className={cn(
                        'rounded-full border px-3.5 py-1.5 text-[10px] font-medium transition',
                        playing
                          ? 'border-teal-500 bg-teal-50 text-teal-800'
                          : 'border-line bg-white text-ink hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800',
                      )}
                    >
                      {playing ? '正在演示' : '在观察窗演示'}
                    </button>
                  ) : (
                    <span className="text-[10px] text-muted/70">进阶方程式 · 暂不支持动画</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
