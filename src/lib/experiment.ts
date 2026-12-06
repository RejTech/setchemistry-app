import { SUBSTANCES } from '../data/substances';
import type {
  ExperimentHeat,
  ExperimentProfile,
  ExperimentSceneKind,
  FlamePalette,
  Reaction,
} from '../types';
import { primaryCondition, reactionConditionText } from './chem';

const SCENE_TITLES: Record<ExperimentSceneKind, string> = {
  solution: '溶液混合与反应',
  solidHeat: '固体加热',
  gasGenerator: '气体制取与导出',
  gasIntoLiquid: '气体通入溶液',
  gasReaction: '气体混合反应',
  combustion: '燃烧实验',
  electrolysis: '电解装置',
  waterBath: '水浴加热',
  photoReaction: '光照反应',
  gasOverSolid: '气体通过固体层',
};

/** 只配置有明确特征焰色的反应，避免把白光、火星或烟误画成彩色火焰。 */
const FLAME_COLORS: Record<string, FlamePalette> = {
  'h2-o2': { outer: '#4b8fd8', middle: '#8cc8f2', core: '#e8f7ff' },
  'ch4-o2': { outer: '#397fc9', middle: '#72b9eb', core: '#e2f5ff' },
  's-o2': { outer: '#6557c8', middle: '#9484e5', core: '#e8e7ff' },
  'na-o2-burn': { outer: '#e9a928', middle: '#ffd95c', core: '#fff7c8' },
};

type Override = Partial<ExperimentProfile>;

/**
 * 对装置或操作有明确要求的反应单独指定；其余反应按物态与条件推断。
 * 该字段只影响展示，不参与反应匹配和判题。
 */
const EXPERIMENT_OVERRIDES: Record<string, Override> = {
  'kmno4-decomp': {
    scene: 'solidHeat',
    collectGas: true,
    operationNote: '试管口放一团棉花，防止高锰酸钾粉末进入导管。',
    steps: ['将高锰酸钾装入干燥试管', '用酒精灯加热固体', '通过导管导出并收集氧气'],
  },
  'kclo3-decomp': {
    scene: 'solidHeat',
    collectGas: true,
    steps: ['将氯酸钾与二氧化锰混合均匀', '加热试管中的固体混合物', '导出并收集氧气'],
  },
  'caco3-decomp': {
    scene: 'solidHeat',
    collectGas: true,
    steps: ['将碳酸钙置于耐高温反应管', '高温煅烧固体', '导出生成的二氧化碳'],
  },
  'nh4cl-caoh2': {
    scene: 'solidHeat',
    tilted: true,
    collectGas: true,
    operationNote: '试管口略向下倾斜，防止生成的水倒流；用向下排空气法收集氨气。',
    steps: ['混合氯化铵与熟石灰并装入试管', '试管口略向下倾斜并加热', '用向下排空气法收集氨气'],
  },
  'water-electrolysis': {
    scene: 'electrolysis',
    electrodeProducts: { cathode: ['H2'], anode: ['O2'] },
    steps: ['在电解装置中加入水并连接电极', '接通直流电源', '负极收集氢气，正极收集氧气'],
  },
  'h2o2-decomp': {
    scene: 'gasGenerator',
    collectGas: true,
    steps: ['在反应瓶中加入过氧化氢溶液', '加入二氧化锰催化剂', '通过导管导出氧气'],
  },
  'caco3-hcl': {
    scene: 'gasGenerator',
    collectGas: true,
    steps: ['在反应瓶中加入大理石或石灰石', '加入稀盐酸并立即塞紧带导管的塞子', '导出并收集二氧化碳'],
  },
  'zn-h2so4': {
    scene: 'gasGenerator',
    steps: ['在反应瓶中加入锌粒', '加入稀硫酸', '通过导管导出氢气并检验纯度'],
  },
  'hcl-mno2': {
    scene: 'gasGenerator',
    collectGas: true,
    operationNote: '使用浓盐酸并加热；氯气有毒，尾气必须用氢氧化钠溶液吸收。',
    steps: ['在圆底烧瓶中加入二氧化锰', '加入浓盐酸并缓慢加热', '导出氯气，尾气通入碱液吸收'],
  },
  'cu-hno3-conc': {
    scene: 'gasGenerator',
    operationNote: '红棕色二氧化氮有毒，应在通风条件下演示并处理尾气。',
    steps: ['在反应瓶中加入铜片', '加入浓硝酸并塞紧导管', '观察红棕色气体并处理尾气'],
  },
  'fe-hno3-dilute': {
    scene: 'gasGenerator',
    steps: ['在反应瓶中加入铁', '加入稀硝酸并导出气体', '观察无色气体在出口遇空气变红棕色'],
  },
  'cu-h2so4-conc': {
    scene: 'gasGenerator',
    operationNote: '浓硫酸具有强腐蚀性，二氧化硫需用碱液吸收。',
    steps: ['在反应瓶中加入铜片和浓硫酸', '加热反应混合物', '导出二氧化硫并进行尾气吸收'],
  },
  'cac2-h2o': {
    scene: 'gasGenerator',
    collectGas: true,
    steps: ['在干燥反应瓶中加入电石', '逐滴加入水控制反应速率', '通过导管导出乙炔'],
  },
  'c2h5oh-dehydration': {
    scene: 'gasGenerator',
    thermometer: true,
    collectGas: true,
    operationNote: '温度计水银球应插入反应液中，温度迅速升至 170℃。',
    steps: ['混合乙醇与浓硫酸并加入沸石', '迅速升温至 170℃', '导出乙烯并进行检验或收集'],
  },
  'c2h5br-elimination': {
    scene: 'gasGenerator',
    collectGas: true,
    steps: ['混合溴乙烷与氢氧化钠乙醇溶液', '加热反应混合物', '导出生成的乙烯'],
  },
  esterification: {
    scene: 'gasGenerator',
    title: '酯化反应与蒸气导出',
    operationNote: '浓硫酸兼作催化剂和吸水剂；导管末端不要插入接收液液面下。',
    steps: ['加入乙醇、乙酸和浓硫酸', '加热反应混合物', '将蒸气导入接收液并观察油层'],
  },
  'acetaldehyde-silver': {
    scene: 'waterBath',
    deposit: 'mirror',
    operationNote: '使用洁净试管并水浴加热，不要直接加热或振荡。',
    steps: ['在洁净试管中加入银氨溶液', '加入乙醛并放入热水浴', '静置观察试管内壁形成银镜'],
  },
  'benzene-nitration': {
    scene: 'waterBath',
    title: '苯的硝化 · 水浴控温',
    operationNote: '使用 50–60℃ 水浴控温，浓硫酸与浓硝酸混合时注意放热。',
    steps: ['在试管中加入苯和混酸', '置于 50–60℃ 热水浴中', '观察生成的硝基苯油状液体'],
  },
  'cuso4-decomp': {
    scene: 'solidHeat',
    steps: ['将硫酸铜固体装入耐高温反应管', '高温加热固体', '观察蓝色固体变为黑色并导出气体'],
  },
  'sicl4-h2': {
    scene: 'gasOverSolid',
    steps: ['将四氯化硅蒸气与氢气混合', '通入高温反应器', '在出口收集高纯硅并处理尾气'],
  },
  'c2h2-hcl': {
    scene: 'gasOverSolid',
    steps: ['将乙炔与氯化氢气体混合', '通过 HgCl₂ 催化剂并加热', '导出生成的氯乙烯'],
  },
  'benzene-h2': {
    scene: 'gasOverSolid',
    steps: ['将苯蒸气与氢气混合', '通过 Ni 催化剂并加热', '导出生成的环己烷'],
  },
  'propanal-h2': {
    scene: 'gasOverSolid',
    steps: ['将丙醛蒸气与氢气混合', '通过 Ni 催化剂并加热', '导出并收集 1-丙醇'],
  },
  'acetaldehyde-h2': {
    scene: 'gasOverSolid',
    steps: ['将乙醛蒸气与氢气混合', '通过 Ni 催化剂并加热', '导出并收集乙醇'],
  },
  'oil-hydrogenation': {
    scene: 'gasOverSolid',
    title: '油脂催化氢化',
    steps: ['将油脂与氢气加入催化反应器', '在 Ni 催化下加热反应', '观察液态油逐渐转变为固态脂肪'],
  },
  'phenol-formaldehyde': {
    scene: 'solution',
    operationNote: '苯酚与甲醛在酸或碱催化下加热缩聚，不是干燥固体直接加热。',
    steps: ['在反应容器中加入苯酚与甲醛溶液', '加入酸或碱催化剂并加热', '观察酚醛树脂生成'],
  },
  'glycine-dipeptide': {
    scene: 'solution',
    steps: ['将甘氨酸加入反应溶液', '在催化剂作用下加热缩合', '观察二肽生成并理解肽键形成'],
  },
  'co2-caoh2': {
    scene: 'gasIntoLiquid',
    steps: ['在吸收容器中加入澄清石灰水', '将二氧化碳沿导管缓缓通入', '观察溶液出现白色浑浊'],
  },
  'ch4-cl2': {
    scene: 'photoReaction',
    steps: ['将甲烷与氯气装入透明容器', '用散射光照射混合气体', '观察黄绿色变浅和油状液滴'],
  },
  'nh3-hcl': {
    scene: 'gasReaction',
    steps: ['分别准备氨气和氯化氢', '让两种气体在容器口相遇', '观察白烟生成'],
  },
  'no-o2': {
    scene: 'gasReaction',
    steps: ['在透明容器中准备一氧化氮', '通入氧气并使气体接触', '观察无色气体变为红棕色'],
  },
  'h2-cuo': {
    scene: 'gasOverSolid',
    steps: ['在反应管中放置氧化铜', '先通入氢气排尽空气再加热', '观察黑色固体变红并继续通气至冷却'],
  },
  'co-fe2o3': {
    scene: 'gasOverSolid',
    operationNote: '一氧化碳有毒，实验需处理尾气。',
    steps: ['在反应管中放置氧化铁', '通入一氧化碳并高温加热', '观察固体变化并处理尾气'],
  },
  'fe-h2o': {
    scene: 'gasOverSolid',
    steps: ['在耐高温反应管中放置铁粉', '通入水蒸气并高温加热', '观察生成的氢气'],
  },
  'ethanol-oxidation': {
    scene: 'gasOverSolid',
    title: '乙醇催化氧化',
    steps: ['将铜丝灼热后接触乙醇蒸气', '在加热和铜催化下持续反应', '观察铜丝颜色交替变化'],
  },
  'ethanol-cuo': {
    scene: 'gasOverSolid',
    steps: ['在反应管中放置氧化铜', '让乙醇蒸气通过灼热氧化铜', '观察黑色氧化铜变为红色铜'],
  },
  'n2-h2': {
    scene: 'gasOverSolid',
    title: '催化反应器',
    steps: ['将氮气与氢气按比例混合', '在高温高压下通过催化剂床层', '导出并分离生成的氨'],
  },
  'nh3-o2': {
    scene: 'gasOverSolid',
    title: '氨的催化氧化装置',
    steps: ['将氨气与空气混合', '通过灼热的催化剂网', '在出口观察一氧化氮的后续氧化'],
  },
  'so2-o2': {
    scene: 'gasOverSolid',
    title: '接触法催化氧化',
    steps: ['混合二氧化硫与氧气', '加热并通过催化剂床层', '导出生成的三氧化硫'],
  },
};

function stateOf(formula: string) {
  return SUBSTANCES[formula]?.state;
}

function hasGasProduct(reaction: Reaction): boolean {
  return reaction.products.some((item) => stateOf(item.formula) === 'g');
}

function inferScene(reaction: Reaction): ExperimentSceneKind {
  const states = reaction.reactants.map((item) => stateOf(item.formula));
  const allGas = states.every((state) => state === 'g');
  const allSolid = states.every((state) => state === 's');
  const hasGas = states.includes('g');
  const hasSolid = states.includes('s');
  const hasLiquid = states.some((state) => state === 'l' || state === 'aq');
  const condition = primaryCondition(reaction);
  const heated = condition === '加热' || condition === '高温';
  const catalyzed = reaction.conditions.includes('催化剂');

  if (condition === '通电') return allGas ? 'gasReaction' : 'electrolysis';
  if (condition === '点燃') return 'combustion';
  if (condition === '光照') return 'photoReaction';
  if (allGas && catalyzed) return 'gasOverSolid';
  if (allGas) return 'gasReaction';
  if (hasGas && hasLiquid && !heated) return 'gasIntoLiquid';
  if (hasGas && hasSolid && !hasLiquid) return 'gasOverSolid';
  if (heated && allSolid) return 'solidHeat';
  if (heated && hasGasProduct(reaction)) return 'gasGenerator';
  return 'solution';
}

function heatFor(reaction: Reaction, scene: ExperimentSceneKind): ExperimentHeat {
  if (scene === 'waterBath') return 'waterBath';
  const condition = primaryCondition(reaction);
  if (condition === '高温') return 'highTemp';
  if (condition === '加热') return 'burner';
  return 'none';
}

function defaultSteps(reaction: Reaction, scene: ExperimentSceneKind): string[] {
  const condition = reactionConditionText(reaction);
  const gasReactants = reaction.reactants
    .filter((item) => stateOf(item.formula) === 'g')
    .map((item) => SUBSTANCES[item.formula]?.name ?? item.formula)
    .join('、');
  const gasProducts = reaction.products
    .filter((item) => stateOf(item.formula) === 'g')
    .map((item) => SUBSTANCES[item.formula]?.name ?? item.formula)
    .join('、');

  switch (scene) {
    case 'solidHeat':
      return [
        '将固体反应物装入试管或反应管',
        `${condition}，从试管底部均匀加热`,
        gasProducts ? `导出气体并观察：${gasProducts}` : '观察固体颜色和形态变化',
      ];
    case 'gasGenerator':
      return [
        '按顺序加入反应物并连接导气装置',
        primaryCondition(reaction) === '常温' ? '让反应物接触并控制反应速率' : `${condition}，控制反应速率`,
        gasProducts ? `通过导管导出：${gasProducts}` : '通过导管导出蒸气并观察产物',
      ];
    case 'gasIntoLiquid':
      return [
        '在吸收容器中加入溶液',
        `沿导管缓缓通入${gasReactants || '反应气体'}`,
        '观察溶液颜色、浑浊或气泡变化',
      ];
    case 'gasReaction':
      return ['将反应气体引入透明容器', '使气体充分接触并发生反应', '观察气体颜色或烟的变化'];
    case 'combustion':
      return ['将反应物放入燃烧装置', '点燃并观察火焰、光和热', '观察燃烧后的生成物'];
    case 'electrolysis':
      return ['加入电解液并插入电极', '接通直流电源', '观察两个电极上的气泡和产物'];
    case 'waterBath':
      return ['在试管中加入反应液', '将试管置于热水浴中', '观察试管内的反应现象'];
    case 'photoReaction':
      return ['将反应物置于透明容器', '用光照射反应物', '观察颜色、液滴或气体变化'];
    case 'gasOverSolid':
      return [
        `通入${gasReactants || '反应气体'}，使其通过固体层`,
        `${condition}，让气体与固体充分接触`,
        '观察固体变化并检验出口产物',
      ];
    case 'solution':
      return [
        '将反应物加入烧杯或试管',
        primaryCondition(reaction) === '常温' ? '混合反应物并使其充分接触' : `${condition}，持续观察`,
        reaction.effects.includes('precipitate') ? '观察沉淀生成并逐渐沉降' : '观察溶液与生成物的变化',
      ];
  }
}

export function getExperimentProfile(reaction: Reaction): ExperimentProfile {
  const override = EXPERIMENT_OVERRIDES[reaction.id] ?? {};
  const scene = override.scene ?? inferScene(reaction);
  return {
    scene,
    title: override.title ?? SCENE_TITLES[scene],
    heat: override.heat ?? heatFor(reaction, scene),
    steps: override.steps ?? defaultSteps(reaction, scene),
    collectGas: override.collectGas,
    tilted: override.tilted,
    thermometer: override.thermometer,
    deposit: override.deposit,
    electrodeProducts: override.electrodeProducts,
    flame: override.flame ?? FLAME_COLORS[reaction.id],
    operationNote: override.operationNote,
  };
}
