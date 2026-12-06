import { useEffect, useMemo, useRef, useState } from 'react';
import { REACTION_MAP } from '../data/reactions';
import { SUBSTANCES } from '../data/substances';
import { difficultyLabel, prettyFormula, reactionConditionText } from '../lib/chem';
import { getExperimentProfile } from '../lib/experiment';
import { cn } from '../lib/cn';
import { useGameStore } from '../store/gameStore';
import type { ExperimentProfile, FlamePalette, Reaction } from '../types';
import { EquationView } from './Formula';
import { drawBurner, drawSpecialApparatus } from './stage/apparatus';
import {
  clamp01,
  easeOutCubic,
  lerp,
  mixHex,
  rgba,
  roundedRect,
  smoothstep,
} from './stage/canvasUtils';

interface SceneToken {
  formula: string;
  color: string;
  x: number;
  y: number;
  tx: number;
  ty: number;
  phase: number;
  delay: number;
}

interface BubbleSeed {
  x: number;
  r: number;
  speed: number;
  delay: number;
  phase: number;
}

interface SparkSeed {
  angle: number;
  speed: number;
  delay: number;
  size: number;
}

interface PrecipSeed {
  x: number;
  startY: number;
  delay: number;
  size: number;
  drift: number;
}

interface SmokeSeed {
  x: number;
  delay: number;
  size: number;
  drift: number;
  phase: number;
}

interface Scene {
  profile: ExperimentProfile;
  center: { x: number; y: number };
  reactants: SceneToken[];
  products: SceneToken[];
  bubbles: BubbleSeed[];
  sparks: SparkSeed[];
  precip: PrecipSeed[];
  smoke: SmokeSeed[];
}

function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function expandFormula(formula: string, coefficient: number, max: number): string[] {
  return Array.from({ length: Math.min(Math.max(coefficient, 1), max) }, () => formula);
}

function buildScene(reaction: Reaction): Scene {
  const rand = mulberry32(hashString(reaction.id));
  const profile = getExperimentProfile(reaction);
  const sceneKind = profile.scene;
  const center = {
    x:
      sceneKind === 'gasGenerator'
        ? 0.36
        : sceneKind === 'gasIntoLiquid'
          ? 0.65
          : sceneKind === 'solidHeat'
            ? 0.43
            : 0.5,
    y:
      sceneKind === 'combustion'
        ? 0.6
        : sceneKind === 'gasGenerator'
          ? 0.55
          : sceneKind === 'waterBath'
            ? 0.46
            : sceneKind === 'solidHeat'
              ? 0.5
              : 0.58,
  };

  const reactantLabels = reaction.reactants.flatMap((species) =>
    expandFormula(species.formula, species.coefficient, 4),
  );
  const productLabels = reaction.products.flatMap((species) =>
    expandFormula(species.formula, species.coefficient, 4),
  );

  const reactants: SceneToken[] = reactantLabels.slice(0, 9).map((formula, index, list) => {
    const count = list.length;
    const angle = (index / Math.max(count, 1)) * Math.PI * 2 + rand() * 0.5;
    const compact = sceneKind === 'solidHeat' || sceneKind === 'gasOverSolid';
    const radiusX = compact ? 0.15 : sceneKind === 'combustion' ? 0.18 : 0.16;
    const radiusY = compact ? 0.045 : sceneKind === 'combustion' ? 0.08 : 0.11;
    const isGasInput = sceneKind === 'gasIntoLiquid' && SUBSTANCES[formula]?.state === 'g';
    return {
      formula,
      color: SUBSTANCES[formula]?.color ?? '#8b999e',
      x: isGasInput
        ? 0.18 + rand() * 0.035
        : center.x + Math.cos(angle) * radiusX * (0.65 + rand() * 0.5),
      y: isGasInput
        ? 0.34 + rand() * 0.12
        : center.y + Math.sin(angle) * radiusY * (0.65 + rand() * 0.5),
      tx: center.x + Math.cos(angle) * 0.016,
      ty: center.y + Math.sin(angle) * 0.012,
      phase: rand() * Math.PI * 2,
      delay: index * 0.35,
    };
  });

  const visibleProducts = productLabels.filter(
    (formula) => !(profile.deposit === 'mirror' && formula === 'Ag'),
  );
  const products: SceneToken[] = visibleProducts.slice(0, 9).map((formula, index, list) => {
    const count = list.length;
    const angle = (index / Math.max(count, 1)) * Math.PI * 2 + 0.6;
    const state = SUBSTANCES[formula]?.state;
    const occurrence = visibleProducts.slice(0, index).filter((item) => item === formula).length;
    const cathode = profile.electrodeProducts?.cathode.includes(formula) ?? false;
    const anode = profile.electrodeProducts?.anode.includes(formula) ?? false;
    const directedGas =
      state === 'g' &&
      (sceneKind === 'gasGenerator' ||
        sceneKind === 'solidHeat' ||
        sceneKind === 'gasOverSolid');
    const flowingProduct = sceneKind === 'gasOverSolid' && state !== 's';
    const retainedSolid =
      state === 's' &&
      (sceneKind === 'solidHeat' ||
        sceneKind === 'gasOverSolid' ||
        sceneKind === 'gasReaction' ||
        sceneKind === 'combustion');
    const condensedLiquid = sceneKind === 'solidHeat' && state === 'l';
    const escapingGas = state === 'g' && sceneKind === 'gasIntoLiquid';
    const sinkingSolid =
      state === 's' &&
      reaction.effects.includes('precipitate') &&
      (sceneKind === 'solution' || sceneKind === 'gasIntoLiquid');

    let x = center.x + Math.cos(angle) * (sceneKind === 'combustion' ? 0.19 : 0.22);
    let y = center.y + Math.sin(angle) * 0.13 - (sceneKind === 'combustion' ? 0.05 : 0);

    if (cathode || anode) {
      x = cathode ? 0.345 + occurrence * 0.05 : 0.61 + occurrence * 0.05;
      y = state === 's' ? 0.64 + occurrence * 0.045 : 0.29 + occurrence * 0.07;
    } else if (retainedSolid) {
      if (sceneKind === 'solidHeat') {
        x = 0.30 + (index % 3) * 0.055;
        y = 0.49 + occurrence * 0.035;
      } else if (sceneKind === 'gasOverSolid') {
        x = 0.46 + (index % 3) * 0.04;
        y = 0.45 + (index % 2) * 0.035;
      } else if (sceneKind === 'gasReaction') {
        x = 0.45 + (index % 3) * 0.05;
        y = 0.67 + occurrence * 0.03;
      } else {
        x = 0.47 + (index % 3) * 0.04;
        y = 0.62 + occurrence * 0.04;
      }
    } else if (directedGas || flowingProduct) {
      x = 0.78 + rand() * 0.09;
      y = 0.27 + rand() * 0.18;
    } else if (condensedLiquid) {
      x = 0.58 + occurrence * 0.05;
      y = 0.48 + rand() * 0.035;
    } else if (escapingGas) {
      x = center.x + (rand() - 0.5) * 0.18;
      y = 0.22 + rand() * 0.12;
    } else if (sinkingSolid) {
      x = center.x + (rand() - 0.5) * 0.2;
      y = 0.72 + rand() * 0.06;
    }

    return {
      formula,
      color: SUBSTANCES[formula]?.color ?? '#8b999e',
      x,
      y,
      tx: 0,
      ty: 0,
      phase: rand() * Math.PI * 2,
      delay: index * 0.5,
    };
  });

  const gasElectrodes: number[] = [];
  if (
    profile.electrodeProducts?.cathode.some(
      (formula) => SUBSTANCES[formula]?.state === 'g',
    )
  ) {
    gasElectrodes.push(0.385);
  }
  if (
    profile.electrodeProducts?.anode.some(
      (formula) => SUBSTANCES[formula]?.state === 'g',
    )
  ) {
    gasElectrodes.push(0.615);
  }
  if (sceneKind === 'electrolysis' && gasElectrodes.length === 0) {
    gasElectrodes.push(0.385, 0.615);
  }

  const bubbles: BubbleSeed[] = Array.from({ length: 26 }, () => {
    const electrode = sceneKind === 'electrolysis';
    const electrodeX = gasElectrodes[Math.floor(rand() * gasElectrodes.length)] ?? 0.5;
    return {
      x: electrode ? electrodeX + (rand() - 0.5) * 0.05 : 0.28 + rand() * 0.44,
      r: 1.6 + rand() * 3.4,
      speed: 0.1 + rand() * 0.1,
      delay: rand() * 0.9,
      phase: rand() * Math.PI * 2,
    };
  });

  const sparks: SparkSeed[] = Array.from({ length: 38 }, () => ({
    angle: rand() * Math.PI * 2,
    speed: 0.14 + rand() * 0.42,
    delay: rand() * 0.28,
    size: 0.8 + rand() * 1.6,
  }));

  const precip: PrecipSeed[] = Array.from({ length: 30 }, () => ({
    x: 0.3 + rand() * 0.4,
    startY: 0.48 + rand() * 0.16,
    delay: rand() * 0.7,
    size: 1.1 + rand() * 2.4,
    drift: (rand() - 0.5) * 0.05,
  }));

  const smoke: SmokeSeed[] = Array.from({ length: 14 }, () => ({
    x: 0.36 + rand() * 0.28,
    delay: rand() * 0.5,
    size: 0.03 + rand() * 0.045,
    drift: (rand() - 0.5) * 0.06,
    phase: rand() * Math.PI * 2,
  }));

  return { profile, center, reactants, products, bubbles, sparks, precip, smoke };
}

function drawBeakerBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction | null,
  t: number,
  scene: Scene | null,
  now: number,
) {
  const cx = w * 0.5;
  const bw = Math.min(w * 0.52, h * 0.66);
  const left = cx - bw / 2;
  const right = cx + bw / 2;
  const top = h * 0.17;
  const bottom = h * 0.87;
  const liquidTop = h * (scene?.profile.scene === 'electrolysis' ? 0.36 : 0.47);
  const liquidColor = reaction
    ? mixHex(
        reaction.palette.start,
        reaction.palette.end,
        reaction.effects.includes('colorChange')
          ? smoothstep(0.38, 0.8, t)
          : smoothstep(0.35, 0.8, t) * 0.4,
      )
    : '#e9efea';

  // 桌面阴影
  ctx.save();
  ctx.fillStyle = 'rgba(31,35,32,0.06)';
  ctx.beginPath();
  ctx.ellipse(cx, bottom + 8, bw * 0.46, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 液体
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left, liquidTop);
  ctx.lineTo(left, bottom - 14);
  ctx.quadraticCurveTo(left, bottom, left + 14, bottom);
  ctx.lineTo(right - 14, bottom);
  ctx.quadraticCurveTo(right, bottom, right, bottom - 14);
  ctx.lineTo(right, liquidTop);
  ctx.closePath();
  ctx.clip();

  const liquidGradient = ctx.createLinearGradient(0, liquidTop, 0, bottom);
  liquidGradient.addColorStop(0, rgba(liquidColor, 0.56));
  liquidGradient.addColorStop(1, rgba(liquidColor, 0.86));
  ctx.fillStyle = liquidGradient;
  ctx.fillRect(left, liquidTop, bw, bottom - liquidTop);

  // 沉淀浑浊层
  if (reaction?.effects.includes('precipitate')) {
    const haze = ctx.createLinearGradient(0, bottom - h * 0.25, 0, bottom);
    haze.addColorStop(0, rgba(reaction.palette.accent, 0));
    haze.addColorStop(1, rgba(reaction.palette.accent, 0.22 * smoothstep(0.4, 0.75, t)));
    ctx.fillStyle = haze;
    ctx.fillRect(left, liquidTop, bw, bottom - liquidTop);
  }

  // 气泡
  if (scene) {
    if (reaction?.effects.includes('bubbles') || scene.profile.scene === 'electrolysis') {
      for (const bubble of scene.bubbles) {
      const local = t - 0.34 - bubble.delay * 0.2;
      if (local <= 0) continue;
      const travel = (local * bubble.speed * 3 + 0.05) % 1;
      const y = bottom - 12 - travel * (bottom - 12 - liquidTop);
      const x = w * bubble.x + Math.sin(now / 620 + bubble.phase) * 3;
      const alpha = smoothstep(0, 0.1, local) * (1 - travel * 0.7);
      ctx.beginPath();
      ctx.arc(x, y, bubble.r, 0, Math.PI * 2);
      ctx.fillStyle = rgba('#ffffff', 0.16);
      ctx.fill();
      ctx.strokeStyle = rgba('#ffffff', 0.55 * alpha);
      ctx.lineWidth = 1;
      ctx.stroke();
      }
    }

    // 沉淀颗粒
    if (reaction?.effects.includes('precipitate')) {
      for (const particle of scene.precip) {
        const local = smoothstep(0.4 + particle.delay * 0.08, 0.95, t);
        if (local <= 0) continue;
        const x = w * particle.x + Math.sin(now / 1200 + particle.delay) * 2 + particle.drift * w * local;
        const y = lerp(h * particle.startY, bottom - 10, easeOutCubic(local));
        ctx.beginPath();
        ctx.arc(x, y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = rgba(reaction.palette.accent, 0.8);
        ctx.fill();
      }
    }
  } else {
    // 待命状态的缓慢气泡
    for (let i = 0; i < 9; i += 1) {
      const travel = ((now / 1000) * (0.05 + i * 0.003) + i * 0.13) % 1;
      const y = bottom - 12 - travel * (bottom - liquidTop - 20);
      const x = cx + Math.sin(i * 2.3 + now / 900) * bw * 0.24;
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // 液面
  ctx.beginPath();
  ctx.ellipse(cx, liquidTop, bw / 2, 5, 0, 0, Math.PI * 2);
  ctx.fillStyle = rgba('#ffffff', 0.28);
  ctx.fill();
  ctx.restore();

  // 烧杯轮廓
  ctx.save();
  ctx.strokeStyle = 'rgba(31,35,32,0.28)';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, bottom - 14);
  ctx.quadraticCurveTo(left, bottom, left + 14, bottom);
  ctx.lineTo(right - 14, bottom);
  ctx.quadraticCurveTo(right, bottom, right, bottom - 14);
  ctx.lineTo(right, top);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(left - 7, top + 1);
  ctx.quadraticCurveTo(left, top - 4, left + 7, top + 1);
  ctx.strokeStyle = 'rgba(31,35,32,0.18)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 刻度
  ctx.strokeStyle = 'rgba(31,35,32,0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    const y = liquidTop + 18 + i * 22;
    ctx.beginPath();
    ctx.moveTo(right - 14, y);
    ctx.lineTo(right - 5, y);
    ctx.stroke();
  }
  ctx.restore();

  // 电解电极
  if (scene?.profile.scene === 'electrolysis' && reaction) {
    const electrodeTop = h * 0.2;
    const electrodeBottom = h * 0.64;
    const electrodeXs = [w * 0.385, w * 0.615];
    for (const x of electrodeXs) {
      ctx.save();
      ctx.strokeStyle = 'rgba(31,35,32,0.55)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, electrodeTop);
      ctx.lineTo(x, electrodeBottom);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 电池
    const batteryY = h * 0.09;
    ctx.save();
    roundedRect(ctx, cx - 27, batteryY - 9, 54, 18, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(31,35,32,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(31,35,32,0.6)';
    ctx.font = '600 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('−   +', cx, batteryY + 0.5);
    ctx.strokeStyle = 'rgba(31,35,32,0.18)';
    for (const x of electrodeXs) {
      ctx.beginPath();
      ctx.moveTo(x, batteryY + 9);
      ctx.lineTo(x, electrodeTop);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawToken(
  ctx: CanvasRenderingContext2D,
  w: number,
  token: SceneToken,
  x: number,
  y: number,
  alpha: number,
) {
  if (alpha <= 0.01) return;
  const fontSize = Math.max(11, Math.min(13.5, w / 32));
  const label = prettyFormula(token.formula);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `600 ${fontSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const textWidth = ctx.measureText(label).width;
  const pillHeight = fontSize + 13;
  const pillWidth = textWidth + 26;
  const px = x - pillWidth / 2;
  const py = y - pillHeight / 2;

  roundedRect(ctx, px, py, pillWidth, pillHeight, pillHeight / 2);
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(31,35,32,0.13)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(px + 10, y, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = token.color;
  ctx.fill();

  ctx.fillStyle = '#1f2320';
  ctx.fillText(label, px + 17, y + 0.5);
  ctx.restore();
}

function drawFlame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  now: number,
  accent: string,
  baseY: number,
  flame?: FlamePalette,
) {
  const p = smoothstep(0.36, 0.56, t) * (1 - smoothstep(0.9, 1, t) * 0.45);
  if (p <= 0.01) return;
  const cx = w * 0.5;
  const colors = flame ?? { outer: accent, middle: '#ffd66e', core: '#fff8e5' };
  const layers = [colors.outer, colors.middle, colors.core];
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 3; i += 1) {
    const flicker = 1 + Math.sin(now / 110 + i * 1.7) * 0.07;
    const height = h * (0.16 + i * 0.035) * p * flicker;
    const width = w * (0.075 - i * 0.012) * (0.8 + p * 0.3);
    const gradient = ctx.createLinearGradient(0, baseY - height, 0, baseY);
    gradient.addColorStop(0, rgba(colors.core, 0.10));
    gradient.addColorStop(0.55, rgba(layers[i], 0.48));
    gradient.addColorStop(1, rgba(i === 2 ? colors.core : layers[i], 0.66));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(cx - width, baseY);
    ctx.bezierCurveTo(
      cx - width * 0.55,
      baseY - height * 0.42,
      cx - width * 0.2,
      baseY - height * 0.72,
      cx,
      baseY - height,
    );
    ctx.bezierCurveTo(
      cx + width * 0.22,
      baseY - height * 0.7,
      cx + width * 0.6,
      baseY - height * 0.4,
      cx + width,
      baseY,
    );
    ctx.quadraticCurveTo(cx, baseY + height * 0.12, cx - width, baseY);
    ctx.fill();
  }
  ctx.restore();
}

function drawSparks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  scene: Scene,
  accent: string,
) {
  const age = t - 0.38;
  if (age <= 0) return;
  const cx = w * scene.center.x;
  const cy = h * scene.center.y;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const spark of scene.sparks) {
    const local = age - spark.delay;
    if (local <= 0 || local > 0.65) continue;
    const distance = local * spark.speed * w * 1.1;
    const x = cx + Math.cos(spark.angle) * distance;
    const y = cy + Math.sin(spark.angle) * distance + local * local * h * 0.7;
    const alpha = (1 - local / 0.65) * 0.85;
    ctx.strokeStyle = rgba(accent, alpha);
    ctx.lineWidth = spark.size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(spark.angle) * 4, y - Math.sin(spark.angle) * 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSmoke(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  scene: Scene,
  accent: string,
  now: number,
) {
  const age = t - 0.4;
  if (age <= 0) return;
  ctx.save();
  for (const puff of scene.smoke) {
    const local = clamp01((age - puff.delay * 0.2) / 0.8);
    if (local <= 0 || local >= 1) continue;
    const x =
      w * puff.x +
      Math.sin(now / 900 + puff.phase) * 8 +
      puff.drift * w * local;
    const y = h * 0.62 - local * h * 0.5;
    const radius = puff.size * w * (0.5 + local * 1.1);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = rgba(accent, 0.11 * (1 - local));
    ctx.fill();
  }
  ctx.restore();
}

function drawGlow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  scene: Scene,
  accent: string,
  now: number,
) {
  const pulse = smoothstep(0.36, 0.5, t) * (1 - smoothstep(0.9, 1, t) * 0.4);
  if (pulse <= 0) return;
  const strength = pulse * (0.62 + Math.sin(now / 380) * 0.08);
  const cx = w * scene.center.x;
  const cy = h * scene.center.y;
  const radius = Math.min(w, h) * 0.34;
  const gradient = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
  gradient.addColorStop(0, rgba(accent, 0.3 * strength));
  gradient.addColorStop(0.5, rgba(accent, 0.12 * strength));
  gradient.addColorStop(1, rgba(accent, 0));
  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function drawLight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  scene: Scene,
  now: number,
) {
  const flash = Math.max(0, 1 - Math.abs(t - 0.39) / 0.06);
  if (flash > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(255,250,232,${flash * 0.48})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  const rays = smoothstep(0.36, 0.5, t) * (1 - smoothstep(0.75, 0.95, t));
  if (rays <= 0) return;
  const cx = w * scene.center.x;
  const cy = h * scene.center.y;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba('#fff1c2', 0.35 * rays);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2 + now / 2600;
    const inner = Math.min(w, h) * 0.06;
    const outer = Math.min(w, h) * (0.22 + (i % 3) * 0.04);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}

function drawElectric(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  now: number,
  active: boolean,
) {
  if (!active) return;
  const p = smoothstep(0.34, 0.48, t) * (1 - smoothstep(0.9, 1, t) * 0.4);
  if (p <= 0) return;
  const cx = w * 0.5;
  const bw = Math.min(w * 0.52, h * 0.66);
  const topY = h * 0.3;
  const bottomY = h * 0.56;
  const leftX = cx - bw * 0.2;
  const rightX = cx + bw * 0.2;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let bolt = 0; bolt < 3; bolt += 1) {
    const flicker = Math.sin(now / 70 + bolt * 2.1);
    if (flicker < 0.15) continue;
    const alpha = (0.22 + flicker * 0.5) * p;
    const startY = topY + bolt * 8;
    const points = 5;
    ctx.beginPath();
    ctx.strokeStyle = rgba('#8ad8ea', alpha);
    ctx.lineWidth = 1.6;
    for (let i = 0; i <= points; i += 1) {
      const x = lerp(leftX, rightX, i / points);
      const y =
        lerp(startY, bottomY, i / points) +
        (i === 0 || i === points ? 0 : Math.sin(now / 55 + i * 3 + bolt) * 8);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  now: number,
  t: number,
  reaction: Reaction | null,
  scene: Scene | null,
) {
  ctx.clearRect(0, 0, w, h);

  if (!reaction || !scene) {
    drawBeakerBase(ctx, w, h, null, 0, null, now);
    return;
  }

  const special = drawSpecialApparatus(
    ctx,
    w,
    h,
    reaction,
    scene.profile,
    t,
    now,
  );
  if (!special) {
    if (
      (scene.profile.scene === 'solution' || scene.profile.scene === 'electrolysis') &&
      scene.profile.heat !== 'none'
    ) {
      drawBurner(ctx, w * 0.5, h * 0.90, t, now, scene.profile.heat);
    }
    drawBeakerBase(ctx, w, h, reaction, t, scene, now);
  }

  if (reaction.effects.includes('smoke')) {
    drawSmoke(ctx, w, h, t, scene, reaction.palette.accent, now);
  }

  // 反应物 / 生成物
  for (const token of scene.reactants) {
    const merge = smoothstep(0.16, 0.31, t);
    const x = lerp(w * token.x, w * token.tx, merge);
    const y =
      lerp(h * token.y, h * token.ty, merge) +
      Math.sin(now / 700 + token.phase) * 1.8 * (1 - merge);
    const alpha = 1 - smoothstep(0.255, 0.315, t);
    drawToken(ctx, w, token, x, y, alpha);
  }

  for (const token of scene.products) {
    const local = smoothstep(0.42 + token.delay * 0.018, 0.72 + token.delay * 0.018, t);
    if (local <= 0) continue;
    const x = lerp(w * scene.center.x, w * token.x, easeOutCubic(local));
    const y =
      lerp(h * scene.center.y, h * token.y, easeOutCubic(local)) +
      Math.sin(now / 640 + token.phase) * 2 * local;
    drawToken(ctx, w, token, x, y, local);
  }

  if (reaction.effects.includes('glow') && scene.profile.scene !== 'waterBath') {
    drawGlow(ctx, w, h, t, scene, reaction.palette.accent, now);
  }
  if (reaction.effects.includes('flame')) {
    const baseY = h * (scene.profile.scene === 'combustion' ? 0.64 : 0.60);
    drawFlame(ctx, w, h, t, now, reaction.palette.accent, baseY, scene.profile.flame);
  }
  if (reaction.effects.includes('spark')) {
    drawSparks(ctx, w, h, t, scene, reaction.palette.accent);
  }
  if (reaction.effects.includes('light')) {
    drawLight(ctx, w, h, t, scene, now);
  }
  if (reaction.effects.includes('electric') && scene.profile.scene === 'electrolysis') {
    drawElectric(ctx, w, h, t, now, true);
  }
}

export default function ReactionStage() {
  const activeReactionId = useGameStore((state) => state.activeReactionId);
  const stageRun = useGameStore((state) => state.stageRun);
  const replay = useGameStore((state) => state.replay);
  const reaction = useMemo(
    () => (activeReactionId ? REACTION_MAP[activeReactionId] ?? null : null),
    [activeReactionId],
  );
  const scene = useMemo(() => (reaction ? buildScene(reaction) : null), [reaction]);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [speed, setSpeed] = useState(1);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let cancelled = false;
    let lastPercent = -1;
    const start = performance.now();
    const duration = 8600 / speed;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const frame = (now: number) => {
      if (cancelled) return;
      const t = reaction ? Math.min(1, (now - start) / duration) : 0;
      drawScene(ctx, width, height, now, t, reaction, scene);
      if (reaction) {
        const percent = Math.round(t * 100);
        if (percent !== lastPercent) {
          lastPercent = percent;
          setProgress(t);
        }
      }
      if (!reaction || t < 1) raf = requestAnimationFrame(frame);
    };
    setProgress(0);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [reaction, scene, stageRun, speed]);

  const steps = scene?.profile.steps ?? [];
  const stepIndex = Math.min(Math.floor(progress * steps.length), Math.max(steps.length - 1, 0));
  const currentStep = !reaction
    ? ''
    : progress >= 1
      ? '实验完成，可重播观察关键操作'
      : steps[stepIndex] ?? '观察实验现象';

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              'h-2 w-2 shrink-0 rounded-full',
              reaction ? 'animate-pulse bg-flame-500' : 'bg-line',
            )}
          />
          <div className="min-w-0">
            <div className="eyebrow">实验观察窗</div>
            <div className="truncate text-[12px] font-medium text-ink">
              {reaction ? reaction.name : '等待反应开始'}
            </div>
          </div>
        </div>
        {reaction ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setSpeed((value) => (value === 1 ? 2 : 1))}
              className="rounded-full border border-line px-2.5 py-1 text-[10px] font-medium text-muted transition hover:text-ink"
              title="切换播放速度"
            >
              {speed}×
            </button>
            <button
              type="button"
              onClick={replay}
              className="rounded-full border border-line px-2.5 py-1 text-[10px] font-medium text-muted transition hover:text-ink"
            >
              重播
            </button>
          </div>
        ) : null}
      </div>

      <div
        ref={containerRef}
        className="relative aspect-[4/3] max-h-[430px] w-full overflow-hidden bg-[#f7f5f0]"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {!reaction ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
            <div className="rounded-2xl border border-line bg-white/85 px-4 py-3">
              <div className="text-[12px] font-medium text-ink">观察窗待命</div>
              <div className="mt-1 text-[10px] leading-relaxed text-muted">
                完成方程式，或在反应工坊中调配反应物
                <br />
                这里会实时演示反应过程
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="pointer-events-none absolute left-3 top-3 max-w-[72%] rounded-xl border border-white/70 bg-white/80 px-3 py-2">
              <div className="text-[10px] font-semibold text-ink">{scene?.profile.title}</div>
              <div className="mt-0.5 text-[9px] text-muted">
                {reactionConditionText(reaction)}
              </div>
            </div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 px-4 pb-3">
              <div className="rounded-xl border border-white/70 bg-white/80 px-3 py-2">
                <div className="flex items-center justify-between gap-3 text-[9px] font-medium text-muted">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span className="pulse-dot h-1.5 w-1.5 shrink-0 rounded-full bg-flame-500" />
                    <span className="truncate">{currentStep}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">{Math.round(progress * 100)}%</span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {steps.map((step, index) => (
                    <span
                      key={step}
                      className={cn(
                        'h-1 flex-1 rounded-full transition-colors',
                        progress >= 1 || index < stepIndex
                          ? 'bg-teal-500'
                          : index === stepIndex
                            ? 'bg-flame-400'
                            : 'bg-ink/10',
                      )}
                      title={step}
                    />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {reaction ? (
        <div className="space-y-2.5 border-t border-line px-4 py-4">
          <EquationView reaction={reaction} size="sm" showConditions className="justify-start" />
          <p className="text-[11px] leading-relaxed text-muted">{reaction.phenomena}</p>
          {scene?.profile.operationNote ? (
            <p className="rounded-xl border border-flame-100 bg-flame-50/50 px-3 py-2 text-[10px] leading-relaxed text-flame-900/75">
              操作提醒：{scene.profile.operationNote}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-1.5">
            <span className="tag">{reaction.type}</span>
            <span className="tag">{reaction.energy}</span>
            <span className="tag">{difficultyLabel(reaction.difficulty)}</span>
            <span className="tag">{reaction.conditions.includes('催化剂') ? '催化' : '无催化'}</span>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[10px] text-muted">
          <span>支持溶液混合、固体加热、气体制取、水浴与电解</span>
          <span className="font-equation">H₂O → H₂ + O₂</span>
        </div>
      )}
    </section>
  );
}
