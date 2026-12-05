export type PhysicalState = 's' | 'l' | 'g' | 'aq';

export type SubstanceCategory = '单质' | '氧化物' | '酸' | '碱' | '盐' | '有机物';

export type ConditionKey = '点燃' | '加热' | '高温' | '通电' | '催化剂' | '常温';

export type ReactionType =
  | '化合反应'
  | '分解反应'
  | '置换反应'
  | '复分解反应'
  | '氧化还原反应'
  | '中和反应';

export type EffectKind =
  | 'flame'
  | 'light'
  | 'spark'
  | 'smoke'
  | 'bubbles'
  | 'precipitate'
  | 'colorChange'
  | 'electric'
  | 'glow';

export interface Substance {
  formula: string;
  name: string;
  state: PhysicalState;
  category: SubstanceCategory;
  color: string;
  hint: string;
}

export interface Species {
  formula: string;
  coefficient: number;
}

export interface ReactionPalette {
  start: string;
  end: string;
  accent: string;
}

export interface Reaction {
  id: string;
  name: string;
  reactants: Species[];
  products: Species[];
  conditions: ConditionKey[];
  type: ReactionType;
  effects: EffectKind[];
  phenomena: string;
  energy: '放热' | '吸热';
  difficulty: 1 | 2 | 3;
  palette: ReactionPalette;
  note?: string;
}

export interface CoachMessage {
  id: string;
  role: 'coach' | 'user';
  text: string;
  tone?: 'neutral' | 'good' | 'warn';
}

export type MatchStatus = 'match' | 'missing' | 'extra' | 'condition' | 'none';

export interface MatchResult {
  status: MatchStatus;
  reaction?: Reaction;
  missing?: string[];
  extra?: string[];
  suggestion?: Reaction;
}

export interface DetectiveRound {
  reaction: Reaction;
  reactantOptions: string[];
  productOptions: string[];
  conditionOptions: ConditionKey[];
}
