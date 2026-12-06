import { SUBSTANCES } from '../../data/substances';
import { prettyFormula } from '../../lib/chem';
import type { ExperimentHeat, ExperimentProfile, Reaction } from '../../types';
import { mixHex, rgba, roundedRect, smoothstep } from './canvasUtils';

const GLASS = 'rgba(31,35,32,0.30)';
const GLASS_LIGHT = 'rgba(255,255,255,0.42)';

function drawTable(ctx: CanvasRenderingContext2D, w: number, y: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(31,35,32,0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, y);
  ctx.lineTo(w * 0.92, y);
  ctx.stroke();
  ctx.restore();
}

export function drawBurner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  t: number,
  now: number,
  heat: ExperimentHeat,
) {
  if (heat === 'none' || heat === 'waterBath') return;
  const power = smoothstep(0.22, 0.38, t);
  if (power <= 0) return;
  const high = heat === 'highTemp';
  ctx.save();
  ctx.fillStyle = '#777b78';
  roundedRect(ctx, cx - 20, baseY, 40, 12, 4);
  ctx.fill();
  ctx.fillStyle = '#4f5450';
  ctx.fillRect(cx - 5, baseY - 7, 10, 8);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i += 1) {
    const flicker = Math.sin(now / 115 + i * 1.8) * 3;
    const height = (high ? 48 : 34) * power + flicker;
    const width = (high ? 15 : 11) - i * 2;
    const gradient = ctx.createLinearGradient(0, baseY - 7, 0, baseY - 7 - height);
    gradient.addColorStop(0, rgba(high ? '#4c9fd0' : '#4d8fc4', 0.75));
    gradient.addColorStop(0.55, rgba('#f5a64a', 0.7));
    gradient.addColorStop(1, rgba('#fff2bd', 0.08));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(cx - width, baseY - 7);
    ctx.quadraticCurveTo(cx - width * 0.5, baseY - height * 0.55, cx, baseY - 7 - height);
    ctx.quadraticCurveTo(cx + width * 0.5, baseY - height * 0.55, cx + width, baseY - 7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function liquidColor(reaction: Reaction, t: number): string {
  return mixHex(
    reaction.palette.start,
    reaction.palette.end,
    reaction.effects.includes('colorChange') ? smoothstep(0.4, 0.82, t) : smoothstep(0.35, 0.8, t) * 0.35,
  );
}

function drawLiquidBubbles(
  ctx: CanvasRenderingContext2D,
  left: number,
  right: number,
  top: number,
  bottom: number,
  t: number,
  now: number,
  originX?: number,
) {
  const active = smoothstep(0.34, 0.5, t);
  if (active <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.65 * active})`;
  ctx.lineWidth = 1;
  for (let i = 0; i < 18; i += 1) {
    const travel = (t * 2.2 + i * 0.137) % 1;
    const x = originX ?? left + ((i * 37) % 100) / 100 * (right - left);
    const y = bottom - 5 - travel * (bottom - top - 8);
    const drift = originX === undefined ? Math.sin(now / 500 + i) * 3 : Math.sin(now / 400 + i) * 1.5;
    ctx.beginPath();
    ctx.arc(x + drift, y, 1.5 + (i % 4) * 0.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCollectionJar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  t: number,
  accent: string,
) {
  ctx.save();
  roundedRect(ctx, x - width / 2, y, width, height, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.fill();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  const fill = smoothstep(0.5, 0.9, t);
  if (fill > 0) {
    roundedRect(ctx, x - width / 2 + 3, y + height * (1 - fill) + 3, width - 6, height * fill - 6, 5);
    ctx.fillStyle = rgba(accent, 0.12 + fill * 0.16);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(31,35,32,0.48)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('集气瓶', x, y + height + 15);
  ctx.restore();
}

function drawSolidHeat(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction,
  profile: ExperimentProfile,
  t: number,
  now: number,
) {
  const cx = w * 0.43;
  const cy = h * 0.48;
  const length = Math.min(w * 0.52, h * 0.85);
  const radius = Math.max(18, Math.min(27, w * 0.055));
  const angle = profile.tilted ? 0.11 : -0.035;
  const solid = mixHex(reaction.palette.start, reaction.palette.end, smoothstep(0.42, 0.82, t));

  drawTable(ctx, w, h * 0.84);
  drawBurner(ctx, cx - length * 0.12, h * 0.75, t, now, profile.heat);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  roundedRect(ctx, -length / 2, -radius, length, radius * 2, radius);
  ctx.fillStyle = 'rgba(255,255,255,0.50)';
  ctx.fill();
  ctx.save();
  roundedRect(ctx, -length / 2 + 3, -radius + 3, length - 6, radius * 2 - 6, radius - 3);
  ctx.clip();
  ctx.fillStyle = rgba(solid, 0.88);
  ctx.fillRect(-length / 2 + 10, radius * 0.1, length * 0.58, radius * 0.8);
  ctx.fillStyle = rgba('#ffffff', 0.18);
  for (let i = 0; i < 18; i += 1) {
    ctx.beginPath();
    ctx.arc(-length * 0.42 + (i % 9) * length * 0.055, radius * (0.28 + Math.floor(i / 9) * 0.22), 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.6;
  roundedRect(ctx, -length / 2, -radius, length, radius * 2, radius);
  ctx.stroke();
  ctx.strokeStyle = GLASS_LIGHT;
  ctx.beginPath();
  ctx.moveTo(-length * 0.34, -radius * 0.55);
  ctx.lineTo(length * 0.34, -radius * 0.55);
  ctx.stroke();
  ctx.restore();

  if (profile.collectGas) {
    const mouthX = cx + Math.cos(angle) * length / 2;
    const mouthY = cy + Math.sin(angle) * length / 2;
    const jarX = w * 0.84;
    const jarY = h * 0.37;
    ctx.save();
    ctx.strokeStyle = 'rgba(31,35,32,0.48)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mouthX, mouthY);
    ctx.bezierCurveTo(mouthX + 25, mouthY, jarX - 35, h * 0.25, jarX, jarY + 18);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
    drawCollectionJar(ctx, jarX, jarY, w * 0.12, h * 0.29, t, reaction.palette.accent);
  }

  ctx.save();
  ctx.fillStyle = 'rgba(31,35,32,0.48)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(profile.tilted ? '试管口略向下倾斜' : '固体反应物', cx, cy + radius + 26);
  ctx.restore();
}

function drawGasGenerator(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction,
  profile: ExperimentProfile,
  t: number,
  now: number,
) {
  const cx = w * 0.36;
  const cy = h * 0.51;
  const r = Math.min(w, h) * 0.18;
  const neckY = cy - r - h * 0.12;
  const liquidY = cy - r * 0.05;
  const color = liquidColor(reaction, t);

  drawTable(ctx, w, h * 0.84);
  drawBurner(ctx, cx, h * 0.76, t, now, profile.heat);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const gradient = ctx.createLinearGradient(0, liquidY, 0, cy + r);
  gradient.addColorStop(0, rgba(color, 0.50));
  gradient.addColorStop(1, rgba(color, 0.85));
  ctx.fillStyle = gradient;
  ctx.fillRect(cx - r, liquidY, r * 2, r * 1.1);
  drawLiquidBubbles(ctx, cx - r * 0.7, cx + r * 0.7, liquidY, cy + r, t, now);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy - r + 4);
  ctx.lineTo(cx - 15, neckY);
  ctx.lineTo(cx + 15, neckY);
  ctx.lineTo(cx + 15, cy - r + 4);
  ctx.stroke();
  ctx.strokeStyle = GLASS_LIGHT;
  ctx.beginPath();
  ctx.arc(cx - 4, cy - 2, r * 0.78, Math.PI * 0.75, Math.PI * 1.35);
  ctx.stroke();
  ctx.fillStyle = '#696b66';
  roundedRect(ctx, cx - 20, neckY - 5, 40, 11, 3);
  ctx.fill();
  ctx.restore();

  const outletX = w * 0.82;
  const outletY = profile.collectGas ? h * 0.36 : h * 0.48;
  ctx.save();
  ctx.strokeStyle = 'rgba(31,35,32,0.48)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + 7, neckY - 2);
  ctx.bezierCurveTo(cx + 40, neckY - 18, outletX - 45, neckY - 10, outletX, outletY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();

  if (profile.thermometer) {
    const mercury = smoothstep(0.25, 0.58, t);
    ctx.save();
    ctx.strokeStyle = 'rgba(31,35,32,0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 8, neckY - 25);
    ctx.lineTo(cx - 8, liquidY + 15);
    ctx.stroke();
    ctx.strokeStyle = '#c75d47';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, liquidY + 15);
    ctx.lineTo(cx - 8, liquidY + 15 - 65 * mercury);
    ctx.stroke();
    ctx.fillStyle = '#9b4b3c';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(reaction.conditionLabel ?? '温度控制', cx + 2, neckY - 19);
    ctx.restore();
  }

  if (profile.collectGas) {
    drawCollectionJar(ctx, outletX, outletY, w * 0.13, h * 0.29, t, reaction.palette.accent);
  } else {
    const hasLiquidProduct = reaction.products.some((item) => SUBSTANCES[item.formula]?.state === 'l');
    if (hasLiquidProduct) {
      const bw = w * 0.17;
      const top = h * 0.47;
      const bottom = h * 0.76;
      ctx.save();
      ctx.strokeStyle = GLASS;
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.moveTo(outletX - bw / 2, top);
      ctx.lineTo(outletX - bw / 2, bottom);
      ctx.lineTo(outletX + bw / 2, bottom);
      ctx.lineTo(outletX + bw / 2, top);
      ctx.stroke();
      ctx.fillStyle = rgba(reaction.palette.end, 0.35 + smoothstep(0.55, 0.9, t) * 0.25);
      ctx.fillRect(outletX - bw / 2 + 3, bottom - h * 0.12, bw - 6, h * 0.12 - 3);
      ctx.fillStyle = 'rgba(31,35,32,0.45)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('接收液', outletX, bottom + 15);
      ctx.restore();
    }
  }
}

function drawGasIntoLiquid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction,
  t: number,
  now: number,
) {
  const sourceX = w * 0.19;
  const sourceY = h * 0.26;
  const sourceW = w * 0.17;
  const sourceH = h * 0.30;
  const cx = w * 0.65;
  const bw = Math.min(w * 0.34, h * 0.48);
  const top = h * 0.26;
  const bottom = h * 0.78;
  const liquidTop = h * 0.45;
  const color = liquidColor(reaction, t);
  const gas = reaction.reactants.find((item) => SUBSTANCES[item.formula]?.state === 'g');

  drawTable(ctx, w, h * 0.84);
  ctx.save();
  roundedRect(ctx, sourceX - sourceW / 2, sourceY, sourceW, sourceH, 10);
  ctx.fillStyle = gas ? rgba(SUBSTANCES[gas.formula]?.color ?? '#8b999e', 0.20) : 'rgba(255,255,255,0.4)';
  ctx.fill();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(31,35,32,0.65)';
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(gas ? prettyFormula(gas.formula) : '气体', sourceX, sourceY + sourceH * 0.47);
  ctx.font = '10px sans-serif';
  ctx.fillText('气体来源', sourceX, sourceY + sourceH + 16);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(31,35,32,0.48)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sourceX + sourceW / 2, sourceY + 20);
  ctx.bezierCurveTo(w * 0.40, sourceY - 10, cx - bw * 0.1, top - 20, cx - bw * 0.1, bottom - 24);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - bw / 2, top);
  ctx.lineTo(cx - bw / 2, bottom);
  ctx.lineTo(cx + bw / 2, bottom);
  ctx.lineTo(cx + bw / 2, top);
  ctx.closePath();
  ctx.clip();
  const gradient = ctx.createLinearGradient(0, liquidTop, 0, bottom);
  gradient.addColorStop(0, rgba(color, 0.50));
  gradient.addColorStop(1, rgba(color, 0.84));
  ctx.fillStyle = gradient;
  ctx.fillRect(cx - bw / 2, liquidTop, bw, bottom - liquidTop);
  drawLiquidBubbles(ctx, 0, 0, liquidTop, bottom - 18, t, now, cx - bw * 0.1);
  if (reaction.effects.includes('precipitate')) {
    const settle = smoothstep(0.48, 0.88, t);
    const solidProduct = reaction.products.find((item) => SUBSTANCES[item.formula]?.state === 's');
    const precipColor = solidProduct
      ? SUBSTANCES[solidProduct.formula]?.color ?? reaction.palette.accent
      : reaction.palette.accent;
    ctx.fillStyle = rgba(precipColor, 0.72 * settle);
    ctx.beginPath();
    ctx.ellipse(cx, bottom - 8, bw * 0.40 * settle, 7 + settle * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - bw / 2, top);
  ctx.lineTo(cx - bw / 2, bottom);
  ctx.lineTo(cx + bw / 2, bottom);
  ctx.lineTo(cx + bw / 2, top);
  ctx.stroke();
  ctx.strokeStyle = GLASS_LIGHT;
  ctx.beginPath();
  ctx.moveTo(cx - bw / 2 + 7, top + 10);
  ctx.lineTo(cx - bw / 2 + 7, bottom - 12);
  ctx.stroke();
  ctx.restore();
}

function drawGasReaction(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction,
  profile: ExperimentProfile,
  t: number,
  now: number,
) {
  const cx = w * 0.5;
  const width = w * 0.38;
  const top = h * 0.16;
  const height = h * 0.60;
  const fill = mixHex(reaction.palette.start, reaction.palette.end, smoothstep(0.4, 0.78, t));
  drawTable(ctx, w, h * 0.84);
  drawBurner(ctx, cx, h * 0.79, t, now, profile.heat);

  ctx.save();
  roundedRect(ctx, cx - width / 2, top, width, height, 15);
  ctx.fillStyle = rgba(fill, 0.18 + smoothstep(0.38, 0.8, t) * 0.25);
  ctx.fill();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = GLASS_LIGHT;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2 + 9, top + 15);
  ctx.lineTo(cx - width / 2 + 9, top + height - 18);
  ctx.stroke();
  ctx.fillStyle = '#777b78';
  roundedRect(ctx, cx - width * 0.28, top - 6, width * 0.56, 10, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(31,35,32,0.42)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * width * 0.72, top + 35);
    ctx.lineTo(cx + side * width * 0.28, top + 35);
    ctx.lineTo(cx + side * width * 0.18, top + 70);
    ctx.stroke();
  }
  if (reaction.effects.includes('electric')) {
    const active = smoothstep(0.32, 0.5, t);
    ctx.strokeStyle = rgba('#70c9dc', 0.75 * active);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const x = cx - width * 0.28 + i * width * 0.07;
      const y = top + height * 0.38 + (i % 2 ? 8 : -8) + Math.sin(now / 70 + i) * 3;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawCombustion(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction,
  t: number,
) {
  const cx = w * 0.5;
  const width = w * 0.38;
  const top = h * 0.14;
  const height = h * 0.64;
  const allGas = reaction.reactants.every((item) => SUBSTANCES[item.formula]?.state === 'g');
  drawTable(ctx, w, h * 0.84);

  ctx.save();
  roundedRect(ctx, cx - width / 2, top, width, height, 15);
  ctx.fillStyle = rgba(mixHex(reaction.palette.start, reaction.palette.end, smoothstep(0.45, 0.85, t)), 0.17);
  ctx.fill();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = GLASS_LIGHT;
  ctx.beginPath();
  ctx.moveTo(cx - width / 2 + 9, top + 14);
  ctx.lineTo(cx - width / 2 + 9, top + height - 18);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(31,35,32,0.55)';
  ctx.fillStyle = 'rgba(31,35,32,0.10)';
  ctx.lineWidth = 3;
  if (allGas) {
    ctx.beginPath();
    ctx.moveTo(cx, top + height);
    ctx.lineTo(cx, h * 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.64, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx + width * 0.68, h * 0.44);
    ctx.lineTo(cx + 22, h * 0.61);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.62, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = rgba(reaction.palette.accent, 0.65);
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.615, 19, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWaterBath(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction,
  profile: ExperimentProfile,
  t: number,
  now: number,
) {
  const cx = w * 0.5;
  const bw = w * 0.48;
  const top = h * 0.36;
  const bottom = h * 0.75;
  const waterTop = h * 0.46;
  const tubeW = w * 0.18;
  const tubeTop = h * 0.13;
  const tubeBottom = h * 0.66;
  const color = liquidColor(reaction, t);

  drawTable(ctx, w, h * 0.84);
  const heatProfile: ExperimentHeat = 'burner';
  drawBurner(ctx, cx, h * 0.78, t, now, heatProfile);

  ctx.save();
  ctx.fillStyle = 'rgba(150,196,207,0.24)';
  ctx.fillRect(cx - bw / 2, waterTop, bw, bottom - waterTop);
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - bw / 2, top);
  ctx.lineTo(cx - bw / 2, bottom);
  ctx.lineTo(cx + bw / 2, bottom);
  ctx.lineTo(cx + bw / 2, top);
  ctx.stroke();
  ctx.fillStyle = 'rgba(31,35,32,0.42)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('热水浴', cx - bw / 2 + 8, waterTop + 16);
  ctx.restore();

  ctx.save();
  roundedRect(ctx, cx - tubeW / 2, tubeTop, tubeW, tubeBottom - tubeTop, tubeW / 2);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fill();
  ctx.save();
  roundedRect(ctx, cx - tubeW / 2 + 3, tubeTop + 3, tubeW - 6, tubeBottom - tubeTop - 6, tubeW / 2 - 3);
  ctx.clip();
  ctx.fillStyle = rgba(color, 0.62);
  ctx.fillRect(cx - tubeW / 2, h * 0.37, tubeW, tubeBottom - h * 0.37);
  if (profile.deposit === 'mirror') {
    const deposit = smoothstep(0.52, 0.88, t);
    const silver = ctx.createLinearGradient(cx - tubeW / 2, 0, cx + tubeW / 2, 0);
    silver.addColorStop(0, `rgba(117,124,126,${0.75 * deposit})`);
    silver.addColorStop(0.45, `rgba(237,241,240,${0.88 * deposit})`);
    silver.addColorStop(0.65, `rgba(151,159,161,${0.82 * deposit})`);
    silver.addColorStop(1, `rgba(90,97,99,${0.72 * deposit})`);
    ctx.fillStyle = silver;
    ctx.fillRect(cx - tubeW / 2 + 4, h * 0.37, tubeW - 8, tubeBottom - h * 0.37 - 4);
  }
  ctx.restore();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.6;
  roundedRect(ctx, cx - tubeW / 2, tubeTop, tubeW, tubeBottom - tubeTop, tubeW / 2);
  ctx.stroke();
  ctx.restore();
}

function drawPhotoReaction(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction,
  t: number,
  now: number,
) {
  const allGas = reaction.reactants.every((item) => SUBSTANCES[item.formula]?.state === 'g');
  const cx = w * 0.57;
  const width = allGas ? w * 0.34 : w * 0.20;
  const top = h * 0.20;
  const height = h * 0.56;
  const color = mixHex(reaction.palette.start, reaction.palette.end, smoothstep(0.42, 0.82, t));
  drawTable(ctx, w, h * 0.82);

  ctx.save();
  roundedRect(ctx, cx - width / 2, top, width, height, allGas ? 14 : width / 2);
  ctx.fillStyle = rgba(color, allGas ? 0.25 : 0.58);
  ctx.fill();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (!allGas && reaction.effects.includes('bubbles')) {
    ctx.save();
    roundedRect(ctx, cx - width / 2 + 3, top + 3, width - 6, height - 6, width / 2 - 3);
    ctx.clip();
    drawLiquidBubbles(ctx, cx - width * 0.3, cx + width * 0.3, top + height * 0.3, top + height - 8, t, now);
    ctx.restore();
  }
  ctx.restore();

  const light = smoothstep(0.24, 0.44, t);
  ctx.save();
  ctx.fillStyle = '#6c706c';
  roundedRect(ctx, w * 0.10, h * 0.15, w * 0.14, h * 0.09, 6);
  ctx.fill();
  ctx.fillStyle = rgba('#ffe8a6', 0.75 * light);
  roundedRect(ctx, w * 0.12, h * 0.17, w * 0.10, h * 0.05, 4);
  ctx.fill();
  ctx.strokeStyle = rgba('#e6bd58', 0.48 * light);
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.20);
    ctx.lineTo(cx - width * 0.35 + i * width * 0.11, top + height * 0.20 + i * 8);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(31,35,32,0.45)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('光源', w * 0.17, h * 0.29);
  ctx.restore();
}

function drawGasOverSolid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction,
  profile: ExperimentProfile,
  t: number,
  now: number,
) {
  const left = w * 0.13;
  const right = w * 0.87;
  const cy = h * 0.46;
  const radius = Math.max(20, Math.min(29, h * 0.065));
  const bedColor = mixHex(reaction.palette.start, reaction.palette.end, smoothstep(0.42, 0.82, t));
  drawTable(ctx, w, h * 0.82);
  drawBurner(ctx, w * 0.5, h * 0.72, t, now, profile.heat);

  ctx.save();
  roundedRect(ctx, left, cy - radius, right - left, radius * 2, radius);
  ctx.fillStyle = 'rgba(255,255,255,0.48)';
  ctx.fill();
  ctx.strokeStyle = GLASS;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.save();
  roundedRect(ctx, left + 3, cy - radius + 3, right - left - 6, radius * 2 - 6, radius - 3);
  ctx.clip();
  ctx.fillStyle = rgba(bedColor, 0.86);
  ctx.fillRect(w * 0.40, cy - radius, w * 0.20, radius * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 20; i += 1) {
    ctx.beginPath();
    ctx.arc(w * 0.41 + (i % 5) * w * 0.04, cy - radius * 0.55 + Math.floor(i / 5) * radius * 0.36, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  const flow = smoothstep(0.18, 0.34, t);
  for (let i = 0; i < 9; i += 1) {
    const travel = (now / 2600 + i / 9) % 1;
    const x = left + travel * (right - left);
    ctx.beginPath();
    ctx.arc(x, cy + Math.sin(i * 2.1 + now / 500) * radius * 0.28, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = rgba(i % 2 ? reaction.palette.accent : '#7ea9b5', 0.55 * flow);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = GLASS_LIGHT;
  ctx.beginPath();
  ctx.moveTo(left + 18, cy - radius * 0.55);
  ctx.lineTo(right - 18, cy - radius * 0.55);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(31,35,32,0.48)';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('反应气体 →', left + 34, cy - radius - 13);
  ctx.fillText('→ 出口产物', right - 38, cy - radius - 13);
  ctx.fillText(reaction.conditions.includes('催化剂') ? '催化剂床层' : '灼热固体层', w * 0.5, cy + radius + 22);
  ctx.restore();
}

/** 绘制需要专门装置的实验；普通溶液与电解沿用原有基础绘制。 */
export function drawSpecialApparatus(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  reaction: Reaction,
  profile: ExperimentProfile,
  t: number,
  now: number,
): boolean {
  switch (profile.scene) {
    case 'solidHeat':
      drawSolidHeat(ctx, w, h, reaction, profile, t, now);
      return true;
    case 'gasGenerator':
      drawGasGenerator(ctx, w, h, reaction, profile, t, now);
      return true;
    case 'gasIntoLiquid':
      drawGasIntoLiquid(ctx, w, h, reaction, t, now);
      return true;
    case 'gasReaction':
      drawGasReaction(ctx, w, h, reaction, profile, t, now);
      return true;
    case 'combustion':
      drawCombustion(ctx, w, h, reaction, t);
      return true;
    case 'waterBath':
      drawWaterBath(ctx, w, h, reaction, profile, t, now);
      return true;
    case 'photoReaction':
      drawPhotoReaction(ctx, w, h, reaction, t, now);
      return true;
    case 'gasOverSolid':
      drawGasOverSolid(ctx, w, h, reaction, profile, t, now);
      return true;
    case 'solution':
    case 'electrolysis':
      return false;
  }
}
