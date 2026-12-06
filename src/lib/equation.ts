import type { Species } from '../types';

/** 将 "2H2 + O2" 这样的方程式一侧解析为物质与系数。 */
export function parseSpeciesSide(side: string): Species[] {
  return side
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const clean = part.replace(/[↑↓]/g, '').trim();
      const match = clean.match(/^(\d*)\s*(.+)$/);
      const coefficient = match?.[1] ? Number(match[1]) : 1;
      const formula = (match?.[2] ?? clean).replace(/\s+/g, '');
      return { formula, coefficient: Number.isFinite(coefficient) ? coefficient : 1 };
    });
}

export function splitEquation(equation: string): [string, string] {
  const parts = equation.split(/->|→|⇌|=/);
  if (parts.length < 2) return [equation, ''];
  return [parts[0].trim(), parts.slice(1).join('=').trim()];
}

export function parseEquation(equation: string): {
  reactants: Species[];
  products: Species[];
} {
  const [left, right] = splitEquation(equation);
  return {
    reactants: parseSpeciesSide(left),
    products: parseSpeciesSide(right),
  };
}
