import type {
  ConditionKey,
  EffectKind,
  Reaction,
  ReactionType,
} from '../types';
import { parseEquation } from '../lib/equation';

const PALETTE = {
  flame: { start: '#f8f5ee', end: '#ffe7c9', accent: '#ef7c25' },
  gas: { start: '#f2f3ec', end: '#e6f6f0', accent: '#3f9d86' },
  precip: { start: '#eef3f6', end: '#e3ecf2', accent: '#9fb6c4' },
  bluePrecip: { start: '#e4f0f8', end: '#dbeaf5', accent: '#3c86bd' },
  color: { start: '#f4f1ea', end: '#efe3d2', accent: '#b57a45' },
  green: { start: '#f2f3ec', end: '#e2f2e7', accent: '#6aa887' },
  glow: { start: '#f3f0e8', end: '#e9f5ef', accent: '#4b9a86' },
  electric: { start: '#eaf3f8', end: '#dceff9', accent: '#3c86c4' },
  organic: { start: '#f6f3ea', end: '#efe6d4', accent: '#9c8a5e' },
  iodine: { start: '#f3f0ea', end: '#e7d6b8', accent: '#8a6a3f' },
} as const;

type Theme = keyof typeof PALETTE;

interface Def {
  id: string;
  name: string;
  eq: string;
  cond: ConditionKey[];
  label?: string;
  type: ReactionType;
  effects: EffectKind[];
  phenomena: string;
  energy?: '放热' | '吸热';
  difficulty: 1 | 2 | 3;
  theme: Theme;
  note?: string;
}

const mk = (topic: string) => (d: Def): Reaction => {
  const { reactants, products } = parseEquation(d.eq);
  return {
    id: d.id,
    name: d.name,
    reactants,
    products,
    conditions: d.cond,
    conditionLabel: d.label,
    type: d.type,
    effects: d.effects,
    phenomena: d.phenomena,
    energy: d.energy ?? '放热',
    difficulty: d.difficulty,
    palette: PALETTE[d.theme],
    note: d.note,
    topic,
  };
};

const inorganic = mk('必修一');
const organic = mk('有机化学');

export const EXTRA_REACTIONS: Reaction[] = [
  // ── 必修一：钠、铁、铝、硅、氯、氮、硫、铜 ──
  inorganic({ id: 'cacl2-na2co3', name: '氯化钙与碳酸钠反应', eq: 'CaCl2 + Na2CO3 -> CaCO3 + 2NaCl', cond: ['常温'], type: '复分解反应', effects: ['precipitate'], phenomena: '产生白色沉淀。', difficulty: 1, theme: 'precip' }),
  inorganic({ id: 'cao-h2o', name: '氧化钙与水反应', eq: 'CaO + H2O -> Ca(OH)2', cond: ['常温'], type: '化合反应', effects: ['glow'], phenomena: '放出大量热，生成白色固体。', difficulty: 1, theme: 'glow' }),
  inorganic({ id: 'al2o3-hcl', name: '氧化铝与盐酸反应', eq: 'Al2O3 + 6HCl -> 2AlCl3 + 3H2O', cond: ['加热'], type: '复分解反应', effects: ['colorChange'], phenomena: '白色固体逐渐溶解，得到无色溶液。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'al2o3-naoh', name: '氧化铝与氢氧化钠反应', eq: 'Al2O3 + 2NaOH -> 2NaAlO2 + H2O', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '白色固体溶解，体现氧化铝的两性。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'na-o2', name: '钠在常温下被氧化', eq: '4Na + O2 -> 2Na2O', cond: ['常温'], type: '化合反应', effects: ['glow'], phenomena: '银白色钠表面逐渐变暗，生成白色氧化钠。', difficulty: 2, theme: 'glow' }),
  inorganic({ id: 'na-o2-burn', name: '钠在空气中燃烧', eq: '2Na + O2 -> Na2O2', cond: ['点燃'], type: '化合反应', effects: ['flame'], phenomena: '发出黄色火焰，生成淡黄色固体。', difficulty: 2, theme: 'flame' }),
  inorganic({ id: 'na-h2o', name: '钠与水反应', eq: '2Na + 2H2O -> 2NaOH + H2', cond: ['常温'], type: '置换反应', effects: ['bubbles', 'glow'], phenomena: '钠浮在水面，熔成小球游动，发出嘶嘶声，溶液变红。', difficulty: 2, theme: 'flame', note: '钠与水反应剧烈，实验时要控制用量。' }),
  inorganic({ id: 'na2o2-h2o', name: '过氧化钠与水反应', eq: '2Na2O2 + 2H2O -> 4NaOH + O2', cond: ['常温'], type: '氧化还原反应', effects: ['bubbles'], phenomena: '淡黄色固体溶解，产生能使带火星木条复燃的气体。', difficulty: 2, theme: 'gas' }),
  inorganic({ id: 'na2o2-co2', name: '过氧化钠与二氧化碳反应', eq: '2Na2O2 + 2CO2 -> 2Na2CO3 + O2', cond: ['常温'], type: '氧化还原反应', effects: ['bubbles'], phenomena: '放出氧气，可作呼吸面具和潜水艇的供氧剂。', difficulty: 3, theme: 'gas' }),
  inorganic({ id: 'na2co3-co2-h2o', name: '碳酸钠溶液吸收二氧化碳', eq: 'Na2CO3 + H2O + CO2 -> 2NaHCO3', cond: ['常温'], type: '化合反应', effects: ['colorChange'], phenomena: '溶液逐渐变浑浊，析出碳酸氢钠晶体。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'hou-soda', name: '侯氏制碱法', eq: 'NaCl + NH3 + H2O + CO2 -> NH4Cl + NaHCO3', cond: ['常温'], type: '复分解反应', effects: ['precipitate'], phenomena: '饱和食盐水中析出碳酸氢钠晶体。', difficulty: 3, theme: 'precip', note: '先通氨气使溶液呈碱性，再通二氧化碳。' }),
  inorganic({ id: 'fe-h2o', name: '铁与水蒸气反应', eq: '3Fe + 4H2O -> Fe3O4 + 4H2', cond: ['高温'], type: '置换反应', effects: ['glow', 'smoke'], phenomena: '铁粉红热，生成黑色固体并放出可燃气体。', difficulty: 3, theme: 'glow' }),
  inorganic({ id: 'fecl3-naoh', name: '氯化铁与氢氧化钠反应', eq: 'FeCl3 + 3NaOH -> Fe(OH)3 + 3NaCl', cond: ['常温'], type: '复分解反应', effects: ['precipitate'], phenomena: '产生红褐色沉淀。', difficulty: 2, theme: 'precip' }),
  inorganic({ id: 'feso4-naoh', name: '硫酸亚铁与氢氧化钠反应', eq: 'FeSO4 + 2NaOH -> Fe(OH)2 + Na2SO4', cond: ['常温'], type: '复分解反应', effects: ['precipitate'], phenomena: '先产生白色絮状沉淀，迅速变为灰绿色。', difficulty: 2, theme: 'precip' }),
  inorganic({ id: 'feoh2-oxidation', name: '氢氧化亚铁被氧化', eq: '4Fe(OH)2 + O2 + 2H2O -> 4Fe(OH)3', cond: ['常温'], type: '氧化还原反应', effects: ['colorChange'], phenomena: '白色沉淀迅速变为灰绿色，最终变为红褐色。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'feoh3-decomp', name: '氢氧化铁受热分解', eq: '2Fe(OH)3 -> Fe2O3 + 3H2O', cond: ['加热'], type: '分解反应', effects: ['colorChange', 'smoke'], phenomena: '红褐色沉淀逐渐变为红棕色固体。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'fecl3-fe', name: '铁与氯化铁反应', eq: '2FeCl3 + Fe -> 3FeCl2', cond: ['常温'], type: '化合反应', effects: ['colorChange'], phenomena: '黄色溶液逐渐变为浅绿色。', difficulty: 2, theme: 'green' }),
  inorganic({ id: 'fecl2-cl2', name: '氯气氧化氯化亚铁', eq: '2FeCl2 + Cl2 -> 2FeCl3', cond: ['常温'], type: '化合反应', effects: ['colorChange'], phenomena: '浅绿色溶液变为黄色。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'al-naoh-h2o', name: '铝与氢氧化钠溶液反应', eq: '2Al + 2NaOH + 2H2O -> 2NaAlO2 + 3H2', cond: ['常温'], type: '氧化还原反应', effects: ['bubbles'], phenomena: '铝表面产生大量气泡，铝逐渐溶解。', difficulty: 3, theme: 'gas' }),
  inorganic({ id: 'al2so43-nh3', name: '硫酸铝与氨水反应', eq: 'Al2(SO4)3 + 6NH3·H2O -> 2Al(OH)3 + 3(NH4)2SO4', cond: ['常温'], type: '复分解反应', effects: ['precipitate'], phenomena: '产生白色胶状沉淀，氨水过量沉淀不溶解。', difficulty: 3, theme: 'precip' }),
  inorganic({ id: 'aloh3-hcl', name: '氢氧化铝与盐酸反应', eq: 'Al(OH)3 + 3HCl -> AlCl3 + 3H2O', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '白色沉淀逐渐溶解。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'aloh3-naoh', name: '氢氧化铝与氢氧化钠反应', eq: 'Al(OH)3 + NaOH -> NaAlO2 + 2H2O', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '白色沉淀溶解，体现氢氧化铝的两性。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'aloh3-decomp', name: '氢氧化铝受热分解', eq: '2Al(OH)3 -> Al2O3 + 3H2O', cond: ['加热'], type: '分解反应', effects: ['glow'], phenomena: '白色固体逐渐变为氧化铝。', difficulty: 2, theme: 'glow' }),
  inorganic({ id: 'naalo2-hcl', name: '偏铝酸钠与适量盐酸反应', eq: 'NaAlO2 + HCl + H2O -> Al(OH)3 + NaCl', cond: ['常温'], type: '复分解反应', effects: ['precipitate'], phenomena: '产生白色胶状沉淀。', difficulty: 3, theme: 'precip' }),
  inorganic({ id: 'naalo2-co2', name: '偏铝酸钠溶液吸收二氧化碳', eq: 'NaAlO2 + CO2 + 2H2O -> Al(OH)3 + NaHCO3', cond: ['常温'], type: '复分解反应', effects: ['precipitate'], phenomena: '产生白色胶状沉淀。', difficulty: 3, theme: 'precip' }),
  inorganic({ id: 'si-naoh', name: '硅与氢氧化钠溶液反应', eq: 'Si + 2NaOH + H2O -> Na2SiO3 + 2H2', cond: ['常温'], type: '氧化还原反应', effects: ['bubbles'], phenomena: '硅逐渐溶解，产生可燃气体。', difficulty: 3, theme: 'gas' }),
  inorganic({ id: 'sio2-naoh', name: '二氧化硅与氢氧化钠反应', eq: 'SiO2 + 2NaOH -> Na2SiO3 + H2O', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '白色固体逐渐溶解，生成硅酸钠。', difficulty: 2, theme: 'color', note: '实验室盛放碱液的试剂瓶不能用玻璃塞。' }),
  inorganic({ id: 'sio2-cao', name: '二氧化硅与氧化钙反应', eq: 'SiO2 + CaO -> CaSiO3', cond: ['高温'], type: '化合反应', effects: ['glow'], phenomena: '高温下生成硅酸钙，是炼铁造渣的反应之一。', difficulty: 2, theme: 'glow' }),
  inorganic({ id: 'na2sio3-co2', name: '硅酸钠溶液吸收二氧化碳', eq: 'Na2SiO3 + CO2 + H2O -> Na2CO3 + H2SiO3', cond: ['常温'], type: '复分解反应', effects: ['precipitate'], phenomena: '产生白色胶状硅酸沉淀。', difficulty: 2, theme: 'precip' }),
  inorganic({ id: 'sio2-c', name: '碳还原二氧化硅', eq: 'SiO2 + 2C -> Si + 2CO', cond: ['高温'], type: '氧化还原反应', effects: ['glow'], phenomena: '高温电炉中生成粗硅和一氧化碳。', difficulty: 3, theme: 'glow' }),
  inorganic({ id: 'fe-cl2', name: '铁在氯气中燃烧', eq: '2Fe + 3Cl2 -> 2FeCl3', cond: ['点燃'], type: '化合反应', effects: ['glow', 'smoke'], phenomena: '剧烈燃烧，产生红棕色烟。', difficulty: 2, theme: 'flame' }),
  inorganic({ id: 'cu-cl2', name: '铜在氯气中燃烧', eq: 'Cu + Cl2 -> CuCl2', cond: ['点燃'], type: '化合反应', effects: ['glow', 'smoke'], phenomena: '产生棕黄色烟，生成氯化铜。', difficulty: 2, theme: 'flame' }),
  inorganic({ id: 'cl2-naoh', name: '氯气与氢氧化钠反应', eq: 'Cl2 + 2NaOH -> NaCl + NaClO + H2O', cond: ['常温'], type: '氧化还原反应', effects: ['colorChange'], phenomena: '黄绿色气体被吸收，生成漂白液。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'cl2-caoh2', name: '工业制漂白粉', eq: '2Cl2 + 2Ca(OH)2 -> CaCl2 + Ca(ClO)2 + 2H2O', cond: ['常温'], type: '氧化还原反应', effects: ['colorChange'], phenomena: '氯气被石灰乳吸收，生成漂白粉。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'hcl-agno3', name: '盐酸与硝酸银反应', eq: 'HCl + AgNO3 -> AgCl + HNO3', cond: ['常温'], type: '复分解反应', effects: ['precipitate'], phenomena: '产生白色沉淀，不溶于稀硝酸。', difficulty: 1, theme: 'precip' }),
  inorganic({ id: 'hcl-mno2', name: '实验室制氯气', eq: '4HCl + MnO2 -> MnCl2 + Cl2 + 2H2O', cond: ['加热'], type: '氧化还原反应', effects: ['bubbles', 'smoke'], phenomena: '产生黄绿色有刺激性气味的气体。', difficulty: 3, theme: 'gas', note: '需用浓盐酸并加热，尾气要用氢氧化钠溶液吸收。' }),
  inorganic({ id: 'cl2-ki', name: '氯气置换碘', eq: 'Cl2 + 2KI -> I2 + 2KCl', cond: ['常温'], type: '置换反应', effects: ['colorChange'], phenomena: '无色溶液变为棕黄色，说明氯的非金属性强于碘。', difficulty: 2, theme: 'iodine' }),
  inorganic({ id: 'n2-o2', name: '氮气与氧气放电反应', eq: 'N2 + O2 -> 2NO', cond: ['通电'], label: '放电', type: '化合反应', effects: ['electric'], phenomena: '放电条件下生成无色的一氧化氮。', difficulty: 3, theme: 'electric' }),
  inorganic({ id: 'n2-h2', name: '工业合成氨', eq: 'N2 + 3H2 -> 2NH3', cond: ['高温', '催化剂'], label: '催化剂，高温高压', type: '化合反应', effects: ['glow'], phenomena: '氮气与氢气在催化剂作用下生成氨。', difficulty: 3, theme: 'glow', note: '合成氨需要高温、高压和催化剂。' }),
  inorganic({ id: 'nh3-hcl', name: '氨气与氯化氢反应', eq: 'NH3 + HCl -> NH4Cl', cond: ['常温'], type: '化合反应', effects: ['smoke'], phenomena: '两瓶气体接近时产生大量白烟。', difficulty: 1, theme: 'precip' }),
  inorganic({ id: 'nh4cl-decomp', name: '氯化铵受热分解', eq: 'NH4Cl -> NH3 + HCl', cond: ['加热'], type: '分解反应', effects: ['smoke'], phenomena: '白色固体消失，试管口出现白烟。', difficulty: 2, theme: 'precip' }),
  inorganic({ id: 'nh4cl-caoh2', name: '实验室制氨气', eq: '2NH4Cl + Ca(OH)2 -> CaCl2 + 2H2O + 2NH3', cond: ['加热'], type: '复分解反应', effects: ['bubbles', 'smoke'], phenomena: '产生有刺激性气味的气体，使湿润红色石蕊试纸变蓝。', difficulty: 3, theme: 'gas', note: '试管口应略向下倾斜，并用向下排空气法收集。' }),
  inorganic({ id: 'nh3-o2', name: '氨的催化氧化', eq: '4NH3 + 5O2 -> 4NO + 6H2O', cond: ['加热', '催化剂'], label: 'Pt 催化，加热', type: '氧化还原反应', effects: ['glow'], phenomena: '氨气在催化剂表面反应，生成一氧化氮。', difficulty: 3, theme: 'glow' }),
  inorganic({ id: 'no-o2', name: '一氧化氮与氧气反应', eq: '2NO + O2 -> 2NO2', cond: ['常温'], type: '化合反应', effects: ['colorChange'], phenomena: '无色气体迅速变为红棕色。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'no2-h2o', name: '二氧化氮与水反应', eq: '3NO2 + H2O -> 2HNO3 + NO', cond: ['常温'], type: '氧化还原反应', effects: ['colorChange'], phenomena: '红棕色气体变为无色，生成硝酸。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'nh3h2o-decomp', name: '氨水受热分解', eq: 'NH3·H2O -> NH3 + H2O', cond: ['加热'], type: '分解反应', effects: ['bubbles'], phenomena: '产生有刺激性气味的气体。', difficulty: 2, theme: 'gas' }),
  inorganic({ id: 'nh4hco3-decomp', name: '碳酸氢铵受热分解', eq: 'NH4HCO3 -> NH3 + H2O + CO2', cond: ['加热'], type: '分解反应', effects: ['bubbles'], phenomena: '固体逐渐消失，产生两种气体和水。', difficulty: 2, theme: 'gas' }),
  inorganic({ id: 'no2-no-naoh', name: '二氧化氮与一氧化氮被碱吸收', eq: 'NO2 + NO + 2NaOH -> 2NaNO2 + H2O', cond: ['常温'], type: '氧化还原反应', effects: ['colorChange'], phenomena: '红棕色气体被碱液吸收。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'hno3-decomp', name: '浓硝酸见光分解', eq: '4HNO3 -> 4NO2 + O2 + 2H2O', cond: ['光照'], type: '分解反应', effects: ['bubbles', 'colorChange'], phenomena: '浓硝酸变黄，产生红棕色气体。', difficulty: 3, theme: 'color', note: '浓硝酸应保存在棕色试剂瓶中。' }),
  inorganic({ id: 'cu-hno3-conc', name: '铜与浓硝酸反应', eq: 'Cu + 4HNO3 -> Cu(NO3)2 + 2NO2 + 2H2O', cond: ['常温'], type: '氧化还原反应', effects: ['bubbles', 'smoke'], phenomena: '产生红棕色气体，溶液变为蓝色。', difficulty: 3, theme: 'gas' }),
  inorganic({ id: 'fe-hno3-dilute', name: '铁与稀硝酸反应', eq: 'Fe + 4HNO3 -> Fe(NO3)3 + NO + 2H2O', cond: ['常温'], type: '氧化还原反应', effects: ['bubbles'], phenomena: '产生无色气体，遇空气变为红棕色。', difficulty: 3, theme: 'gas' }),
  inorganic({ id: 'h2s-so2', name: '硫化氢与二氧化硫反应', eq: '2H2S + SO2 -> 3S + 2H2O', cond: ['常温'], type: '氧化还原反应', effects: ['precipitate'], phenomena: '产生淡黄色硫沉淀。', difficulty: 3, theme: 'precip' }),
  inorganic({ id: 'so2-o2', name: '二氧化硫催化氧化', eq: '2SO2 + O2 -> 2SO3', cond: ['加热', '催化剂'], label: 'V₂O₅ 催化，加热', type: '化合反应', effects: ['glow'], phenomena: '在催化剂作用下生成三氧化硫。', difficulty: 3, theme: 'glow' }),
  inorganic({ id: 'so2-cl2-h2o', name: '二氧化硫与氯水反应', eq: 'SO2 + Cl2 + 2H2O -> 2HCl + H2SO4', cond: ['常温'], type: '氧化还原反应', effects: ['colorChange'], phenomena: '氯水黄绿色褪去，生成硫酸。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'so2-h2o', name: '二氧化硫与水反应', eq: 'SO2 + H2O -> H2SO3', cond: ['常温'], type: '化合反应', effects: ['colorChange'], phenomena: '生成弱酸亚硫酸，能使石蕊变红。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'so2-cao', name: '二氧化硫被氧化钙吸收', eq: 'SO2 + CaO -> CaSO3', cond: ['加热'], type: '化合反应', effects: ['glow'], phenomena: '生成亚硫酸钙，可用于燃煤脱硫。', difficulty: 3, theme: 'glow' }),
  inorganic({ id: 'caso3-o2', name: '亚硫酸钙被氧化', eq: '2CaSO3 + O2 -> 2CaSO4', cond: ['常温'], type: '氧化还原反应', effects: ['colorChange'], phenomena: '亚硫酸钙被氧气氧化为硫酸钙。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'so3-h2o', name: '三氧化硫与水反应', eq: 'SO3 + H2O -> H2SO4', cond: ['常温'], type: '化合反应', effects: ['smoke', 'glow'], phenomena: '放出大量热，生成硫酸酸雾。', difficulty: 2, theme: 'glow' }),
  inorganic({ id: 'cu-h2so4-conc', name: '铜与浓硫酸反应', eq: 'Cu + 2H2SO4 -> CuSO4 + 2H2O + SO2', cond: ['加热'], type: '氧化还原反应', effects: ['bubbles'], phenomena: '产生有刺激性气味的气体，溶液变蓝。', difficulty: 3, theme: 'gas', note: '浓硫酸具有强氧化性，反应需要加热。' }),
  inorganic({ id: 'cu-o2-co2-h2o', name: '铜生锈', eq: '2Cu + O2 + H2O + CO2 -> Cu2(OH)2CO3', cond: ['常温'], type: '化合反应', effects: ['colorChange'], phenomena: '铜表面逐渐生成绿色铜锈。', difficulty: 3, theme: 'green' }),
  inorganic({ id: 'cu-fecl3', name: '铜与氯化铁反应', eq: 'Cu + 2FeCl3 -> 2FeCl2 + CuCl2', cond: ['常温'], type: '氧化还原反应', effects: ['colorChange'], phenomena: '黄色溶液逐渐变为蓝绿色。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'cu-h2so4-dilute-o2', name: '铜在稀硫酸中与氧气反应', eq: '2Cu + 2H2SO4 + O2 -> 2CuSO4 + 2H2O', cond: ['常温'], type: '氧化还原反应', effects: ['colorChange'], phenomena: '铜逐渐溶解，溶液变为蓝色。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'fe-s', name: '铁与硫反应', eq: 'Fe + S -> FeS', cond: ['加热'], type: '化合反应', effects: ['glow'], phenomena: '混合物红热，生成黑色硫化亚铁。', difficulty: 2, theme: 'glow' }),
  inorganic({ id: 'feo-hcl', name: '氧化亚铁与盐酸反应', eq: 'FeO + 2HCl -> FeCl2 + H2O', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '黑色固体溶解，得到浅绿色溶液。', difficulty: 2, theme: 'green' }),
  inorganic({ id: 'fe2o3-h2so4', name: '氧化铁与硫酸反应', eq: 'Fe2O3 + 3H2SO4 -> Fe2(SO4)3 + 3H2O', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '红棕色固体溶解，溶液变为黄色。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'fecl3-kscn', name: '铁离子的检验', eq: 'FeCl3 + 3KSCN -> Fe(SCN)3 + 3KCl', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '溶液变为血红色。', difficulty: 2, theme: 'color' }),
  inorganic({ id: 'feso4-zn', name: '锌置换铁', eq: 'Zn + FeSO4 -> ZnSO4 + Fe', cond: ['常温'], type: '置换反应', effects: ['colorChange'], phenomena: '锌表面析出铁，浅绿色溶液逐渐变浅。', difficulty: 2, theme: 'green' }),
  inorganic({ id: 'fecl3-na2co3', name: '氯化铁与碳酸钠溶液反应', eq: '2FeCl3 + 3Na2CO3 + 3H2O -> 2Fe(OH)3 + 3CO2 + 6NaCl', cond: ['常温'], type: '复分解反应', effects: ['precipitate', 'bubbles'], phenomena: '产生红褐色沉淀和气泡。', difficulty: 3, theme: 'precip' }),
  inorganic({ id: 'cuoh2-h2so4', name: '氢氧化铜与硫酸反应', eq: 'Cu(OH)2 + H2SO4 -> CuSO4 + 2H2O', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '蓝色沉淀溶解，溶液变为蓝色。', difficulty: 2, theme: 'bluePrecip' }),
  inorganic({ id: 'cuso4-decomp', name: '硫酸铜高温分解', eq: 'CuSO4 -> CuO + SO3', cond: ['高温'], type: '分解反应', effects: ['smoke'], phenomena: '蓝色固体变为黑色，并产生三氧化硫。', difficulty: 3, theme: 'color' }),
  inorganic({ id: 'baoh2-h2so4', name: '氢氧化钡与硫酸反应', eq: 'Ba(OH)2 + H2SO4 -> BaSO4 + 2H2O', cond: ['常温'], type: '中和反应', effects: ['precipitate'], phenomena: '产生白色沉淀，溶液导电性下降。', difficulty: 2, theme: 'precip' }),
  inorganic({ id: 'ca(clo)2-co2', name: '漂白粉失效', eq: 'Ca(ClO)2 + H2O + CO2 -> CaCO3 + 2HClO', cond: ['常温'], type: '复分解反应', effects: ['precipitate', 'colorChange'], phenomena: '生成碳酸钙沉淀和次氯酸。', difficulty: 3, theme: 'precip' }),
  inorganic({ id: 'hclo-decomp', name: '次氯酸见光分解', eq: '2HClO -> 2HCl + O2', cond: ['光照'], type: '分解反应', effects: ['bubbles'], phenomena: '次氯酸逐渐分解，漂白性减弱。', difficulty: 2, theme: 'gas' }),
  inorganic({ id: 'sio2-hf', name: '二氧化硅与氢氟酸反应', eq: 'SiO2 + 4HF -> SiF4 + 2H2O', cond: ['常温'], type: '复分解反应', effects: ['bubbles'], phenomena: '玻璃被腐蚀，生成四氟化硅气体。', difficulty: 3, theme: 'gas', note: '氢氟酸不能保存在玻璃瓶中。' }),
  inorganic({ id: 'si-cl2', name: '硅与氯气反应', eq: 'Si + 2Cl2 -> SiCl4', cond: ['加热'], type: '化合反应', effects: ['glow'], phenomena: '生成无色液体四氯化硅。', difficulty: 3, theme: 'glow' }),
  inorganic({ id: 'sicl4-h2', name: '氢气还原四氯化硅', eq: 'SiCl4 + 2H2 -> Si + 4HCl', cond: ['高温'], type: '置换反应', effects: ['glow'], phenomena: '高温下生成高纯硅和氯化氢。', difficulty: 3, theme: 'glow' }),

  // ── 有机化学 ──
  organic({ id: 'ch4-cl2', name: '甲烷与氯气光照取代', eq: 'CH4 + Cl2 -> CH3Cl + HCl', cond: ['光照'], type: '取代反应', effects: ['colorChange'], phenomena: '黄绿色逐渐变浅，试管内壁出现油状液滴。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'c2h5oh-dehydration', name: '乙醇消去制乙烯', eq: 'C2H5OH -> C2H4 + H2O', cond: ['加热'], label: '浓硫酸，170℃', type: '消去反应', effects: ['colorChange'], phenomena: '生成能使溴水褪色的气体。', difficulty: 2, theme: 'organic', note: '温度需迅速升至 170℃，否则主要发生分子间脱水。' }),
  organic({ id: 'c2h4-br2', name: '乙烯与溴加成', eq: 'C2H4 + Br2 -> C2H4Br2', cond: ['常温'], type: '加成反应', effects: ['colorChange'], phenomena: '溴水或溴的四氯化碳溶液褪色。', difficulty: 1, theme: 'organic' }),
  organic({ id: 'c2h4-polymer', name: '乙烯加聚', eq: 'C2H4 -> (C2H4)n', cond: ['催化剂'], label: '催化剂，加热', type: '加聚反应', effects: ['glow'], phenomena: '生成白色聚乙烯固体。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'cac2-h2o', name: '电石制乙炔', eq: 'CaC2 + 2H2O -> C2H2 + Ca(OH)2', cond: ['常温'], type: '水解反应', effects: ['bubbles'], phenomena: '产生大量气泡，生成有特殊气味的乙炔。', difficulty: 2, theme: 'gas' }),
  organic({ id: 'c2h2-hcl', name: '乙炔与氯化氢加成', eq: 'C2H2 + HCl -> C2H3Cl', cond: ['催化剂'], label: 'HgCl₂ 催化，加热', type: '加成反应', effects: ['colorChange'], phenomena: '生成氯乙烯，是聚氯乙烯的单体。', difficulty: 3, theme: 'organic' }),
  organic({ id: 'c2h2-br2', name: '乙炔与溴加成', eq: 'C2H2 + 2Br2 -> C2H2Br4', cond: ['常温'], type: '加成反应', effects: ['colorChange'], phenomena: '溴的四氯化碳溶液褪色。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'pvc', name: '氯乙烯加聚', eq: 'C2H3Cl -> (C2H3Cl)n', cond: ['催化剂'], label: '催化剂，加热', type: '加聚反应', effects: ['glow'], phenomena: '生成聚氯乙烯高分子。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'benzene-br2', name: '苯与液溴取代', eq: 'C6H6 + Br2 -> C6H5Br + HBr', cond: ['常温'], label: '液溴，Fe 催化', type: '取代反应', effects: ['colorChange'], phenomena: '生成油状溴苯，产生白雾。', difficulty: 2, theme: 'organic', note: '苯与溴水不反应，需要液溴和铁催化。' }),
  organic({ id: 'benzene-nitration', name: '苯的硝化反应', eq: 'C6H6 + HNO3 -> C6H5NO2 + H2O', cond: ['加热'], label: '浓硝酸、浓硫酸，50–60℃', type: '取代反应', effects: ['colorChange'], phenomena: '生成有苦杏仁气味的硝基苯油状液体。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'benzene-h2', name: '苯加氢', eq: 'C6H6 + 3H2 -> C6H12', cond: ['催化剂'], label: 'Ni 催化，加热', type: '加成反应', effects: ['glow'], phenomena: '苯与氢气加成生成环己烷。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'toluene-tnt', name: '甲苯硝化制 TNT', eq: 'C6H5CH3 + 3HNO3 -> C7H5N3O6 + 3H2O', cond: ['加热'], label: '浓硝酸、浓硫酸，加热', type: '取代反应', effects: ['colorChange', 'smoke'], phenomena: '生成淡黄色三硝基甲苯。', difficulty: 3, theme: 'organic' }),
  organic({ id: 'c2h5br-hydrolysis', name: '溴乙烷水解', eq: 'C2H5Br + NaOH -> C2H5OH + NaBr', cond: ['加热'], label: 'NaOH 水溶液，加热', type: '水解反应', effects: ['colorChange'], phenomena: '油状液体逐渐消失，生成乙醇。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'c2h5br-elimination', name: '溴乙烷消去', eq: 'C2H5Br + NaOH -> C2H4 + NaBr + H2O', cond: ['高温'], label: 'NaOH 乙醇溶液，加热', type: '消去反应', effects: ['bubbles'], phenomena: '生成能使溴水褪色的乙烯气体。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'ethanol-na', name: '乙醇与钠反应', eq: '2C2H5OH + 2Na -> 2C2H5ONa + H2', cond: ['常温'], type: '置换反应', effects: ['bubbles'], phenomena: '产生气泡，钠逐渐溶解。', difficulty: 2, theme: 'gas' }),
  organic({ id: 'ethanol-oxidation', name: '乙醇催化氧化', eq: '2C2H5OH + O2 -> 2CH3CHO + 2H2O', cond: ['加热'], label: 'Cu 或 Ag 催化，加热', type: '氧化反应', effects: ['colorChange', 'glow'], phenomena: '铜丝表面交替变黑变红，生成有刺激性气味的乙醛。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'ethanol-cuo', name: '乙醇还原氧化铜', eq: 'C2H5OH + CuO -> CH3CHO + Cu + H2O', cond: ['加热'], type: '氧化反应', effects: ['colorChange'], phenomena: '黑色氧化铜变为红色铜，生成乙醛。', difficulty: 3, theme: 'organic' }),
  organic({ id: 'ethanol-hbr', name: '乙醇与氢溴酸反应', eq: 'C2H5OH + HBr -> C2H5Br + H2O', cond: ['加热'], type: '取代反应', effects: ['colorChange'], phenomena: '生成不溶于水的溴乙烷油状液体。', difficulty: 3, theme: 'organic' }),
  organic({ id: 'phenol-naoh', name: '苯酚与氢氧化钠反应', eq: 'C6H5OH + NaOH -> C6H5ONa + H2O', cond: ['常温'], type: '中和反应', effects: ['colorChange'], phenomena: '苯酚晶体溶解，说明苯酚具有酸性。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'phenol-co2', name: '苯酚钠溶液吸收二氧化碳', eq: 'C6H5ONa + CO2 + H2O -> C6H5OH + NaHCO3', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '溶液变浑浊，析出苯酚。', difficulty: 3, theme: 'organic', note: '说明碳酸酸性强于苯酚。' }),
  organic({ id: 'phenol-br2', name: '苯酚与浓溴水反应', eq: 'C6H5OH + 3Br2 -> C6H2Br3OH + 3HBr', cond: ['常温'], type: '取代反应', effects: ['precipitate'], phenomena: '产生白色沉淀，可用于检验苯酚。', difficulty: 3, theme: 'precip' }),
  organic({ id: 'propanal-h2', name: '丙醛加氢还原', eq: 'CH3CH2CHO + H2 -> CH3CH2CH2OH', cond: ['催化剂'], label: 'Ni 催化，加热', type: '还原反应', effects: ['glow'], phenomena: '丙醛被还原为 1-丙醇。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'acetaldehyde-oxidation', name: '乙醛催化氧化', eq: '2CH3CHO + O2 -> 2CH3COOH', cond: ['加热'], label: '催化剂，加热', type: '氧化反应', effects: ['colorChange'], phenomena: '乙醛被氧化为乙酸。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'acetaldehyde-cuoh2', name: '乙醛与新制氢氧化铜反应', eq: 'CH3CHO + 2Cu(OH)2 + NaOH -> CH3COONa + Cu2O + 3H2O', cond: ['加热'], type: '氧化反应', effects: ['precipitate', 'colorChange'], phenomena: '加热后产生砖红色氧化亚铜沉淀。', difficulty: 3, theme: 'precip' }),
  organic({ id: 'acetaldehyde-silver', name: '乙醛银镜反应', eq: 'CH3CHO + 2Ag(NH3)2OH -> CH3COONH4 + 2Ag + 3NH3 + H2O', cond: ['加热'], label: '水浴加热', type: '氧化反应', effects: ['glow'], phenomena: '试管内壁出现光亮的银镜。', difficulty: 3, theme: 'organic' }),
  organic({ id: 'formaldehyde-cuoh2', name: '甲醛与新制氢氧化铜反应', eq: 'HCHO + 4Cu(OH)2 + 2NaOH -> Na2CO3 + 2Cu2O + 6H2O', cond: ['加热'], type: '氧化反应', effects: ['precipitate'], phenomena: '产生砖红色沉淀。', difficulty: 3, theme: 'precip' }),
  organic({ id: 'acetaldehyde-h2', name: '乙醛加氢还原', eq: 'CH3CHO + H2 -> C2H5OH', cond: ['催化剂'], label: 'Ni 催化，加热', type: '还原反应', effects: ['glow'], phenomena: '乙醛被还原为乙醇。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'esterification', name: '乙酸与乙醇酯化', eq: 'CH3COOH + C2H5OH -> CH3COOC2H5 + H2O', cond: ['加热'], label: '浓硫酸，加热', type: '酯化反应', effects: ['colorChange'], phenomena: '生成有果香味的乙酸乙酯油状液体。', difficulty: 2, theme: 'organic', note: '反应可逆，浓硫酸兼作催化剂和吸水剂。' }),
  organic({ id: 'ethyl-acetate-hydrolysis', name: '乙酸乙酯水解', eq: 'CH3COOC2H5 + NaOH -> CH3COONa + C2H5OH', cond: ['加热'], label: 'NaOH 水溶液，加热', type: '水解反应', effects: ['colorChange'], phenomena: '油状液体逐渐消失，生成乙酸钠和乙醇。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'methyl-formate-hydrolysis', name: '甲酸甲酯水解', eq: 'HCOOCH3 + NaOH -> HCOONa + CH3OH', cond: ['加热'], type: '水解反应', effects: ['colorChange'], phenomena: '酯层逐渐消失，生成甲酸钠和甲醇。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'glucose-fermentation', name: '葡萄糖发酵制乙醇', eq: 'C6H12O6 -> 2C2H5OH + 2CO2', cond: ['常温'], label: '酒化酶', type: '分解反应', effects: ['bubbles'], phenomena: '产生气泡，生成乙醇和二氧化碳。', difficulty: 2, theme: 'gas' }),
  organic({ id: 'sucrose-hydrolysis', name: '蔗糖水解', eq: 'C12H22O11 + H2O -> C6H12O6 + C6H12O6', cond: ['加热'], label: '稀硫酸，加热', type: '水解反应', effects: ['colorChange'], phenomena: '生成葡萄糖和果糖，产物具有还原性。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'starch-hydrolysis', name: '淀粉水解', eq: '(C6H10O5)n + H2O -> C6H12O6', cond: ['加热'], label: '稀硫酸，加热', type: '水解反应', effects: ['colorChange'], phenomena: '最终生成葡萄糖，可用银镜反应检验。', difficulty: 3, theme: 'organic', note: '方程式中 n 表示淀粉的聚合度。' }),
  organic({ id: 'soap-saponification', name: '油脂皂化', eq: '(C17H35COO)3C3H5 + 3NaOH -> 3C17H35COONa + C3H5(OH)3', cond: ['加热'], type: '水解反应', effects: ['colorChange'], phenomena: '油脂逐渐消失，生成高级脂肪酸钠和甘油。', difficulty: 3, theme: 'organic' }),
  organic({ id: 'oil-hydrogenation', name: '油脂氢化', eq: '(C17H33COO)3C3H5 + 3H2 -> (C17H35COO)3C3H5', cond: ['催化剂'], label: 'Ni 催化，加热', type: '加成反应', effects: ['glow'], phenomena: '液态油逐渐变为固态脂肪。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'glycine-hcl', name: '甘氨酸与盐酸反应', eq: 'H2NCH2COOH + HCl -> HOOCCH2NH3Cl', cond: ['常温'], type: '复分解反应', effects: ['colorChange'], phenomena: '甘氨酸的氨基与盐酸结合，体现碱性。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'glycine-naoh', name: '甘氨酸与氢氧化钠反应', eq: 'H2NCH2COOH + NaOH -> H2NCH2COONa + H2O', cond: ['常温'], type: '中和反应', effects: ['colorChange'], phenomena: '甘氨酸的羧基与碱反应，体现酸性。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'glycine-dipeptide', name: '甘氨酸缩合生成二肽', eq: '2H2NCH2COOH -> H2NCH2CONHCH2COOH + H2O', cond: ['加热'], label: '催化剂，加热', type: '缩聚反应', effects: ['colorChange'], phenomena: '两个氨基酸分子脱去一分子水，形成肽键。', difficulty: 3, theme: 'organic' }),
  organic({ id: 'phenol-formaldehyde', name: '苯酚与甲醛缩聚', eq: 'C6H5OH + HCHO -> (C7H6O)n + H2O', cond: ['加热'], label: '酸或碱催化，加热', type: '缩聚反应', effects: ['colorChange'], phenomena: '生成酚醛树脂，可用于制备电木。', difficulty: 3, theme: 'organic', note: '方程式中 n 表示聚合度。' }),
  organic({ id: 'polybutadiene', name: '1,3-丁二烯加聚', eq: 'C4H6 -> (C4H6)n', cond: ['催化剂'], label: '催化剂，加热', type: '加聚反应', effects: ['glow'], phenomena: '生成顺丁橡胶。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'polypropylene', name: '丙烯加聚', eq: 'C3H6 -> (C3H6)n', cond: ['催化剂'], label: '催化剂，加热', type: '加聚反应', effects: ['glow'], phenomena: '生成聚丙烯高分子。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'polystyrene', name: '苯乙烯加聚', eq: 'C8H8 -> (C8H8)n', cond: ['催化剂'], label: '催化剂，加热', type: '加聚反应', effects: ['glow'], phenomena: '生成聚苯乙烯高分子。', difficulty: 2, theme: 'organic' }),
  organic({ id: 'glycerol-nitration', name: '甘油硝化', eq: 'C3H5(OH)3 + 3HNO3 -> C3H5(ONO2)3 + 3H2O', cond: ['加热'], label: '浓硫酸，加热', type: '酯化反应', effects: ['colorChange'], phenomena: '生成油状硝化甘油。', difficulty: 3, theme: 'organic', note: '硝化甘油受撞击易爆炸，实验只做原理学习。' }),
  organic({ id: 'benzene-sulfonation', name: '苯的磺化反应', eq: 'C6H6 + H2SO4 -> C6H5SO3H + H2O', cond: ['加热'], type: '取代反应', effects: ['colorChange'], phenomena: '苯环上的氢被磺酸基取代。', difficulty: 3, theme: 'organic' }),
  organic({ id: 'chloroethane-hydrolysis', name: '氯乙烷水解', eq: 'C2H5Cl + NaOH -> C2H5OH + NaCl', cond: ['加热'], label: 'NaOH 水溶液，加热', type: '水解反应', effects: ['colorChange'], phenomena: '氯乙烷逐渐水解生成乙醇。', difficulty: 2, theme: 'organic' }),
];
