/**
 * Shared silky 60fps Starlight Orbital Transformation engine.
 * Used by both live stage/overlay (`petView.ts`) and gallery preview tiles (`stageEntry.ts`).
 *
 * Visual invariants:
 *  - ZERO double-exposure ghosting (always renders ONE crisp hand-drawn cel frame).
 *  - ZERO size fluctuation (locked 1.00x scale, foot-anchored inertial momentum only).
 *  - ZERO outer circular/dashed rings or fluorescent backdrop glows.
 *  - Preserves persona headpiece emblems: Gemini 4-point star (✦) vs Claude 6-ray starburst (✳).
 */

export type HandoffPersonaId = 'neon' | 'carbon' | 'helium' | 'hydrogen' | 'opus' | 'sonnet';

export const HANDOFF_DURATION_MS = 2200;
export const HANDOFF_PREVIEW_CYCLE_MS = 2950;
export const HANDOFF_OUTFIT_DURATION_MS = 2400;
export const HANDOFF_OUTFIT_PREVIEW_CYCLE_MS = 3150;
/** Exact 1:1 height match: normalized spin.webp (h=131, y=17..147) <-> daily & non-daily idle_open (h=131, y=17..147). */
export const NON_DAILY_SPIN_SCALE = 1.0;

export interface CuratedSpinSpec {
  readonly midIdx: number;
  readonly seq: ReadonlyArray<readonly [number, 0 | 1]>;
}

/**
 * Curated unified-direction (counter-clockwise) 360° turnaround sequences for all 6 personas:
 * front -> left 3/4 -> left profile -> rear-left -> full back -> rear-right -> right profile -> front-right 3/4 -> front.
 * Eliminates duplicate static frames, 135°–180° teleport cliffs, and opposite-direction reversals.
 */
export const HANDOFF_CURATED_SPIN: Record<HandoffPersonaId, CuratedSpinSpec> = {
  neon: {
    midIdx: 9,
    seq: [[0,0],[4,0],[5,0],[6,0],[7,0],[8,0],[9,0],[10,0],[11,0],[12,0],[13,0],[14,0],[15,0],[9,1],[8,1],[7,1],[6,1],[5,1],[0,0]],
  },
  carbon: {
    midIdx: 8,
    seq: [[0,0],[4,0],[5,0],[6,0],[7,0],[8,0],[9,0],[10,0],[11,0],[12,0],[10,1],[9,1],[8,1],[7,1],[6,1],[5,1],[0,0]],
  },
  helium: {
    midIdx: 6,
    seq: [[0,0],[4,1],[5,1],[6,1],[7,1],[8,1],[9,0],[10,0],[8,0],[7,0],[6,0],[5,0],[4,0],[3,0],[0,0]],
  },
  hydrogen: {
    midIdx: 8,
    seq: [[0,0],[3,1],[4,1],[5,1],[6,1],[7,1],[8,1],[9,1],[10,0],[11,0],[9,0],[8,0],[7,0],[6,0],[5,0],[4,0],[3,0],[0,0]],
  },
  opus: {
    midIdx: 6,
    seq: [[0,0],[5,0],[6,0],[7,0],[8,0],[9,0],[10,0],[11,0],[12,0],[7,1],[13,0],[14,0],[0,0]],
  },
  sonnet: {
    midIdx: 6,
    seq: [[0,0],[5,1],[6,1],[7,1],[8,1],[9,1],[10,0],[9,0],[8,0],[7,0],[6,0],[5,0],[0,0]],
  },
};

export const HANDOFF_PALETTES: Record<HandoffPersonaId, readonly [string, string, string, string]> = {
  neon: ['#8B7CFF', '#60A5FA', '#E0E7FF', '#FDE68A'],
  carbon: ['#F6C177', '#FDE68A', '#F472B6', '#C4B5FD'],
  helium: ['#38BDF8', '#6EE7B7', '#A5F3FC', '#E0F2FE'],
  hydrogen: ['#34D399', '#67E8F9', '#A7F3D0', '#FDE68A'],
  opus: ['#D97757', '#F6C177', '#FDE68A', '#FDA4AF'],
  sonnet: ['#FB7185', '#F6C177', '#FDE68A', '#FBCFE8'],
};

function isClaudeEmblem(pid: HandoffPersonaId): boolean {
  return pid === 'opus' || pid === 'sonnet';
}

function smoothstep01(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

function silkyTurn(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  const smoother = c * c * c * (c * (c * 6 - 15) + 10);
  return 0.54 * c + 0.46 * smoother;
}

export interface HandoffFramePlan {
  angleNorm: number;
  vel: number;
  swapped: boolean;
  renderMode: 'daily' | 'outfit' | 'silhouette' | 'weave-to-starlight' | 'weave-to-outfit';
  weaveProgress: number;
  weaveTarget: 'from' | 'to' | 'spin';
}

export function computeHandoffPhase(p: number): { angleNorm: number; vel: number; swapped: boolean } {
  const clamped = Math.max(0, Math.min(1, p));
  let angleNorm = 0;
  let vel = 0;
  if (clamped >= 0.04 && clamped <= 0.96) {
    const u = (clamped - 0.04) / 0.92;
    angleNorm = silkyTurn(u);
    vel = Math.sin(u * Math.PI);
  } else if (clamped > 0.96) {
    angleNorm = 1;
    vel = 0;
  }
  return { angleNorm, vel, swapped: angleNorm >= 0.50 };
}

/**
 * 4-case handoff choreography avoiding ANY daily-outfit flash during non-daily outfit transitions:
 *  - Daily <-> Daily: full-color 360° spin (unchanged)
 *  - Non-Daily <-> Non-Daily: weave -> pure starlight 360° silhouette -> weave to target outfit
 *  - Daily -> Non-Daily: turn & weave daily into starlight silhouette -> weave to target outfit
 *  - Non-Daily -> Daily: weave into starlight silhouette -> turn & weave into full-color daily
 */
export function computeOutfitHandoffState(
  p: number,
  fromNonDaily: boolean,
  toNonDaily: boolean,
): HandoffFramePlan {
  const clamped = Math.max(0, Math.min(1, p));
  if (!fromNonDaily && !toNonDaily) {
    const base = computeHandoffPhase(clamped);
    return { ...base, renderMode: 'daily', weaveProgress: -1, weaveTarget: 'spin' };
  }

  if (fromNonDaily && toNonDaily) {
    if (clamped < 0.05) {
      return { angleNorm: 0, vel: 0, swapped: false, renderMode: 'outfit', weaveProgress: -1, weaveTarget: 'from' };
    }
    if (clamped < 0.23) {
      return {
        angleNorm: 0,
        vel: 0,
        swapped: false,
        renderMode: 'weave-to-starlight',
        weaveProgress: smoothstep01((clamped - 0.05) / 0.18),
        weaveTarget: 'from',
      };
    }
    if (clamped < 0.77) {
      const u = (clamped - 0.23) / 0.54;
      const angleNorm = silkyTurn(u);
      return {
        angleNorm,
        vel: Math.sin(u * Math.PI),
        swapped: angleNorm >= 0.50,
        renderMode: 'silhouette',
        weaveProgress: -1,
        weaveTarget: 'spin',
      };
    }
    if (clamped < 0.95) {
      return {
        angleNorm: 1,
        vel: 0,
        swapped: true,
        renderMode: 'weave-to-outfit',
        weaveProgress: smoothstep01((clamped - 0.77) / 0.18),
        weaveTarget: 'to',
      };
    }
    return { angleNorm: 1, vel: 0, swapped: true, renderMode: 'outfit', weaveProgress: -1, weaveTarget: 'to' };
  }

  if (!fromNonDaily && toNonDaily) {
    if (clamped < 0.04) {
      return { angleNorm: 0, vel: 0, swapped: false, renderMode: 'daily', weaveProgress: -1, weaveTarget: 'spin' };
    }
    if (clamped < 0.77) {
      const u = (clamped - 0.04) / 0.73;
      const angleNorm = silkyTurn(u);
      const vel = Math.sin(u * Math.PI);
      const swapped = angleNorm >= 0.50;
      if (!swapped && angleNorm < 0.26) {
        return { angleNorm, vel, swapped, renderMode: 'daily', weaveProgress: -1, weaveTarget: 'spin' };
      }
      if (!swapped) {
        return {
          angleNorm,
          vel,
          swapped,
          renderMode: 'weave-to-starlight',
          weaveProgress: smoothstep01((angleNorm - 0.26) / 0.22),
          weaveTarget: 'spin',
        };
      }
      return { angleNorm, vel, swapped, renderMode: 'silhouette', weaveProgress: -1, weaveTarget: 'spin' };
    }
    if (clamped < 0.95) {
      return {
        angleNorm: 1,
        vel: 0,
        swapped: true,
        renderMode: 'weave-to-outfit',
        weaveProgress: smoothstep01((clamped - 0.77) / 0.18),
        weaveTarget: 'to',
      };
    }
    return { angleNorm: 1, vel: 0, swapped: true, renderMode: 'outfit', weaveProgress: -1, weaveTarget: 'to' };
  }

  // Non-Daily -> Daily
  if (clamped < 0.05) {
    return { angleNorm: 0, vel: 0, swapped: false, renderMode: 'outfit', weaveProgress: -1, weaveTarget: 'from' };
  }
  if (clamped < 0.23) {
    return {
      angleNorm: 0,
      vel: 0,
      swapped: false,
      renderMode: 'weave-to-starlight',
      weaveProgress: smoothstep01((clamped - 0.05) / 0.18),
      weaveTarget: 'from',
    };
  }
  if (clamped < 0.96) {
    const u = (clamped - 0.23) / 0.73;
    const angleNorm = silkyTurn(u);
    const vel = Math.sin(u * Math.PI);
    const swapped = angleNorm >= 0.50;
    if (!swapped) {
      return { angleNorm, vel, swapped, renderMode: 'silhouette', weaveProgress: -1, weaveTarget: 'spin' };
    }
    if (angleNorm < 0.74) {
      return {
        angleNorm,
        vel,
        swapped,
        renderMode: 'weave-to-outfit',
        weaveProgress: smoothstep01((angleNorm - 0.52) / 0.22),
        weaveTarget: 'spin',
      };
    }
    return { angleNorm, vel, swapped, renderMode: 'daily', weaveProgress: -1, weaveTarget: 'spin' };
  }
  return { angleNorm: 1, vel: 0, swapped: true, renderMode: 'daily', weaveProgress: -1, weaveTarget: 'spin' };
}

export function sampleCuratedSpin(
  pid: HandoffPersonaId,
  angleNorm: number,
  swapped: boolean,
): { frameIdx: number; flip: boolean; sub: number } {
  const cur = HANDOFF_CURATED_SPIN[pid] || HANDOFF_CURATED_SPIN.neon;
  const lastIdx = cur.seq.length - 1;
  let fPos = !swapped
    ? (angleNorm / 0.50) * cur.midIdx
    : cur.midIdx + ((angleNorm - 0.50) / 0.50) * (lastIdx - cur.midIdx);
  fPos = Math.max(0, Math.min(lastIdx, fPos));
  const kIdx = Math.max(0, Math.min(lastIdx, Math.round(fPos)));
  const sub = Math.max(-0.5, Math.min(0.5, fPos - kIdx));
  const entry = cur.seq[kIdx];
  return { frameIdx: entry[0], flip: entry[1] === 1, sub };
}

/**
 * 60fps 24-slice cylindrical surface-flow turnaround renderer.
 * Always draws ONE sharp frame with edge-pinned cos(u * pi/2) shift and foot-anchored shear.
 */
export function drawSilkyTurnaroundFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cols: number,
  frameIdx: number,
  flip: boolean,
  sub: number,
  vel: number,
  cx: number,
  footY: number,
  boxTop: number,
  boxSize: number,
): void {
  if (!img.naturalWidth || !img.naturalHeight) return;
  const safeCols = Math.max(1, cols);
  const idx = safeCols > 1 ? (((frameIdx % safeCols) + safeCols) % safeCols) : 0;
  const sw = img.naturalWidth / safeCols;
  const sh = img.naturalHeight;

  const frameBaseSx = idx * sw;
  const safeBaseSx = frameBaseSx + 0.5;
  const usableSw = Math.max(1, sw - 1);
  const localTop = boxTop - footY;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = 1;
  ctx.translate(cx, footY);
  if (vel > 0.002) {
    ctx.transform(1, 0, -vel * 0.022, 1, 0, 0);
  }
  if (flip) {
    ctx.scale(-1, 1);
  }

  if (vel <= 0.002) {
    ctx.drawImage(img, safeBaseSx, 0, usableSw, sh, -boxSize * 0.5, localTop, boxSize, boxSize);
    ctx.restore();
    return;
  }

  // Exact bijective contiguous edge-to-edge slices (zero overlap seams, zero neighbor-frame bleed)
  const SLICES = 24;
  const flipSign = flip ? -1 : 1;
  const maxShiftSrc = 3.2 * (sw / 160) * Math.min(1, vel * 1.4);
  const srcEdge = (k: number): number => {
    const u = (k / SLICES) * 2 - 1;
    return safeBaseSx + (k / SLICES) * usableSw + flipSign * sub * maxShiftSrc * Math.cos(u * Math.PI * 0.5);
  };
  const dstEdge = (k: number): number => Math.round(-boxSize * 0.5 + (k / SLICES) * boxSize);

  for (let i = 0; i < SLICES; i++) {
    const sx0 = srcEdge(i);
    const sx1 = srcEdge(i + 1);
    const dx0 = dstEdge(i);
    const dx1 = dstEdge(i + 1);
    if (sx1 > sx0 && dx1 > dx0) {
      ctx.drawImage(img, sx0, 0, sx1 - sx0, sh, dx0, localTop, dx1 - dx0, boxSize);
    }
  }
  ctx.restore();
}

// Dimension-keyed scratch canvas pool for zero-allocation Starlight Silhouette tinting & weave splits
// (avoids 256<->136 backing-store thrashing when main stage and gallery tiles animate simultaneously)
interface ScratchEntry {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}
const scratchPool = new Map<string, ScratchEntry>();
const MAX_SCRATCH_POOL = 6;

function ensureScratch(cw: number, ch: number): ScratchEntry | null {
  if (typeof document === 'undefined') return null;
  const key = `${cw}x${ch}`;
  let entry = scratchPool.get(key);
  if (!entry) {
    if (scratchPool.size >= MAX_SCRATCH_POOL) {
      const oldest = scratchPool.keys().next().value;
      if (oldest) scratchPool.delete(oldest);
    }
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    entry = { canvas, ctx };
    scratchPool.set(key, entry);
  }
  const { ctx } = entry;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, cw, ch);
  return entry;
}

type RgbTuple = readonly [number, number, number];

function hexToRgb(hex: string): RgbTuple {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const HANDOFF_PALETTES_RGB: Record<HandoffPersonaId, readonly [RgbTuple, RgbTuple, RgbTuple, RgbTuple]> = {
  neon: [hexToRgb(HANDOFF_PALETTES.neon[0]), hexToRgb(HANDOFF_PALETTES.neon[1]), hexToRgb(HANDOFF_PALETTES.neon[2]), hexToRgb(HANDOFF_PALETTES.neon[3])],
  carbon: [hexToRgb(HANDOFF_PALETTES.carbon[0]), hexToRgb(HANDOFF_PALETTES.carbon[1]), hexToRgb(HANDOFF_PALETTES.carbon[2]), hexToRgb(HANDOFF_PALETTES.carbon[3])],
  helium: [hexToRgb(HANDOFF_PALETTES.helium[0]), hexToRgb(HANDOFF_PALETTES.helium[1]), hexToRgb(HANDOFF_PALETTES.helium[2]), hexToRgb(HANDOFF_PALETTES.helium[3])],
  hydrogen: [hexToRgb(HANDOFF_PALETTES.hydrogen[0]), hexToRgb(HANDOFF_PALETTES.hydrogen[1]), hexToRgb(HANDOFF_PALETTES.hydrogen[2]), hexToRgb(HANDOFF_PALETTES.hydrogen[3])],
  opus: [hexToRgb(HANDOFF_PALETTES.opus[0]), hexToRgb(HANDOFF_PALETTES.opus[1]), hexToRgb(HANDOFF_PALETTES.opus[2]), hexToRgb(HANDOFF_PALETTES.opus[3])],
  sonnet: [hexToRgb(HANDOFF_PALETTES.sonnet[0]), hexToRgb(HANDOFF_PALETTES.sonnet[1]), hexToRgb(HANDOFF_PALETTES.sonnet[2]), hexToRgb(HANDOFF_PALETTES.sonnet[3])],
};

function mixRgbCss(a: RgbTuple, b: RgbTuple, t: number): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

function mixRgbaCss(a: RgbTuple, b: RgbTuple, t: number, alpha: number): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgba(${r},${g},${bl},${alpha})`;
}

function tintScratchToStarlight(
  sCtx: CanvasRenderingContext2D,
  cw: number,
  ch: number,
  p: number,
  angleNorm: number,
  fromPid: HandoffPersonaId,
  toPid: HandoffPersonaId,
  isLight: boolean,
): void {
  const pFrom = HANDOFF_PALETTES_RGB[fromPid] || HANDOFF_PALETTES_RGB.neon;
  const pTo = HANDOFF_PALETTES_RGB[toPid] || HANDOFF_PALETTES_RGB.neon;
  const colorMix = Math.max(0, Math.min(1, (angleNorm - 0.35) / 0.30));

  sCtx.save();
  sCtx.globalCompositeOperation = 'source-in';
  const grad = sCtx.createLinearGradient(0, ch * 0.08, 0, ch * 0.95);
  if (isLight) {
    grad.addColorStop(0, 'rgba(255,255,255,0.96)');
    grad.addColorStop(0.32, mixRgbaCss(pFrom[0], pTo[0], colorMix, 0.92));
    grad.addColorStop(0.75, mixRgbaCss(pFrom[1], pTo[1], colorMix, 0.94));
    grad.addColorStop(1, `rgba(${pTo[0][0]},${pTo[0][1]},${pTo[0][2]},0.96)`);
  } else {
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.30, mixRgbaCss(pFrom[2], pTo[2], colorMix, 0.96));
    grad.addColorStop(0.68, mixRgbaCss(pFrom[0], pTo[0], colorMix, 0.94));
    grad.addColorStop(1, mixRgbaCss(pFrom[1], pTo[1], colorMix, 0.90));
  }
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, cw, ch);

  // Subtle moving diagonal crystal sheen inside silhouette
  sCtx.globalCompositeOperation = 'source-atop';
  const bandX = (-0.4 + p * 1.8) * cw;
  const sheen = sCtx.createLinearGradient(bandX - cw * 0.22, 0, bandX + cw * 0.22, ch * 0.72);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, isLight ? 'rgba(255,255,255,0.48)' : 'rgba(255,255,255,0.58)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  sCtx.fillStyle = sheen;
  sCtx.fillRect(0, 0, cw, ch);
  sCtx.restore();
}

export interface HandoffCharacterOptions {
  cw: number;
  ch: number;
  p: number;
  plan: HandoffFramePlan;
  fromPid: HandoffPersonaId;
  toPid: HandoffPersonaId;
  spinImg: HTMLImageElement | null;
  spinCols: number;
  fromImg: HTMLImageElement | null;
  toImg: HTMLImageElement | null;
  isLight: boolean;
}

/**
 * Renders the single active handoff character frame cleanly across all 5 renderModes:
 * daily spin, full-color non-daily outfit, pure 3D starlight silhouette, and disjoint vertical weave splits.
 */
export function drawHandoffCharacter(
  ctx: CanvasRenderingContext2D,
  opts: HandoffCharacterOptions,
): boolean {
  const { cw, ch, p, plan, fromPid, toPid, spinImg, spinCols, fromImg, toImg, isLight } = opts;
  const activePid = (plan.swapped ? toPid : fromPid) as HandoffPersonaId;
  const outfitImg = plan.swapped ? (toImg || fromImg) : (fromImg || toImg);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const drawMatchedSpin = (targetCtx: CanvasRenderingContext2D, matchedToNonDaily: boolean): boolean => {
    if (!spinImg || !spinImg.naturalWidth || !spinImg.naturalHeight) return false;
    const { frameIdx, flip, sub } = sampleCuratedSpin(activePid, plan.angleNorm, plan.swapped);
    const boxSize = matchedToNonDaily ? cw * NON_DAILY_SPIN_SCALE : cw;
    const footY = ch * (147 / 160);
    const boxTop = matchedToNonDaily ? (footY - boxSize * (147 / 160)) : 0;
    drawSilkyTurnaroundFrame(targetCtx, spinImg, spinCols, frameIdx, flip, sub, plan.vel, cw * 0.5, footY, boxTop, boxSize);
    return true;
  };

  if (plan.renderMode === 'daily') {
    const ok = drawMatchedSpin(ctx, false);
    if (!ok && outfitImg) {
      ctx.drawImage(outfitImg, 0, 0, cw, ch);
      ctx.restore();
      return true;
    }
    ctx.restore();
    return ok;
  }

  if (plan.renderMode === 'outfit') {
    if (outfitImg) {
      ctx.drawImage(outfitImg, 0, 0, cw, ch);
      ctx.restore();
      return true;
    }
    ctx.restore();
    return false;
  }

  const scratch = ensureScratch(cw, ch);
  if (!scratch) {
    if (outfitImg) {
      ctx.drawImage(outfitImg, 0, 0, cw, ch);
      ctx.restore();
      return true;
    }
    ctx.restore();
    return false;
  }
  const sCtx = scratch.ctx;
  const sCanvas = scratch.canvas;

  if (plan.renderMode === 'silhouette') {
    let drewMask = drawMatchedSpin(sCtx, true);
    if (!drewMask && outfitImg) {
      sCtx.drawImage(outfitImg, 0, 0, cw, ch);
      drewMask = true;
    }
    if (!drewMask) {
      ctx.restore();
      return false;
    }
    tintScratchToStarlight(sCtx, cw, ch, p, plan.angleNorm, fromPid, toPid, isLight);
    ctx.drawImage(sCanvas, 0, 0);
    ctx.restore();
    return true;
  }

  // Disjoint vertical weave split ('weave-to-starlight' | 'weave-to-outfit')
  const useSpinSource = plan.weaveTarget === 'spin';
  const baseImg = plan.weaveTarget === 'from'
    ? (fromImg || toImg)
    : plan.weaveTarget === 'to'
      ? (toImg || fromImg)
      : outfitImg;

  let drewMask = false;
  if (useSpinSource) {
    drewMask = drawMatchedSpin(sCtx, true);
  }
  if (!drewMask && baseImg) {
    sCtx.drawImage(baseImg, 0, 0, cw, ch);
    drewMask = true;
  }
  if (!drewMask) {
    ctx.restore();
    return false;
  }
  tintScratchToStarlight(sCtx, cw, ch, p, plan.angleNorm, fromPid, toPid, isLight);

  const topY = ch * (17 / 160);
  const footY = ch * (147 / 160);
  const wp = Math.max(0, Math.min(1, plan.weaveProgress));
  const splitY = Math.round(footY - wp * (footY - topY));

  const drawColorHalf = () => {
    if (useSpinSource && drawMatchedSpin(ctx, true)) return;
    if (baseImg) ctx.drawImage(baseImg, 0, 0, cw, ch);
  };

  // Top strictly disjoint region [0, splitY)
  if (splitY > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, cw, splitY);
    ctx.clip();
    if (plan.renderMode === 'weave-to-starlight') drawColorHalf();
    else ctx.drawImage(sCanvas, 0, 0);
    ctx.restore();
  }

  // Bottom strictly disjoint region [splitY, ch)
  if (splitY < ch) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, splitY, cw, ch - splitY);
    ctx.clip();
    if (plan.renderMode === 'weave-to-starlight') ctx.drawImage(sCanvas, 0, 0);
    else drawColorHalf();
    ctx.restore();
  }

  ctx.restore();
  return true;
}

// ---------------------------------------------------------------------------
// Deterministic 4-layer 3D depth-sorted starlight particle field
// ---------------------------------------------------------------------------

interface OrbitPlane {
  roll: number;
  cosRoll: number;
  sinRoll: number;
  yRatio: number;
  rx: number;
  ry: number;
  dir: number;
}

interface CometSeed {
  plane: OrbitPlane;
  baseTheta: number;
  speed: number;
  radiusMul: number;
  yBias: number;
  size: number;
  colorIdx: number;
  trailLen: number;
  sparkleFreq: number;
  phase: number;
  isEmblem: boolean;
}

interface MoteSeed {
  baseTheta: number;
  turns: number;
  startDelay: number;
  lifeSpan: number;
  rx: number;
  size: number;
  colorIdx: number;
  twinkleFreq: number;
  phase: number;
  kind: 'star' | 'diamond' | 'dot';
}

interface VeilSeed {
  xOff: number;
  yPhase: number;
  size: number;
  colorIdx: number;
  sparkle: number;
}

interface BurstSeed {
  theta: number;
  cosTheta26: number;
  yStart: number;
  driftX: number;
  driftY: number;
  size: number;
  colorIdx: number;
  delay: number;
  isEmblem: boolean;
}

interface SweepSeed {
  xOff: number;
  yOff: number;
  size: number;
  colorIdx: number;
  phase: number;
}

interface ParticleField {
  comets: CometSeed[];
  motes: MoteSeed[];
  veil: VeilSeed[];
  bursts: BurstSeed[];
  swapSweep: SweepSeed[];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeOrbitPlane(roll: number, yRatio: number, rx: number, ry: number, dir: number): OrbitPlane {
  return { roll, cosRoll: Math.cos(roll), sinRoll: Math.sin(roll), yRatio, rx, ry, dir };
}

function buildParticleField(seed = 202612): ParticleField {
  const rnd = mulberry32(seed);
  const planes: OrbitPlane[] = [
    makeOrbitPlane(0.34, 0.42, 76, 22, 1),
    makeOrbitPlane(-0.30, 0.56, 68, 19, 1),
    makeOrbitPlane(0.10, 0.72, 58, 14, -1),
  ];

  const comets: CometSeed[] = [];
  for (let i = 0; i < 18; i++) {
    const plane = planes[i % planes.length];
    comets.push({
      plane,
      baseTheta: (i / 18) * Math.PI * 2 + rnd() * 0.35,
      speed: 1.75 + rnd() * 0.50,
      radiusMul: 0.88 + rnd() * 0.24,
      yBias: (rnd() - 0.5) * 16,
      size: 3.6 + rnd() * 2.6,
      colorIdx: i % 4,
      trailLen: 0.56 + rnd() * 0.28,
      sparkleFreq: 7 + rnd() * 6,
      phase: rnd() * Math.PI * 2,
      isEmblem: i % 3 === 0,
    });
  }

  const motes: MoteSeed[] = [];
  for (let i = 0; i < 36; i++) {
    motes.push({
      baseTheta: (i % 2 === 0 ? 0 : Math.PI) + rnd() * 1.4,
      turns: 1.55 + rnd() * 1.05,
      startDelay: rnd() * 0.42,
      lifeSpan: 0.48 + rnd() * 0.38,
      rx: 44 + rnd() * 38,
      size: 1.6 + rnd() * 2.5,
      colorIdx: i % 4,
      twinkleFreq: 9 + rnd() * 9,
      phase: rnd() * Math.PI * 2,
      kind: i % 4 === 0 ? 'star' : (i % 4 === 1 ? 'diamond' : 'dot'),
    });
  }

  const veil: VeilSeed[] = [];
  for (let i = 0; i < 26; i++) {
    veil.push({
      xOff: (rnd() - 0.5) * 74,
      yPhase: rnd(),
      size: 2.0 + rnd() * 2.8,
      colorIdx: i % 4,
      sparkle: rnd() * Math.PI * 2,
    });
  }

  const bursts: BurstSeed[] = [];
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + (rnd() - 0.5) * 0.22;
    bursts.push({
      theta: ang,
      cosTheta26: Math.cos(ang) * 26,
      yStart: 0.18 + rnd() * 0.62,
      driftX: Math.cos(ang) * (36 + rnd() * 36),
      driftY: -18 - rnd() * 32,
      size: 3.1 + rnd() * 3.1,
      colorIdx: i % 4,
      delay: rnd() * 0.08,
      isEmblem: i % 2 === 0,
    });
  }

  const swapSweep: SweepSeed[] = [];
  for (let i = 0; i < 16; i++) {
    swapSweep.push({
      xOff: (rnd() - 0.5) * 68,
      yOff: (rnd() - 0.5) * 26,
      size: 2.2 + rnd() * 2.5,
      colorIdx: i % 4,
      phase: rnd() * Math.PI * 2,
    });
  }

  return { comets, motes, veil, bursts, swapSweep };
}

const PARTICLE_FIELD = buildParticleField(202612);
const HALF_SQRT3 = Math.sqrt(3) * 0.5;

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string,
  alpha: number,
): void {
  if (alpha <= 0.01 || r <= 0.4) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  const k = r * 0.16;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(k, -k, r, 0);
  ctx.quadraticCurveTo(k, k, 0, r);
  ctx.quadraticCurveTo(-k, k, -r, 0);
  ctx.quadraticCurveTo(-k, -k, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.92));
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.5, r * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawClaudeStarburst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  color: string,
  alpha: number,
): void {
  if (alpha <= 0.01 || r <= 0.4) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.9, r * 0.24);
  ctx.lineCap = 'round';
  const rx = 0.5 * r;
  const ry = HALF_SQRT3 * r;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.moveTo(-rx, -ry);
  ctx.lineTo(rx, ry);
  ctx.moveTo(rx, -ry);
  ctx.lineTo(-rx, ry);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.6, r * 0.28), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDiamond(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number,
): void {
  if (alpha <= 0.01 || r <= 0.4) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.25);
  ctx.lineTo(r * 0.72, 0);
  ctx.lineTo(0, r * 1.25);
  ctx.lineTo(-r * 0.72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Reusable flat typed buffer for comet trail segments (stride 4: x, y, z, frac) -> zero GC per frame
const TRAIL_BUF = new Float32Array(14 * 4);

function drawSmoothCometTrailBuf(
  ctx: CanvasRenderingContext2D,
  count: number,
  baseWidth: number,
  col: string,
  baseAlpha: number,
  minWidth: number,
): void {
  if (count < 2) return;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const lastSeg = count - 2;
  for (let i = 0; i < count - 1; i++) {
    const o0 = i * 4;
    const o1 = o0 + 4;
    const x0 = TRAIL_BUF[o0];
    const y0 = TRAIL_BUF[o0 + 1];
    const x1 = TRAIL_BUF[o1];
    const y1 = TRAIL_BUF[o1 + 1];
    const z1 = TRAIL_BUF[o1 + 2];
    const frac = TRAIL_BUF[o1 + 3];
    const startX = i === 0 ? x0 : (TRAIL_BUF[o0 - 4] + x0) * 0.5;
    const startY = i === 0 ? y0 : (TRAIL_BUF[o0 - 3] + y0) * 0.5;
    let endX: number;
    let endY: number;
    if (i === lastSeg) {
      endX = x1;
      endY = y1;
    } else {
      const o2 = o1 + 4;
      endX = (x1 + TRAIL_BUF[o2]) * 0.5;
      endY = (y1 + TRAIL_BUF[o2 + 1]) * 0.5;
    }
    const depthK = 0.66 + 0.34 * ((z1 + 1) * 0.5);
    ctx.lineWidth = Math.max(minWidth, baseWidth * frac * depthK);
    ctx.globalAlpha = baseAlpha * frac * frac;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(x0, y0, endX, endY);
    ctx.stroke();
  }
  ctx.restore();
}

export interface HandoffParticleOptions {
  cx: number;
  footY: number;
  scale: number;
  p: number;
  angleNorm: number;
  fromPid: HandoffPersonaId;
  toPid: HandoffPersonaId;
  pass: 'back' | 'front';
  weaveProgress?: number;
}

export function drawHandoffParticleLayer(
  ctx: CanvasRenderingContext2D,
  opts: HandoffParticleOptions,
): void {
  const { cx, footY, scale, p, angleNorm, fromPid, toPid, pass, weaveProgress = -1 } = opts;
  const frontPass = pass === 'front';
  const pFrom = HANDOFF_PALETTES[fromPid] || HANDOFF_PALETTES.neon;
  const pTo = HANDOFF_PALETTES[toPid] || HANDOFF_PALETTES.neon;
  const pFromRgb = HANDOFF_PALETTES_RGB[fromPid] || HANDOFF_PALETTES_RGB.neon;
  const pToRgb = HANDOFF_PALETTES_RGB[toPid] || HANDOFF_PALETTES_RGB.neon;
  const swapped = angleNorm >= 0.50;
  const activePid = swapped ? toPid : fromPid;
  const activeClaude = isClaudeEmblem(activePid);
  const targetClaude = isClaudeEmblem(toPid);
  const colorMix = Math.max(0, Math.min(1, (angleNorm - 0.38) / 0.24));
  const blended0 = colorMix <= 0 ? pFrom[0] : colorMix >= 1 ? pTo[0] : mixRgbCss(pFromRgb[0], pToRgb[0], colorMix);
  const blended1 = colorMix <= 0 ? pFrom[1] : colorMix >= 1 ? pTo[1] : mixRgbCss(pFromRgb[1], pToRgb[1], colorMix);
  const blended2 = colorMix <= 0 ? pFrom[2] : colorMix >= 1 ? pTo[2] : mixRgbCss(pFromRgb[2], pToRgb[2], colorMix);
  const blended3 = colorMix <= 0 ? pFrom[3] : colorMix >= 1 ? pTo[3] : mixRgbCss(pFromRgb[3], pToRgb[3], colorMix);
  const blended: readonly [string, string, string, string] = [blended0, blended1, blended2, blended3];

  const envIn = Math.min(1, p / 0.12);
  const envOut = p > 0.82 ? 1 - Math.pow((p - 0.82) / 0.18, 1.35) : 1;
  const masterAlpha = envIn * envOut;

  const pinchArg = (angleNorm - 0.50) / 0.16;
  const pinch = Math.exp(-(pinchArg * pinchArg));
  const bloom = p > 0.56 ? Math.pow((p - 0.56) / 0.44, 1.45) * 0.45 : 0;
  const radiusFactor = 1.0 - pinch * 0.16 + bloom;
  const minLineW = 0.7 * Math.min(1, scale);
  const twoPi = Math.PI * 2;
  const twoPiP = twoPi * p;

  if (masterAlpha > 0.01) {
    // Layer 1: 18 Orbital Star-Comets across 3 counter-tilted 3D planes
    const trailAlpha = masterAlpha * (frontPass ? 0.85 : 0.42);
    const headBaseAlpha = masterAlpha * (frontPass ? 0.98 : 0.48);
    const segs = 12;
    const invSegs = 1 / segs;
    const bloomRy = 0.92 + bloom * 0.28;
    const bloomTrail = 0.72 + 0.48 * (1 - bloom);
    const bloomShiftY = bloom * 16;

    for (let ci = 0; ci < PARTICLE_FIELD.comets.length; ci++) {
      const c = PARTICLE_FIELD.comets[ci];
      const pl = c.plane;
      const cr = pl.cosRoll;
      const sr = pl.sinRoll;
      const rx = pl.rx * scale * c.radiusMul * radiusFactor;
      const ry = pl.ry * scale * c.radiusMul * bloomRy;
      const baseY = footY + (-124 * (1 - pl.yRatio) + c.yBias - bloomShiftY) * scale;
      const thetaHead = c.baseTheta + pl.dir * twoPiP * c.speed;
      const col = blended[c.colorIdx];
      const twinkle = 0.74 + 0.26 * Math.sin(twoPiP * c.sparkleFreq + c.phase);

      const dt = (c.trailLen * bloomTrail) * invSegs;
      const dirDt = pl.dir * dt;
      let runCount = 0;
      const trailBaseW = c.size * 0.62 * scale;
      for (let s = 0; s <= segs; s++) {
        const th = thetaHead - s * dirDt;
        const cth = Math.cos(th);
        const sth = Math.sin(th);
        const lx = cth * rx;
        const ly = sth * ry;
        const inThisPass = frontPass ? sth >= -0.02 : sth < 0.02;
        if (inThisPass) {
          const off = runCount * 4;
          TRAIL_BUF[off] = cx + lx * cr - ly * sr;
          TRAIL_BUF[off + 1] = baseY + lx * sr + ly * cr;
          TRAIL_BUF[off + 2] = sth;
          TRAIL_BUF[off + 3] = 1 - s * invSegs;
          runCount += 1;
        } else if (runCount > 0) {
          if (runCount >= 2) {
            drawSmoothCometTrailBuf(ctx, runCount, trailBaseW, col, trailAlpha, minLineW);
          }
          runCount = 0;
        }
      }
      if (runCount >= 2) {
        drawSmoothCometTrailBuf(ctx, runCount, trailBaseW, col, trailAlpha, minLineW);
      }

      const hc = Math.cos(thetaHead);
      const hs = Math.sin(thetaHead);
      const headInPass = frontPass ? hs >= 0 : hs < 0;
      if (headInPass) {
        const hlx = hc * rx;
        const hly = hs * ry;
        const hx = cx + hlx * cr - hly * sr;
        const hy = baseY + hlx * sr + hly * cr;
        const depthK = 0.70 + 0.44 * ((hs + 1) * 0.5);
        const r = c.size * scale * depthK * twinkle;
        const a = headBaseAlpha * twinkle;
        if (c.isEmblem && activeClaude) {
          drawClaudeStarburst(ctx, hx, hy, r * 1.15, p * 4 + c.phase, col, a);
        } else {
          drawFourPointStar(ctx, hx, hy, r * 1.25, p * 2.5 + c.phase, col, a);
        }
      }
    }

    // Layer 2: 36 Ascending Helical Stardust Motes
    const motePassAlpha = frontPass ? 0.94 : 0.44;
    for (let mi = 0; mi < PARTICLE_FIELD.motes.length; mi++) {
      const m = PARTICLE_FIELD.motes[mi];
      const localP = (p - m.startDelay) / m.lifeSpan;
      if (localP <= 0 || localP >= 1) continue;
      const theta = m.baseTheta + localP * twoPi * m.turns;
      const z = Math.sin(theta);
      if (frontPass ? z < 0 : z >= 0) continue;

      const mAlpha = Math.sin(localP * Math.PI);
      const rx = m.rx * scale * (0.85 + 0.35 * localP) * radiusFactor;
      const x = cx + Math.cos(theta) * rx;
      const y = footY + (-4 - localP * 136 + z * 9) * scale;
      const depthK = 0.68 + 0.44 * ((z + 1) * 0.5);
      const tw = 0.55 + 0.45 * Math.sin(twoPiP * m.twinkleFreq + m.phase);
      const a = mAlpha * tw * motePassAlpha;
      const col = blended[m.colorIdx];
      const r = m.size * scale * depthK;

      if (m.kind === 'star') {
        if (activeClaude) {
          drawClaudeStarburst(ctx, x, y, r * 1.4, localP * 3, col, a);
        } else {
          drawFourPointStar(ctx, x, y, r * 1.6, localP * 2, col, a);
        }
      } else if (m.kind === 'diamond') {
        drawDiamond(ctx, x, y, r * 1.25, col, a);
      } else {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, twoPi);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = a * 0.84;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.48, 0, twoPi);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  if (!frontPass) return;

  // Layer 3: 26 Rising 180° Metamorphosis Starlight Veil Particles (discrete stars, zero fog)
  const topGuideY = footY - 113.6 * scale;
  if (angleNorm > 0.40 && angleNorm < 0.62) {
    const vp = (angleNorm - 0.40) / 0.22;
    const vEnv = Math.sin(vp * Math.PI);
    const sweepY = footY - vp * 124 * scale;
    const xMul = scale * (0.65 + 0.35 * (1 - vEnv * 0.4));
    const maxPy = footY + 6 * scale;
    const minPy = topGuideY - 22 * scale;
    const rScale = scale * (activeClaude ? (1.1 + vEnv * 0.5) : (1.2 + vEnv * 0.6));
    const rot = activeClaude ? vp * 2.5 : vp * 2;
    for (let vi = 0; vi < PARTICLE_FIELD.veil.length; vi++) {
      const s = PARTICLE_FIELD.veil[vi];
      const py = sweepY + (s.yPhase - 0.5) * 44 * scale;
      if (py > maxPy || py < minPy) continue;
      const tw = 0.5 + 0.5 * Math.sin(vp * Math.PI * 5 + s.sparkle);
      const col = blended[s.colorIdx];
      const px = cx + s.xOff * xMul;
      if (activeClaude) {
        drawClaudeStarburst(ctx, px, py, s.size * rScale, rot, col, vEnv * tw * 0.96);
      } else {
        drawFourPointStar(ctx, px, py, s.size * rScale, rot, col, vEnv * tw * 0.96);
      }
    }
  }

  // Crisp horizontal shimmer line & twinkling micro-stars tracking the active bottom-to-top weave scanline
  if (weaveProgress >= 0 && weaveProgress <= 1) {
    const wEnv = Math.sin(weaveProgress * Math.PI);
    const weaveY = footY - weaveProgress * 108 * scale;
    const halfW = 38 * scale;
    const lineGrad = ctx.createLinearGradient(cx - halfW, weaveY, cx + halfW, weaveY);
    lineGrad.addColorStop(0, 'rgba(255,255,255,0)');
    lineGrad.addColorStop(0.5, `rgba(255,255,255,${(wEnv * 0.92).toFixed(3)})`);
    lineGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.fillStyle = lineGrad;
    ctx.fillRect(cx - halfW, weaveY - 0.8 * scale, halfW * 2, 1.6 * scale);
    ctx.restore();

    const sweepPalette = angleNorm >= 0.50 ? pTo : pFrom;
    const sweepClaude = isClaudeEmblem(angleNorm >= 0.50 ? toPid : fromPid);
    const rMul = 0.82 * scale * (0.8 + wEnv * 0.55);
    const yScale = (12 / 26) * scale;
    for (let i = 0; i < 14; i++) {
      const s = PARTICLE_FIELD.swapSweep[i];
      const tw = 0.55 + 0.45 * Math.sin(weaveProgress * Math.PI * 6 + s.phase);
      const px = cx + s.xOff * scale;
      const py = weaveY + s.yOff * yScale;
      const col = sweepPalette[s.colorIdx];
      const sr = s.size * rMul;
      if (sweepClaude) {
        drawClaudeStarburst(ctx, px, py, sr, weaveProgress * 3.5 + s.phase, col, wEnv * tw * 0.96);
      } else {
        drawFourPointStar(ctx, px, py, sr, weaveProgress * 2.8 + s.phase, col, wEnv * tw * 0.96);
      }
    }
  }

  // Layer 4: 16 Post-180° Reveal Tangential Sparkles
  if (angleNorm > 0.48 && p < 0.97) {
    for (let bi = 0; bi < PARTICLE_FIELD.bursts.length; bi++) {
      const b = PARTICLE_FIELD.bursts[bi];
      const bp = (p - 0.48 - b.delay) / 0.42;
      if (bp <= 0 || bp >= 1) continue;
      const easeOut = 1 - Math.pow(1 - bp, 2.6);
      const a = Math.sin(bp * Math.PI) * 0.94;
      const x = cx + (b.cosTheta26 + b.driftX * easeOut) * scale;
      const y = footY + (-116 * b.yStart + b.driftY * easeOut) * scale;
      const col = pTo[b.colorIdx];
      const r = b.size * scale * (1.15 - bp * 0.42);
      if (b.isEmblem && targetClaude) {
        drawClaudeStarburst(ctx, x, y, r, bp * 3.2, col, a);
      } else {
        drawFourPointStar(ctx, x, y, r * 1.15, bp * 2.4, col, a);
      }
    }
  }
}
