import { REACTIONS } from '../data/reactions';
import { SUBSTANCES, SUBSTANCE_LIST } from '../data/substances';
import type {
  ConditionKey,
  DetectiveCheck,
  MatchResult,
  Reaction,
  Species,
  SubstanceCategory,
} from '../types';

const SUBSCRIPT: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

export const PRIMARY_CONDITIONS: ConditionKey[] = [
  '常温',
  '点燃',
  '加热',
  '高温',
  '通电',
  '光照',
];

export const CONDITION_OPTIONS: ConditionKey[] = [...PRIMARY_CONDITIONS, '催化剂'];

export const CONDITION_META: Record<
  ConditionKey,
  { label: string; short: string; hint: string }
> = {
  常温: {
    label: '常温',
    short: '常温',
    hint: '反应在常温下即可发生，不需要额外加热。',
  },
  点燃: {
    label: '点燃',
    short: '点燃',
    hint: '反应需要先被引燃，通常伴随发光、放热。',
  },
  加热: {
    label: '加热',
    short: '加热',
    hint: '反应需要持续加热才能进行。',
  },
  高温: {
    label: '高温',
    short: '高温',
    hint: '反应需要的温度比普通加热更高，常使用酒精喷灯。',
  },
  通电: {
    label: '通电',
    short: '通电',
    hint: '反应需要电流驱动，例如电解水。',
  },
  光照: {
    label: '光照',
    short: '光照',
    hint: '反应需要光照引发，例如甲烷氯代、次氯酸分解。',
  },
  催化剂: {
    label: '催化剂 MnO₂',
    short: 'MnO₂',
    hint: '需要加入一种能改变反应速率、自身质量和化学性质不变的物质。',
  },
};

export const CATEGORY_ORDER: SubstanceCategory[] = [
  '单质',
  '氧化物',
  '酸',
  '碱',
  '盐',
  '有机物',
  '其他',
];

export function prettyFormula(formula: string): string {
  return formula.replace(/\d+/g, (digits) =>
    digits
      .split('')
      .map((d) => SUBSCRIPT[d] ?? d)
      .join(''),
  );
}

export function formulaSegments(formula: string): { text: string; sub: boolean }[] {
  const parts: { text: string; sub: boolean }[] = [];
  const regex = /(\d+)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(formula))) {
    if (match.index > last) {
      parts.push({ text: formula.slice(last, match.index), sub: false });
    }
    parts.push({ text: match[1], sub: true });
    last = match.index + match[1].length;
  }
  if (last < formula.length) parts.push({ text: formula.slice(last), sub: false });
  return parts;
}

export function speciesText(species: Species, withCoefficient = true): string {
  return `${withCoefficient && species.coefficient !== 1 ? species.coefficient : ''}${prettyFormula(
    species.formula,
  )}`;
}

export function equationText(reaction: Reaction): string {
  const left = reaction.reactants.map((item) => speciesText(item)).join(' + ');
  const right = reaction.products.map((item) => speciesText(item)).join(' + ');
  return `${left} → ${right}`;
}

export function conditionText(conditions: ConditionKey[]): string {
  if (conditions.length === 0) return '无条件';
  return conditions
    .map((item) => (item === '催化剂' ? 'MnO₂' : item))
    .join(' · ');
}

export function reactionConditionText(reaction: Reaction): string {
  return reaction.conditionLabel ?? conditionText(reaction.conditions);
}

export function primaryCondition(reaction: Reaction): ConditionKey {
  return reaction.conditions.find((item) => item !== '催化剂') ?? '常温';
}

export function hasCatalyst(reaction: Reaction): boolean {
  return reaction.conditions.includes('催化剂');
}

export function substanceHint(formula: string): string {
  const substance = SUBSTANCES[formula];
  return substance ? `${substance.name}（${prettyFormula(formula)}）：${substance.hint}` : formula;
}

export function sameSet<T>(a: Iterable<T>, b: Iterable<T>): boolean {
  const setA = new Set(a);
  const setB = new Set(b);
  if (setA.size !== setB.size) return false;
  for (const item of setA) if (!setB.has(item)) return false;
  return true;
}

function reactantSet(reaction: Reaction): Set<string> {
  return new Set(reaction.reactants.map((item) => item.formula));
}

function conditionSet(reaction: Reaction): Set<string> {
  return new Set(reaction.conditions);
}

export function conditionMatch(reaction: Reaction, conditions: ConditionKey[]): boolean {
  return sameSet(conditionSet(reaction), conditions);
}

export function matchReaction(
  reactantFormulas: string[],
  conditions: ConditionKey[],
): MatchResult {
  const selected = new Set(reactantFormulas);
  const exact = REACTIONS.find(
    (reaction) =>
      sameSet(reactantSet(reaction), selected) && conditionMatch(reaction, conditions),
  );
  if (exact) return { status: 'match', reaction: exact };

  const sameReactants = REACTIONS.filter((reaction) =>
    sameSet(reactantSet(reaction), selected),
  );
  if (sameReactants.length > 0) {
    const suggestion = [...sameReactants].sort(
      (a, b) => Number(conditionMatch(b, conditions)) - Number(conditionMatch(a, conditions)),
    )[0];
    return { status: 'condition', reaction: suggestion, suggestion };
  }

  const condMatched = REACTIONS.filter((reaction) => conditionMatch(reaction, conditions));

  const missingCandidates = condMatched
    .map((reaction) => {
      const needed = reactantSet(reaction);
      const missing = [...needed].filter((formula) => !selected.has(formula));
      const extra = [...selected].filter((formula) => !needed.has(formula));
      return { reaction, missing, extra };
    })
    .filter((item) => item.extra.length === 0 && item.missing.length > 0)
    .sort((a, b) => a.missing.length - b.missing.length);
  if (missingCandidates.length > 0) {
    const best = missingCandidates[0];
    return {
      status: 'missing',
      reaction: best.reaction,
      missing: best.missing,
      suggestion: best.reaction,
    };
  }

  const extraCandidates = condMatched
    .filter((reaction) =>
      [...reactantSet(reaction)].every((formula) => selected.has(formula)),
    )
    .map((reaction) => ({
      reaction,
      extra: [...selected].filter((formula) => !reactantSet(reaction).has(formula)),
    }))
    .filter((item) => item.extra.length > 0)
    .sort((a, b) => a.extra.length - b.extra.length);
  if (extraCandidates.length > 0) {
    const best = extraCandidates[0];
    return {
      status: 'extra',
      reaction: best.reaction,
      extra: best.extra,
      suggestion: best.reaction,
    };
  }

  const closest = [...REACTIONS].sort((a, b) => {
    const overlapA = a.reactants.filter((item) => selected.has(item.formula)).length;
    const overlapB = b.reactants.filter((item) => selected.has(item.formula)).length;
    const condA = sameSet(conditionSet(a), conditions) ? 1 : 0;
    const condB = sameSet(conditionSet(b), conditions) ? 1 : 0;
    return overlapB + condB - (overlapA + condA);
  })[0];
  return { status: 'none', suggestion: closest };
}

export interface CategoryResult {
  correct: boolean;
  missing: string[];
  extra: string[];
}

function compareSets(target: string[], chosen: string[]): CategoryResult {
  const targetSet = new Set(target);
  const chosenSet = new Set(chosen);
  const missing = [...targetSet].filter((item) => !chosenSet.has(item));
  const extra = [...chosenSet].filter((item) => !targetSet.has(item));
  return { correct: missing.length === 0 && extra.length === 0, missing, extra };
}

export function checkDetective(
  reaction: Reaction,
  reactants: string[],
  products: string[],
  conditions: ConditionKey[],
): DetectiveCheck {
  const reactantResult = compareSets(
    reaction.reactants.map((item) => item.formula),
    reactants,
  );
  const productResult = compareSets(
    reaction.products.map((item) => item.formula),
    products,
  );
  const conditionResult = compareSets(reaction.conditions, conditions);
  return {
    reactants: reactantResult,
    products: productResult,
    conditions: conditionResult,
    all: reactantResult.correct && productResult.correct && conditionResult.correct,
  };
}

export function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function pickDistractors(
  excludeFormulas: string[],
  count: number,
  pool: string[] = SUBSTANCE_LIST.map((item) => item.formula),
): string[] {
  const excluded = new Set(excludeFormulas);
  return shuffle(pool.filter((formula) => !excluded.has(formula))).slice(0, count);
}

/** 实验室可选的反应物：只展示在反应库中真实出现过的物质。 */
export const LAB_REACTANTS: string[] = (() => {
  const formulas = new Set<string>();
  for (const reaction of REACTIONS) {
    for (const item of reaction.reactants) formulas.add(item.formula);
  }
  return SUBSTANCE_LIST.filter((item) => formulas.has(item.formula))
    .sort((a, b) => {
      const catDiff =
        CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category);
      return catDiff !== 0 ? catDiff : a.name.localeCompare(b.name, 'zh');
    })
    .map((item) => item.formula);
})();

export function reactionSubstanceNames(reaction: Reaction): {
  reactants: string;
  products: string;
} {
  return {
    reactants: reaction.reactants
      .map((item) => SUBSTANCES[item.formula]?.name ?? item.formula)
      .join('、'),
    products: reaction.products
      .map((item) => SUBSTANCES[item.formula]?.name ?? item.formula)
      .join('、'),
  };
}

export function formatPoints(value: number): string {
  return value.toLocaleString('zh-CN');
}

export function difficultyLabel(level: 1 | 2 | 3): string {
  return ['', '基础', '进阶', '挑战'][level] ?? '基础';
}
