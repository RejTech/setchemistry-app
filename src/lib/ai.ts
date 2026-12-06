import { REACTIONS } from '../data/reactions';
import { SUBSTANCES, SUBSTANCE_LIST } from '../data/substances';
import type {
  ConditionKey,
  DetectiveRound,
  MatchResult,
  Reaction,
  ReactionType,
} from '../types';
import {
  CONDITION_META,
  CONDITION_OPTIONS,
  equationText,
  pickDistractors,
  primaryCondition,
  reactionConditionText,
  reactionSubstanceNames,
  shuffle,
  speciesText,
  substanceHint,
} from './chem';

interface PickOptions {
  excludeId?: string;
  mastered?: string[];
  attempts?: Record<string, number>;
  streak?: number;
}

function weightedPick<T>(items: T[], weightOf: (item: T) => number): T {
  const weights = items.map((item) => Math.max(0.0001, weightOf(item)));
  const total = weights.reduce((sum, value) => sum + value, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < items.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return items[i];
  }
  return items[items.length - 1];
}

/** 根据掌握度与连击，自适应挑选下一题。 */
export function pickReaction({
  excludeId,
  mastered = [],
  attempts = {},
  streak = 0,
}: PickOptions): Reaction {
  const targetDifficulty = streak >= 5 ? 3 : streak >= 2 ? 2 : 1;
  const pool = REACTIONS.filter((reaction) => reaction.id !== excludeId);
  const picked = weightedPick(pool, (reaction) => {
    const tries = attempts[reaction.id] ?? 0;
    let weight = 1 / (1 + tries * 0.55);
    if (mastered.includes(reaction.id)) weight *= 0.4;
    weight /= 1 + Math.abs(reaction.difficulty - targetDifficulty) * 0.7;
    return weight;
  });
  return picked;
}

export function createDetectiveRound(options: PickOptions = {}): DetectiveRound {
  const reaction = pickReaction(options);
  const reactantFormulas = reaction.reactants.map((item) => item.formula);
  const productFormulas = reaction.products.map((item) => item.formula);
  const used = [...reactantFormulas, ...productFormulas];

  const reactantPool = SUBSTANCE_LIST.filter((substance) =>
    reaction.reactants.some(
      (item) => SUBSTANCES[item.formula]?.category === substance.category,
    ),
  ).map((item) => item.formula);
  const productPool = SUBSTANCE_LIST.filter((substance) =>
    reaction.products.some(
      (item) => SUBSTANCES[item.formula]?.category === substance.category,
    ),
  ).map((item) => item.formula);

  const reactantOptions = shuffle([
    ...reactantFormulas,
    ...pickDistractors(used, Math.max(3, 5 - reactantFormulas.length), reactantPool),
  ]);
  const productOptions = shuffle([
    ...productFormulas,
    ...pickDistractors(used, Math.max(3, 5 - productFormulas.length), productPool),
  ]);

  return {
    reaction,
    reactantOptions,
    productOptions,
    conditionOptions: CONDITION_OPTIONS,
  };
}

export interface HintPayload {
  text: string;
  tone: 'neutral' | 'warn' | 'good';
}

export function hintsForDetective(
  reaction: Reaction,
  reactants: string[],
  products: string[],
  conditions: ConditionKey[],
): HintPayload[] {
  const hints: HintPayload[] = [];
  const targetReactants = reaction.reactants.map((item) => item.formula);
  const targetProducts = reaction.products.map((item) => item.formula);
  const chosenReactants = new Set(reactants);
  const chosenProducts = new Set(products);
  const chosenConditions = new Set(conditions);
  const targetConditions = new Set(reaction.conditions);

  const missingReactants = targetReactants.filter((item) => !chosenReactants.has(item));
  const extraReactants = reactants.filter((item) => !targetReactants.includes(item));
  if (missingReactants.length > 0) {
    const hint = SUBSTANCES[missingReactants[0]]?.hint ?? missingReactants[0];
    hints.push({
      tone: 'warn',
      text:
        missingReactants.length > 1
          ? `反应物还缺少 ${missingReactants.length} 种物质。其中一种的线索是：${hint}。`
          : `还缺少一种反应物。它的线索是：${hint}。`,
    });
  } else if (extraReactants.length > 0) {
    hints.push({
      tone: 'warn',
      text: '有物质混进了反应物，但它并没有参与这个反应。再对照一下现象描述。',
    });
  }

  const missingProducts = targetProducts.filter((item) => !chosenProducts.has(item));
  const extraProducts = products.filter((item) => !targetProducts.includes(item));
  if (missingProducts.length > 0) {
    const hint = SUBSTANCES[missingProducts[0]]?.hint ?? missingProducts[0];
    hints.push({
      tone: 'neutral',
      text:
        missingProducts.length > 1
          ? `生成物还不完整，还差 ${missingProducts.length} 种。其中一种：${hint}。`
          : `生成物还少了关键的一种。它的线索是：${hint}。`,
    });
  } else if (extraProducts.length > 0) {
    hints.push({
      tone: 'warn',
      text: '有一种被选为生成物的物质并不会出现在这个反应中。',
    });
  }

  const missingConditions = reaction.conditions.filter(
    (item) => !chosenConditions.has(item),
  );
  const extraConditions = conditions.filter((item) => !targetConditions.has(item));
  if (missingConditions.length > 0) {
    const first = missingConditions[0];
    hints.push({
      tone: 'neutral',
      text: `反应条件还不完整：${CONDITION_META[first].hint}`,
    });
  } else if (extraConditions.length > 0) {
    hints.push({
      tone: 'warn',
      text: '反应条件选多了或选错了。想想这个反应是常温进行，还是需要点燃、加热、高温或通电。',
    });
  }

  if (hints.length === 0) {
    hints.push({
      tone: 'good',
      text: `完全正确：${equationText(reaction)}。实验现象是：${reaction.phenomena}`,
    });
  }
  return hints;
}

export function labFeedback(result: MatchResult): HintPayload {
  if (result.status === 'match' && result.reaction) {
    return {
      tone: 'good',
      text: `反应成立！${equationText(result.reaction)}。现象：${result.reaction.phenomena}`,
    };
  }
  if (result.status === 'missing' && result.missing?.length) {
    return {
      tone: 'warn',
      text: `条件已经匹配，但反应物还缺少：${result.missing
        .map((formula) => substanceHint(formula))
        .slice(0, 2)
        .join('；')}。`,
    };
  }
  if (result.status === 'extra' && result.extra?.length) {
    return {
      tone: 'warn',
      text: `反应物里有多余的物质：${result.extra
        .map((formula) => SUBSTANCES[formula]?.name ?? formula)
        .join('、')}。把它们移出后再试。`,
    };
  }
  if (result.status === 'condition') {
    return {
      tone: 'warn',
      text: '反应物组合已经正确，但反应条件不匹配。试着切换能量条件，或者考虑是否需要加入催化剂。',
    };
  }
  return {
    tone: 'neutral',
    text: '在当前条件下，这组物质没有匹配到明显反应。试试从燃烧、制取气体、沉淀或中和反应入手。',
  };
}

const TYPE_REASON: Record<ReactionType, string> = {
  化合反应: '由两种或两种以上物质生成另一种物质。',
  分解反应: '由一种物质生成两种或两种以上其他物质。',
  置换反应: '一种单质与一种化合物反应，生成另一种单质和另一种化合物。',
  复分解反应: '两种化合物互相交换成分，生成另外两种化合物。',
  氧化还原反应: '反应中存在元素化合价的升降，本质是电子转移。',
  中和反应: '酸与碱作用生成盐和水，属于复分解反应。',
  取代反应: '有机物分子中的某些原子或原子团被其他原子或原子团替代。',
  加成反应: '有机物分子中的不饱和键断裂，原子或原子团直接加到相邻碳原子上。',
  消去反应: '有机物分子脱去小分子，生成含双键或三键的不饱和化合物。',
  氧化反应: '有机物被氧化，常见为加氧或去氢，如醇氧化为醛、醛氧化为酸。',
  还原反应: '有机物被还原，常见为加氢，如醛或酮加氢生成醇。',
  酯化反应: '酸与醇反应生成酯和水，通常需要浓硫酸催化并加热。',
  水解反应: '有机物与水作用发生分解，如酯、糖类、蛋白质的水解。',
  加聚反应: '含不饱和键的单体相互加成，生成高分子化合物。',
  缩聚反应: '单体之间脱去小分子并生成高分子化合物。',
  其他: '属于教材中的其他反应类型。',
};

function reactantList(reaction: Reaction): string {
  return reaction.reactants
    .map((item) => `${speciesText(item)}（${SUBSTANCES[item.formula]?.name ?? ''}）`)
    .join('、');
}

/** 本地知识推理：针对当前反应回答问题。 */
export function answerQuestion(reaction: Reaction | null, question: string): string {
  const q = question.trim();
  if (!reaction) {
    return '先在左侧完成一个反应，或开始一局方程式侦探。之后我就能围绕当前反应解释现象、条件和产物。';
  }
  const condition = primaryCondition(reaction);
  const conditionHint = CONDITION_META[condition].hint;

  if (/条件|为什么.*(加热|点燃|高温|通电|催化剂)|需要.*(加热|点燃)/.test(q)) {
    const catalyst = reaction.conditions.includes('催化剂')
      ? '此外还需要加入二氧化锰作催化剂。'
      : '';
    return `${reaction.name}的反应条件是「${reactionConditionText(reaction)}」。${conditionHint}${catalyst}${
      reaction.note ? ` 实验提醒：${reaction.note}` : ''
    }`;
  }
  if (/现象|颜色|气泡|沉淀|看到|观察/.test(q)) {
    return `${reaction.name}的现象：${reaction.phenomena} 这是一个${reaction.energy}反应。`;
  }
  if (/生成|产物|结果/.test(q)) {
    const { products } = reactionSubstanceNames(reaction);
    return `生成物是 ${products}。对应式子为 ${equationText(reaction)}。`;
  }
  if (/反应物|原料|需要什么|用什么/.test(q)) {
    return `反应物是 ${reactantList(reaction)}。`;
  }
  if (/配平|系数|怎么配/.test(q)) {
    const left = reaction.reactants
      .map((item) => `${item.coefficient === 1 ? '' : item.coefficient}${item.formula}`)
      .join(' + ');
    const right = reaction.products
      .map((item) => `${item.coefficient === 1 ? '' : item.coefficient}${item.formula}`)
      .join(' + ');
    return `配平后的方程式是 ${left} → ${right}。配平的核心是让反应前后每种元素的原子个数相等，可以先配结构最复杂的物质，再用原子守恒检查。`;
  }
  if (/类型|属于|什么反应/.test(q)) {
    return `${reaction.name}属于${reaction.type}。${TYPE_REASON[reaction.type]}`;
  }
  if (/方程式|怎么写/.test(q)) {
    return `完整方程式：${equationText(reaction)}，条件是「${reactionConditionText(reaction)}」。`;
  }
  if (/安全|注意|危险/.test(q)) {
    return reaction.note
      ? `这个实验的注意点：${reaction.note}`
      : `${reaction.name}操作时应佩戴护目镜，遵守实验室规范，避免直接接触试剂或吸入气体。`;
  }

  return `${reaction.name}：${equationText(reaction)}。现象是${reaction.phenomena}你可以继续问我它的条件、生成物、反应类型或配平思路。`;
}
