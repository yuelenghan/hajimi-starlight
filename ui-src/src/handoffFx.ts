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
/** Exact height match: daily spin.webp (h=142, y=7..149) -> non-daily idle_open (h=135, y=15..150). */
export const NON_DAILY_SPIN_SCALE = 135 / 142;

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

// Reusable scratch canvas for zero-allocation Starlight Silhouette tinting & weave splits
let scratchCanvas: HTMLCanvasElement | null = null;
let scratchCtx: CanvasRenderingContext2D | null = null;

function ensureScratch(cw: number, ch: number): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!scratchCanvas) {
    scratchCanvas = document.createElement('canvas');
    scratchCtx = scratchCanvas.getContext('2d');
  }
  if (!scratchCanvas || !scratchCtx) return null;
  if (scratchCanvas.width !== cw || scratchCanvas.height !== ch) {
    scratchCanvas.width = cw;
    scratchCanvas.height = ch;
  }
  scratchCtx.setTransform(1, 0, 0, 1, 0, 0);
  scratchCtx.globalCompositeOperation = 'source-over';
  scratchCtx.globalAlpha = 1;
  scratchCtx.clearRect(0, 0, cw, ch);
  return scratchCtx;
}

function rgbaFromHex(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function mixRgbTuple(hexA: string, hexB: string, t: number): [number, number, number] {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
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
  const pFrom = HANDOFF_PALETTES[fromPid] || HANDOFF_PALETTES.neon;
  const pTo = HANDOFF_PALETTES[toPid] || HANDOFF_PALETTES.neon;
  const colorMix = Math.max(0, Math.min(1, (angleNorm - 0.35) / 0.30));
  const c0 = mixRgbTuple(pFrom[0], pTo[0], colorMix);
  const c1 = mixRgbTuple(pFrom[1], pTo[1], colorMix);
  const c2 = mixRgbTuple(pFrom[2], pTo[2], colorMix);

  sCtx.save();
  sCtx.globalCompositeOperation = 'source-in';
  const grad = sCtx.createLinearGradient(0, ch * 0.08, 0, ch * 0.95);
  if (isLight) {
    grad.addColorStop(0, 'rgba(255,255,255,0.96)');
    grad.addColorStop(0.32, `rgba(${c0[0]},${c0[1]},${c0[2]},0.92)`);
    grad.addColorStop(0.75, `rgba(${c1[0]},${c1[1]},${c1[2]},0.94)`);
    grad.addColorStop(1, rgbaFromHex(pTo[0], 0.96));
  } else {
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.30, `rgba(${c2[0]},${c2[1]},${c2[2]},0.96)`);
    grad.addColorStop(0.68, `rgba(${c0[0]},${c0[1]},${c0[2]},0.94)`);
    grad.addColorStop(1, `rgba(${c1[0]},${c1[1]},${c1[2]},0.90)`);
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
    const footY = matchedToNonDaily ? ch * (150 / 160) : ch * (149 / 160);
    const boxTop = matchedToNonDaily ? (footY - boxSize * (149 / 160)) : 0;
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

  const sCtx = ensureScratch(cw, ch);
  if (!sCtx || !scratchCanvas) {
    if (outfitImg) {
      ctx.drawImage(outfitImg, 0, 0, cw, ch);
      ctx.restore();
      return true;
    }
    ctx.restore();
    return false;
  }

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
    ctx.drawImage(scratchCanvas, 0, 0);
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

  const topY = ch * (15 / 160);
  const footY = ch * (150 / 160);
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
    else ctx.drawImage(scratchCanvas, 0, 0);
    ctx.restore();
  }

  // Bottom strictly disjoint region [splitY, ch)
  if (splitY < ch) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, splitY, cw, ch - splitY);
    ctx.clip();
    if (plan.renderMode === 'weave-to-starlight') ctx.drawImage(scratchCanvas, 0, 0);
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

function buildParticleField(seed = 202612): ParticleField {
  const rnd = mulberry32(seed);
  const planes: OrbitPlane[] = [
    { roll: 0.34, yRatio: 0.42, rx: 76, ry: 22, dir: 1 },
    { roll: -0.30, yRatio: 0.56, rx: 68, ry: 19, dir: 1 },
    { roll: 0.10, yRatio: 0.72, rx: 58, ry: 14, dir: -1 },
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

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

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
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
  ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
  ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
  ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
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
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * -r, Math.sin(a) * -r);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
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

interface TrailPt {
  x: number;
  y: number;
  z: number;
  frac: number;
}

function drawSmoothCometTrail(
  ctx: CanvasRenderingContext2D,
  pts: TrailPt[],
  baseWidth: number,
  col: string,
  baseAlpha: number,
  minWidth: number,
): void {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const pNext = i + 2 < pts.length ? pts[i + 2] : p1;
    const midX = (p1.x + pNext.x) * 0.5;
    const midY = (p1.y + pNext.y) * 0.5;
    const startX = i === 0 ? p0.x : (pts[i - 1].x + p0.x) * 0.5;
    const startY = i === 0 ? p0.y : (pts[i - 1].y + p0.y) * 0.5;
    const frac = p1.frac;
    const depthK = 0.66 + 0.34 * ((p1.z + 1) * 0.5);
    ctx.lineWidth = Math.max(minWidth, baseWidth * frac * depthK);
    ctx.globalAlpha = baseAlpha * frac * frac;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(p0.x, p0.y, i === pts.length - 2 ? p1.x : midX, i === pts.length - 2 ? p1.y : midY);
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
  const swapped = angleNorm >= 0.50;
  const activePid = swapped ? toPid : fromPid;
  const activeClaude = isClaudeEmblem(activePid);
  const targetClaude = isClaudeEmblem(toPid);
  const colorMix = Math.max(0, Math.min(1, (angleNorm - 0.38) / 0.24));
  const paletteColor = (idx: number) => mixColor(pFrom[idx % 4], pTo[idx % 4], colorMix);

  const envIn = Math.min(1, p / 0.12);
  const envOut = p > 0.82 ? 1 - Math.pow((p - 0.82) / 0.18, 1.35) : 1;
  const masterAlpha = envIn * envOut;

  const pinch = Math.exp(-Math.pow((angleNorm - 0.50) / 0.16, 2));
  const bloom = p > 0.56 ? Math.pow((p - 0.56) / 0.44, 1.45) * 0.45 : 0;
  const radiusFactor = 1.0 - pinch * 0.16 + bloom;
  const minLineW = 0.7 * Math.min(1, scale);

  const projectOrbit = (theta: number, rx: number, ry: number, roll: number, baseY: number) => {
    const lx = Math.cos(theta) * rx;
    const ly = Math.sin(theta) * ry;
    const lz = Math.sin(theta);
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    return {
      x: cx + lx * cr - ly * sr,
      y: baseY + lx * sr + ly * cr,
      z: lz,
    };
  };

  if (masterAlpha > 0.01) {
    // Layer 1: 18 Orbital Star-Comets across 3 counter-tilted 3D planes
    for (const c of PARTICLE_FIELD.comets) {
      const pl = c.plane;
      const rx = pl.rx * scale * c.radiusMul * radiusFactor;
      const ry = pl.ry * scale * c.radiusMul * (0.92 + bloom * 0.28);
      const baseY = footY + (-124 * (1 - pl.yRatio) + c.yBias - bloom * 16) * scale;
      const thetaHead = c.baseTheta + pl.dir * p * Math.PI * 2 * c.speed;
      const col = paletteColor(c.colorIdx);
      const twinkle = 0.74 + 0.26 * Math.sin(p * Math.PI * 2 * c.sparkleFreq + c.phase);

      const segs = 12;
      const dt = (c.trailLen * (0.72 + 0.48 * (1 - bloom))) / segs;
      let run: TrailPt[] = [];
      const flush = () => {
        if (run.length >= 2) {
          drawSmoothCometTrail(
            ctx,
            run,
            c.size * 0.62 * scale,
            col,
            masterAlpha * (frontPass ? 0.85 : 0.42),
            minLineW,
          );
        }
        run = [];
      };
      for (let s = 0; s <= segs; s++) {
        const th = thetaHead - pl.dir * s * dt;
        const pt = projectOrbit(th, rx, ry, pl.roll, baseY);
        const inThisPass = frontPass ? pt.z >= -0.02 : pt.z < 0.02;
        if (inThisPass) {
          run.push({ x: pt.x, y: pt.y, z: pt.z, frac: 1 - s / segs });
        } else {
          flush();
        }
      }
      flush();

      const head = projectOrbit(thetaHead, rx, ry, pl.roll, baseY);
      const headInPass = frontPass ? head.z >= 0 : head.z < 0;
      if (headInPass) {
        const depthK = 0.70 + 0.44 * ((head.z + 1) * 0.5);
        const r = c.size * scale * depthK * twinkle;
        const a = masterAlpha * (frontPass ? 0.98 : 0.48) * twinkle;
        if (c.isEmblem && activeClaude) {
          drawClaudeStarburst(ctx, head.x, head.y, r * 1.15, p * 4 + c.phase, col, a);
        } else {
          drawFourPointStar(ctx, head.x, head.y, r * 1.25, p * 2.5 + c.phase, col, a);
        }
      }
    }

    // Layer 2: 36 Ascending Helical Stardust Motes
    for (const m of PARTICLE_FIELD.motes) {
      const localP = (p - m.startDelay) / m.lifeSpan;
      if (localP <= 0 || localP >= 1) continue;
      const mAlpha = Math.sin(localP * Math.PI);
      const theta = m.baseTheta + localP * Math.PI * 2 * m.turns;
      const z = Math.sin(theta);
      if (frontPass ? z < 0 : z >= 0) continue;

      const rx = m.rx * scale * (0.85 + 0.35 * localP) * radiusFactor;
      const x = cx + Math.cos(theta) * rx;
      const y = footY + (-4 - localP * 136 + Math.sin(theta) * 9) * scale;
      const depthK = 0.68 + 0.44 * ((z + 1) * 0.5);
      const tw = 0.55 + 0.45 * Math.sin(p * Math.PI * 2 * m.twinkleFreq + m.phase);
      const a = mAlpha * tw * (frontPass ? 0.94 : 0.44);
      const col = paletteColor(m.colorIdx);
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
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = a * 0.84;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.48, 0, Math.PI * 2);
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
    for (const s of PARTICLE_FIELD.veil) {
      const py = sweepY + (s.yPhase - 0.5) * 44 * scale;
      if (py > footY + 6 * scale || py < topGuideY - 22 * scale) continue;
      const tw = 0.5 + 0.5 * Math.sin(vp * Math.PI * 5 + s.sparkle);
      const col = paletteColor(s.colorIdx);
      const px = cx + s.xOff * scale * (0.65 + 0.35 * (1 - vEnv * 0.4));
      if (activeClaude) {
        drawClaudeStarburst(ctx, px, py, s.size * scale * (1.1 + vEnv * 0.5), vp * 2.5, col, vEnv * tw * 0.96);
      } else {
        drawFourPointStar(ctx, px, py, s.size * scale * (1.2 + vEnv * 0.6), vp * 2, col, vEnv * tw * 0.96);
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
    for (let i = 0; i < 14; i++) {
      const s = PARTICLE_FIELD.swapSweep[i];
      const tw = 0.55 + 0.45 * Math.sin(weaveProgress * Math.PI * 6 + s.phase);
      const px = cx + s.xOff * scale;
      const py = weaveY + (s.yOff / 26) * 12 * scale;
      const col = sweepPalette[s.colorIdx % 4];
      const sr = s.size * 0.82 * scale * (0.8 + wEnv * 0.55);
      if (sweepClaude) {
        drawClaudeStarburst(ctx, px, py, sr, weaveProgress * 3.5 + s.phase, col, wEnv * tw * 0.96);
      } else {
        drawFourPointStar(ctx, px, py, sr, weaveProgress * 2.8 + s.phase, col, wEnv * tw * 0.96);
      }
    }
  }

  // Layer 4: 16 Post-180° Reveal Tangential Sparkles
  if (angleNorm > 0.48 && p < 0.97) {
    for (const b of PARTICLE_FIELD.bursts) {
      const bp = (p - 0.48 - b.delay) / 0.42;
      if (bp <= 0 || bp >= 1) continue;
      const easeOut = 1 - Math.pow(1 - bp, 2.6);
      const a = Math.sin(bp * Math.PI) * 0.94;
      const x = cx + (Math.cos(b.theta) * 26 + b.driftX * easeOut) * scale;
      const y = footY + (-116 * b.yStart + b.driftY * easeOut) * scale;
      const col = pTo[b.colorIdx % 4];
      const r = b.size * scale * (1.15 - bp * 0.42);
      if (b.isEmblem && targetClaude) {
        drawClaudeStarburst(ctx, x, y, r, bp * 3.2, col, a);
      } else {
        drawFourPointStar(ctx, x, y, r * 1.15, bp * 2.4, col, a);
      }
    }
  }
}
