export type PhysicalState = 's' | 'l' | 'g' | 'aq';

export type SubstanceCategory = '单质' | '氧化物' | '酸' | '碱' | '盐' | '有机物' | '其他';

export type ConditionKey = '点燃' | '加热' | '高温' | '通电' | '催化剂' | '常温' | '光照';

export type ReactionType =
  | '化合反应'
  | '分解反应'
  | '置换反应'
  | '复分解反应'
  | '氧化还原反应'
  | '中和反应'
  | '取代反应'
  | '加成反应'
  | '消去反应'
  | '氧化反应'
  | '还原反应'
  | '酯化反应'
  | '水解反应'
  | '加聚反应'
  | '缩聚反应'
  | '其他';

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

export type ExperimentSceneKind =
  | 'solution'
  | 'solidHeat'
  | 'gasGenerator'
  | 'gasIntoLiquid'
  | 'gasReaction'
  | 'combustion'
  | 'electrolysis'
  | 'waterBath'
  | 'photoReaction'
  | 'gasOverSolid';

export type ExperimentHeat = 'none' | 'burner' | 'highTemp' | 'waterBath';

export interface FlamePalette {
  outer: string;
  middle: string;
  core: string;
}

export interface ExperimentProfile {
  scene: ExperimentSceneKind;
  title: string;
  heat: ExperimentHeat;
  steps: string[];
  collectGas?: boolean;
  tilted?: boolean;
  thermometer?: boolean;
  deposit?: 'mirror';
  electrodeProducts?: { cathode: string[]; anode: string[] };
  flame?: FlamePalette;
  operationNote?: string;
}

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
  conditionLabel?: string;
  topic?: string;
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

export interface CategoryResult {
  correct: boolean;
  missing: string[];
  extra: string[];
}

export interface DetectiveCheck {
  reactants: CategoryResult;
  products: CategoryResult;
  conditions: CategoryResult;
  all: boolean;
}
