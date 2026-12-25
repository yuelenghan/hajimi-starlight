/**
 * Lightweight WebGL 2D Subdivided-Mesh Feline Live2D Sprite Animator (32x32 PlaneGeometry + GLSL shader).
 *
 * Renders crisp anime cel sprites or multi-frame Veo/Live2D strips onto a 32x32 subdivided quad mesh
 * and drives silky 60–120 FPS GPU vertex deformation with ZERO ghosting and ZERO bundle bloat:
 *  - Strict feet / desk / table ground-pinning
 *  - Feline-authentic regional rigging for the 4 Hajimi catgirls (Neon, Carbon, Helium, Hydrogen):
 *      * Asynchronous crisp cat-ear flicks + emotion-driven ear posture (airplane ears / alert perk / nap droop)
 *      * Traveling S-curve cat-tail swish strictly masked away from desks & legs
 *      * Cozy feline purr ribcage micro-resonance
 *  - Graceful Kyoto-Animation silk hair/ribbon/dress follow-through wave for both Hajimi & Claude ladies
 *  - Interactive Live2D petting (抚摸 leaning + happy ear fold + purr) and poke (springy boing) response
 */

export interface MeshMotionProfile {
  /** Vertical ribcage breathing amplitude (in clip-space units, ~0.004..0.013) */
  breathAmp: number;
  /** Upper-body sway amplitude (0.0 on work/desk/reading/thinking poses to prevent wobble!) */
  swayAmp: number;
  /** Outer hair / twin-tail / ribbon / cape dual-harmonic breeze wave (~0.005..0.015) */
  hairWaveAmp: number;
  /** Normalized height from bottom (0=bottom, 1=top) below which vertices stay 100% locked */
  pinBottom: number;
  /** Normalized height from bottom where full deformation weight is reached */
  pinTop: number;
  /** Base breathing/wave cycle speed in radians per second */
  speedRad: number;
  /** Crisp asynchronous feline cat-ear twitch amplitude (Hajimi catgirls only) */
  earTwitchAmp?: number;
  /** Periodic cat-ear twitch speed in rad/s */
  earTwitchRate?: number;
  /** Emotional cat-ear angle: >0 airplane ears (飞机耳), <0 alert perked ears, 0 neutral */
  earFold?: number;
  /** Traveling S-curve cat-tail swish amplitude (Hajimi catgirls only) */
  tailAmp?: number;
  /** Cat-tail swish frequency in rad/s */
  tailSpeed?: number;
  /** Tail mask region: 0 = both lower outer sides (standing), 1 = right edge only (desk on left), 2 = left edge only (prop on right), -1 = disabled */
  tailSide?: number;
  /** Cozy feline chest purr micro-vibration amplitude */
  purrAmp?: number;
  /** Subtle vertical anime beat nod (zero horizontal wobble) */
  headBobAmp?: number;
}

export interface MeshDynamicState {
  /** True for the 4 Hajimi catgirls (neon/carbon/helium/hydrogen); false for Claude anime ladies (opus/sonnet) */
  isCatgirl: boolean;
  /** Normalized interactive touch X (-1..+1 relative to center) */
  touchX?: number;
  /** Normalized interactive touch Y (-1..+1 relative to center) */
  touchY?: number;
  /** Decaying touch/petting intensity (0..1) */
  touchStrength?: number;
  /** 0 = idle, 1 = pet/stroke (lean + blissful ear fold + purr), 2 = poke/tap (springy bounce + perk), 3 = cat hunter pounce coil, 4 = cat paw-swat flick, 5 = Claude scholarly poise nod */
  touchMode?: number;
  /** Optional additive ear-fold bias (e.g. +0.55 for turbo-model stressed thinking airplane ears) */
  earFoldBias?: number;
  /** Optional tail speed multiplier (e.g. 1.80 for hyper-impatient turbo kittens, 0.62 for calm titan models) */
  tailSpeedMult?: number;
  /** Optional cat-ear twitch speed multiplier (high for impatient turbo, calm for flagship) */
  earRateMult?: number;
  /** Optional vertical beat-bob multiplier (eager bounce for turbo, ultra-steady for flagship) */
  headBobMult?: number;
  /** Optional real-time companion gaze/tracking X (-1..+1 relative to character center) */
  lookX?: number;
  /** Optional real-time companion gaze/tracking Y (-1..+1 relative to character head) */
  lookY?: number;
  /** Optional real-time companion gaze/tracking blend strength (0..1) */
  lookStrength?: number;
  /** Optional additive feline chest purr resonance amplitude (catgirls only) */
  purrBoost?: number;
}

export const MESH_PROFILES: Record<string, MeshMotionProfile> = {
  idle: {
    breathAmp: 0.008, swayAmp: 0.0012, hairWaveAmp: 0.0085, pinBottom: 0.06, pinTop: 0.48, speedRad: 1.85,
    earTwitchAmp: 0.014, earTwitchRate: 1.45, earFold: 0.0, tailAmp: 0.015, tailSpeed: 1.8, tailSide: 0, purrAmp: 0.0, headBobAmp: 0.0015,
  },
  sleepy: {
    breathAmp: 0.0095, swayAmp: 0.000, hairWaveAmp: 0.0035, pinBottom: 0.05, pinTop: 0.42, speedRad: 1.15,
    earTwitchAmp: 0.0, earTwitchRate: 0.45, earFold: 0.0, tailAmp: 0.0, tailSpeed: 0.75, tailSide: -1, purrAmp: 0.0, headBobAmp: 0.0,
  },
  thinking: {
    breathAmp: 0.0075, swayAmp: 0.000, hairWaveAmp: 0.009, pinBottom: 0.06, pinTop: 0.50, speedRad: 2.1,
    earTwitchAmp: 0.014, earTwitchRate: 1.9, earFold: 0.12, tailAmp: 0.013, tailSpeed: 2.2, tailSide: 0, purrAmp: 0.0, headBobAmp: 0.0015,
  },
  reading: {
    breathAmp: 0.0065, swayAmp: 0.000, hairWaveAmp: 0.0085, pinBottom: 0.08, pinTop: 0.52, speedRad: 2.2,
    earTwitchAmp: 0.015, earTwitchRate: 2.1, earFold: -0.18, tailAmp: 0.014, tailSpeed: 2.4, tailSide: 0, purrAmp: 0.0, headBobAmp: 0.002,
  },
  coding: {
    breathAmp: 0.0045, swayAmp: 0.000, hairWaveAmp: 0.0085, pinBottom: 0.48, pinTop: 0.78, speedRad: 3.2,
    earTwitchAmp: 0.015, earTwitchRate: 2.6, earFold: -0.10, tailAmp: 0.016, tailSpeed: 3.3, tailSide: 1, purrAmp: 0.0, headBobAmp: 0.003,
  },
  sew: {
    breathAmp: 0.0045, swayAmp: 0.000, hairWaveAmp: 0.0085, pinBottom: 0.48, pinTop: 0.78, speedRad: 3.0,
    earTwitchAmp: 0.014, earTwitchRate: 2.4, earFold: -0.08, tailAmp: 0.007, tailSpeed: 3.1, tailSide: 2, purrAmp: 0.0, headBobAmp: 0.0025,
  },
  draw: {
    breathAmp: 0.005, swayAmp: 0.000, hairWaveAmp: 0.0095, pinBottom: 0.46, pinTop: 0.78, speedRad: 2.7,
    earTwitchAmp: 0.015, earTwitchRate: 2.2, earFold: -0.22, tailAmp: 0.008, tailSpeed: 3.0, tailSide: 2, purrAmp: 0.0, headBobAmp: 0.0025,
  },
  compact: {
    breathAmp: 0.0065, swayAmp: 0.000, hairWaveAmp: 0.0095, pinBottom: 0.36, pinTop: 0.72, speedRad: 2.9,
    earTwitchAmp: 0.017, earTwitchRate: 2.8, earFold: -0.15, tailAmp: 0.017, tailSpeed: 3.6, tailSide: -1, purrAmp: 0.0, headBobAmp: 0.0035,
  },
  bg: {
    breathAmp: 0.0085, swayAmp: 0.002, hairWaveAmp: 0.0125, pinBottom: 0.06, pinTop: 0.46, speedRad: 3.0,
    earTwitchAmp: 0.018, earTwitchRate: 2.9, earFold: -0.35, tailAmp: 0.018, tailSpeed: 3.8, tailSide: 0, purrAmp: 0.0, headBobAmp: 0.003,
  },
  greet: {
    breathAmp: 0.009, swayAmp: 0.0025, hairWaveAmp: 0.013, pinBottom: 0.06, pinTop: 0.45, speedRad: 3.4,
    earTwitchAmp: 0.019, earTwitchRate: 3.1, earFold: -0.40, tailAmp: 0.020, tailSpeed: 4.4, tailSide: 0, purrAmp: 0.001, headBobAmp: 0.0035,
  },
  summon: {
    breathAmp: 0.0095, swayAmp: 0.000, hairWaveAmp: 0.0165, pinBottom: 0.06, pinTop: 0.45, speedRad: 3.7,
    earTwitchAmp: 0.020, earTwitchRate: 3.6, earFold: -0.45, tailAmp: 0.020, tailSpeed: 4.8, tailSide: -1, purrAmp: 0.0, headBobAmp: 0.0025,
  },
  celebrate: {
    breathAmp: 0.009, swayAmp: 0.002, hairWaveAmp: 0.015, pinBottom: 0.06, pinTop: 0.45, speedRad: 4.0,
    earTwitchAmp: 0.021, earTwitchRate: 3.8, earFold: -0.45, tailAmp: 0.022, tailSpeed: 5.0, tailSide: 0, purrAmp: 0.0015, headBobAmp: 0.004,
  },
  goal: {
    breathAmp: 0.009, swayAmp: 0.0018, hairWaveAmp: 0.014, pinBottom: 0.06, pinTop: 0.44, speedRad: 3.2,
    earTwitchAmp: 0.020, earTwitchRate: 2.8, earFold: -0.26, tailAmp: 0.024, tailSpeed: 3.5, tailSide: -1, purrAmp: 0.0, headBobAmp: 0.0035,
  },
  error: {
    breathAmp: 0.0075, swayAmp: 0.000, hairWaveAmp: 0.009, pinBottom: 0.06, pinTop: 0.46, speedRad: 4.2,
    earTwitchAmp: 0.016, earTwitchRate: 4.5, earFold: 0.92, tailAmp: 0.011, tailSpeed: 10.5, tailSide: 0, purrAmp: 0.0, headBobAmp: 0.002,
  },
  quota_warn: {
    breathAmp: 0.008, swayAmp: 0.000, hairWaveAmp: 0.006, pinBottom: 0.06, pinTop: 0.46, speedRad: 1.8,
    earTwitchAmp: 0.012, earTwitchRate: 1.6, earFold: 0.78, tailAmp: 0.009, tailSpeed: 1.4, tailSide: 0, purrAmp: 0.0, headBobAmp: 0.001,
  },
  run: {
    breathAmp: 0.006, swayAmp: 0.000, hairWaveAmp: 0.014, pinBottom: 0.04, pinTop: 0.42, speedRad: 4.4,
    earTwitchAmp: 0.016, earTwitchRate: 3.4, earFold: -0.30, tailAmp: 0.020, tailSpeed: 5.2, tailSide: 0, purrAmp: 0.0, headBobAmp: 0.002,
  },
};

const VERT_SRC = `
attribute vec2 aUv;
varying vec2 vUv;

uniform float uTime;
uniform float uRawTime;
uniform float uBreathAmp;
uniform float uSwayAmp;
uniform float uHairWaveAmp;
uniform float uPinBottom;
uniform float uPinTop;
uniform float uCatMode;
uniform float uEarTwitchAmp;
uniform float uEarTwitchRate;
uniform float uEarFold;
uniform float uTailAmp;
uniform float uTailSpeed;
uniform float uTailSide;
uniform float uPurrAmp;
uniform float uHeadBobAmp;
uniform vec2 uTouchPos;
uniform float uTouchStrength;
uniform float uTouchMode;
uniform vec3 uLookTarget;

float smooth01(float e0, float e1, float x) {
  float t = clamp((x - e0) / max(0.0001, e1 - e0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

void main() {
  vUv = aUv;
  // Convert UV (0..1, y=0 top, y=1 bottom) to NDC (-1..1, y=+1 top, y=-1 bottom)
  vec2 basePos = vec2(aUv.x * 2.0 - 1.0, 1.0 - aUv.y * 2.0);
  vec2 delta = vec2(0.0, 0.0);
  float h = 1.0 - aUv.y;

  // 1. Ground / furniture pin mask: strictly 0 below uPinBottom (feet & desks stay 100% immovable!)
  float pin = smooth01(uPinBottom, uPinTop, h);

  // 2. Natural anime ribcage breathing with volume conservation (gentle warm pulse only while actively being petted — zero idle/sleepy tremor!)
  float breath = sin(uTime);
  float chestMask = smooth01(0.28, 0.56, h) * (1.0 - smooth01(0.68, 0.86, h));
  float petPurrBoost = (uTouchMode > 0.5 && uTouchMode < 1.5) ? (uTouchStrength * 0.0022) : 0.0;
  float purr = uCatMode * (uPurrAmp + petPurrBoost) * sin(uRawTime * 10.0) * chestMask;
  delta.y += (breath * uBreathAmp + purr) * pin;
  delta.x += (aUv.x - 0.5) * (-breath * uBreathAmp * 0.42) * pin;

  // 3. Subtle vertical anime cadence nod (zero horizontal wobble on desk/reading/thinking poses)
  float upperHead = smooth01(0.50, 0.86, h);
  delta.y += sin(uTime * 2.0) * uHeadBobAmp * upperHead * pin;
  delta.x += sin(uTime * 0.65) * uSwayAmp * pin * pin;

  // 4. Dual-harmonic anime hair / twin-tail / ribbon / cape follow-through wave (zero center-face distortion!)
  float edge = smooth01(0.18, 0.45, abs(aUv.x - 0.5));
  float sideSign = aUv.x >= 0.5 ? 1.0 : -1.0;
  float wave1 = sin(uTime * 1.15 - aUv.y * 4.8 + sideSign * 0.65);
  float wave2 = sin(uTime * 2.30 - aUv.y * 7.6 - sideSign * 0.40) * 0.30;
  // Slightly extra silk flow on Claude ladies' long hair & dresses; protect cat-ear crown above h=0.84
  float poiseSilkBoost = (uTouchMode >= 4.5) ? (1.0 + uTouchStrength * 0.65) : 1.0;
  float silkMult = mix(1.22, 1.0, uCatMode) * poiseSilkBoost;
  float hairMask = edge * pin * (1.0 - uCatMode * smooth01(0.82, 0.94, h));
  delta.x += (wave1 + wave2) * uHairWaveAmp * silkMult * hairMask;
  delta.y += cos(uTime * 1.15 - aUv.y * 4.8) * (uHairWaveAmp * 0.28 * silkMult) * hairMask;

  // 5. FELINE RIG (Hajimi catgirls only): Independent Cat-Ear Crown Twitch + Airplane/Perk Posture + Radar Ear Swivel
  if (uCatMode > 0.5) {
    float earTop = smooth01(0.73, 0.85, h);
    float earL = earTop * smooth01(0.16, 0.29, aUv.x) * (1.0 - smooth01(0.41, 0.49, aUv.x));
    float earR = earTop * smooth01(0.51, 0.59, aUv.x) * (1.0 - smooth01(0.71, 0.84, aUv.x));

    // Crisp real-cat asynchronous ear flicks (long calm hold, sudden sharp twitch!)
    float fl = max(0.0, sin(uRawTime * uEarTwitchRate));
    float fl2 = fl * fl;
    float fl4 = fl2 * fl2;
    float fl8 = fl4 * fl4;
    float flickL = fl8 * fl8;
    float fr = max(0.0, sin(uRawTime * uEarTwitchRate * 0.77 + 2.15));
    float fr2 = fr * fr;
    float fr4 = fr2 * fr2;
    float fr8 = fr4 * fr4;
    float flickR = fr8 * fr8;
    delta.x += (-flickL * earL + flickR * earR) * uEarTwitchAmp;
    delta.y -= (flickL * earL + flickR * earR) * (uEarTwitchAmp * 0.72);

    // Emotional + interactive ear posture (+ = airplane ears / blissful pet fold, - = alert perk)
    float petFold = (uTouchMode > 0.5 && uTouchMode < 1.5) ? (uTouchStrength * 0.72) : 0.0;
    float pokePerk = (uTouchMode >= 1.5 && uTouchMode < 2.5) ? (-uTouchStrength * 0.55) : 0.0;
    float pouncePerk = (uTouchMode >= 2.5 && uTouchMode < 3.5) ? (-uTouchStrength * 0.74) : 0.0;
    float swatPlane = (uTouchMode >= 3.5 && uTouchMode < 4.5) ? (uTouchStrength * 0.80) : 0.0;
    float effFold = clamp(uEarFold + petFold + pokePerk + pouncePerk + swatPlane, -0.92, 1.28);
    delta.x += (-earL + earR) * (effFold * 0.016);
    delta.y -= (earL + earR) * (effFold * 0.015);

    // Directional cat radar-ear swivel toward the floating 4-point star
    if (uLookTarget.z > 0.001) {
      float radarL = max(0.0, -uLookTarget.x) * uLookTarget.z;
      float radarR = max(0.0, uLookTarget.x) * uLookTarget.z;
      delta.x += (-radarL * earL + radarR * earR) * 0.014;
      delta.y += (radarL * earL + radarR * earR) * 0.013;
    }

    // 6. FELINE RIG: Traveling S-Curve Cat-Tail Swish (strictly outside torso & furniture!)
    if (uTailSide >= -0.5) {
      float tailVert = smooth01(0.15, 0.26, h) * (1.0 - smooth01(0.46, 0.58, h));
      float tailHoriz = (uTailSide > 1.5)
        ? (1.0 - smooth01(0.19, 0.31, aUv.x))
        : (uTailSide > 0.5)
          ? smooth01(0.69, 0.82, aUv.x)
          : smooth01(0.25, 0.38, abs(aUv.x - 0.5));
      float tailFurnGuard = smooth01(max(0.12, uPinBottom * 0.45), max(0.26, uPinTop * 0.65), h);
      float tailMask = tailVert * tailHoriz * tailFurnGuard;
      float radial = abs(aUv.x - 0.5) * 2.0 + h * 0.85;
      float tAngle = uRawTime * uTailSpeed - radial * 5.0;
      float tWave = sin(tAngle);
      float tLift = cos(tAngle);
      delta.x += tWave * uTailAmp * tailMask;
      delta.y += tLift * (uTailAmp * 0.56) * tailMask;
    }
  }

  // 7. Real-time companion gaze / head tracking (lively cat tracking vs poised Claude glance)
  if (uLookTarget.z > 0.001) {
    float headTrack = smooth01(0.54, 0.88, h) * pin;
    float trackXScale = mix(0.011, 0.018, uCatMode);
    float trackYScale = mix(0.008, 0.013, uCatMode);
    delta.x += uLookTarget.x * trackXScale * uLookTarget.z * headTrack;
    delta.y += uLookTarget.y * trackYScale * uLookTarget.z * headTrack;
  }

  // 8. Interactive Live2D Petting / Poke / Duet Impulse Response
  if (uTouchStrength > 0.001) {
    if (uTouchMode > 0.5 && uTouchMode < 1.5) {
      // Soft feline nuzzle/lean into the petting stroke or cheek nuzzle
      float nuzzle = smooth01(0.42, 0.86, h) * pin;
      delta.x += uTouchPos.x * 0.022 * uTouchStrength * nuzzle;
      delta.y -= 0.010 * uTouchStrength * nuzzle;
    } else if (uTouchMode >= 1.5 && uTouchMode < 2.5) {
      // Springy playful poke squash-and-rebound
      float bounce = sin(uRawTime * 22.0) * 0.022 * uTouchStrength;
      delta.y += bounce * pin;
      delta.x -= (aUv.x - 0.5) * bounce * 0.65 * pin;
    } else if (uTouchMode >= 2.5 && uTouchMode < 3.5) {
      // Feline hunter crouch-coil & spring lift (uTouchPos.y < 0 crouches, > 0 lunges up)
      float coil = uTouchPos.y * 0.024 * uTouchStrength * pin;
      delta.y += coil;
      delta.x += uTouchPos.x * 0.016 * uTouchStrength * smooth01(0.44, 0.86, h) * pin;
      delta.x -= (aUv.x - 0.5) * coil * 0.52;
    } else if (uTouchMode >= 3.5 && uTouchMode < 4.5) {
      // Crisp cat paw-swat lateral flick impulse (classic knock-it-away tsundere snap)
      float swatMask = smooth01(0.40, 0.84, h) * pin;
      delta.x += uTouchPos.x * 0.028 * uTouchStrength * swatMask;
      delta.y += 0.007 * uTouchStrength * swatMask;
    } else if (uTouchMode >= 4.5) {
      // Claude scholarly poised appreciation nod & graceful lean (zero cat bounce)
      float poiseMask = smooth01(0.52, 0.88, h) * pin;
      delta.y -= 0.012 * uTouchStrength * poiseMask;
      delta.x += uTouchPos.x * 0.011 * uTouchStrength * poiseMask;
    }
  }

  // 9. Perimeter clip guard: smoothly taper displacement to 0 at quad edges so outer stars/emblems never clip past NDC [-1, +1]
  float edgeGuard = smooth01(0.0, 0.055, aUv.x) * smooth01(0.0, 0.055, 1.0 - aUv.x) * smooth01(0.0, 0.055, aUv.y);
  vec2 pos = basePos + delta * edgeGuard;

  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uFrameOffset;
uniform float uFrameScale;

void main() {
  vec2 uv = vec2(uFrameOffset + vUv.x * uFrameScale, vUv.y);
  gl_FragColor = texture2D(uTex, uv);
}
`;

export interface PetMeshRenderer {
  readonly supported: boolean;
  draw: (
    img: HTMLImageElement,
    frameIdx: number,
    totalCols: number,
    timeSec: number,
    profile: MeshMotionProfile,
    dynamic?: MeshDynamicState,
  ) => boolean;
  clear: () => void;
  dispose: () => void;
}

export function createPetMeshRenderer(canvas: HTMLCanvasElement): PetMeshRenderer {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: 'low-power',
  });

  if (!gl) {
    return {
      supported: false,
      draw: () => false,
      clear: () => {},
      dispose: () => {},
    };
  }

  const compile = (type: number, src: string): WebGLShader | null => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };

  const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  const prog = vs && fs ? gl.createProgram() : null;
  if (!vs || !fs || !prog) {
    return { supported: false, draw: () => false, clear: () => {}, dispose: () => {} };
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    return { supported: false, draw: () => false, clear: () => {}, dispose: () => {} };
  }

  // Build 32x32 subdivided PlaneGeometry mesh for smooth ear, tail, and hair curvature
  const segs = 32;
  const verts = new Float32Array((segs + 1) * (segs + 1) * 2);
  let vIdx = 0;
  for (let y = 0; y <= segs; y++) {
    const vy = y / segs;
    for (let x = 0; x <= segs; x++) {
      verts[vIdx++] = x / segs;
      verts[vIdx++] = vy;
    }
  }
  const indexCount = segs * segs * 6;
  const indices = new Uint16Array(indexCount);
  let iIdx = 0;
  for (let y = 0; y < segs; y++) {
    for (let x = 0; x < segs; x++) {
      const a = y * (segs + 1) + x;
      const b = a + 1;
      const c = a + (segs + 1);
      const d = c + 1;
      indices[iIdx++] = a;
      indices[iIdx++] = c;
      indices[iIdx++] = b;
      indices[iIdx++] = b;
      indices[iIdx++] = c;
      indices[iIdx++] = d;
    }
  }

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  const aUvLoc = gl.getAttribLocation(prog, 'aUv');
  const uTimeLoc = gl.getUniformLocation(prog, 'uTime');
  const uRawTimeLoc = gl.getUniformLocation(prog, 'uRawTime');
  const uBreathLoc = gl.getUniformLocation(prog, 'uBreathAmp');
  const uSwayLoc = gl.getUniformLocation(prog, 'uSwayAmp');
  const uHairLoc = gl.getUniformLocation(prog, 'uHairWaveAmp');
  const uPinBotLoc = gl.getUniformLocation(prog, 'uPinBottom');
  const uPinTopLoc = gl.getUniformLocation(prog, 'uPinTop');
  const uCatModeLoc = gl.getUniformLocation(prog, 'uCatMode');
  const uEarTwitchAmpLoc = gl.getUniformLocation(prog, 'uEarTwitchAmp');
  const uEarTwitchRateLoc = gl.getUniformLocation(prog, 'uEarTwitchRate');
  const uEarFoldLoc = gl.getUniformLocation(prog, 'uEarFold');
  const uTailAmpLoc = gl.getUniformLocation(prog, 'uTailAmp');
  const uTailSpeedLoc = gl.getUniformLocation(prog, 'uTailSpeed');
  const uTailSideLoc = gl.getUniformLocation(prog, 'uTailSide');
  const uPurrAmpLoc = gl.getUniformLocation(prog, 'uPurrAmp');
  const uHeadBobLoc = gl.getUniformLocation(prog, 'uHeadBobAmp');
  const uTouchPosLoc = gl.getUniformLocation(prog, 'uTouchPos');
  const uTouchStrLoc = gl.getUniformLocation(prog, 'uTouchStrength');
  const uTouchModeLoc = gl.getUniformLocation(prog, 'uTouchMode');
  const uLookTargetLoc = gl.getUniformLocation(prog, 'uLookTarget');
  const uTexLoc = gl.getUniformLocation(prog, 'uTex');
  const uOffLoc = gl.getUniformLocation(prog, 'uFrameOffset');
  const uScaleLoc = gl.getUniformLocation(prog, 'uFrameScale');

  // Bind invariant pipeline state once (single program, single VBO/IBO, single texture unit)
  gl.useProgram(prog);
  gl.enableVertexAttribArray(aUvLoc);
  gl.vertexAttribPointer(aUvLoc, 2, gl.FLOAT, false, 0, 0);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(uTexLoc, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  // Per-HTMLImageElement WebGLTexture LRU (avoids img.src string reads & blink/run re-uploads)
  interface TexEntry {
    img: HTMLImageElement;
    tex: WebGLTexture;
    w: number;
    h: number;
  }
  const MAX_TEX_CACHE = 8;
  const texMap = new WeakMap<HTMLImageElement, TexEntry>();
  const texLru: TexEntry[] = [];
  let activeTex: WebGLTexture | null = null;
  let lastVpW = -1;
  let lastVpH = -1;

  // Uniform state cache (skip redundant driver IPC calls for unchanged parameters)
  let cTime = NaN;
  let cRawTime = NaN;
  let cBreath = NaN;
  let cSway = NaN;
  let cHair = NaN;
  let cPinBot = NaN;
  let cPinTop = NaN;
  let cCatMode = NaN;
  let cEarAmp = NaN;
  let cEarRate = NaN;
  let cEarFold = NaN;
  let cTailAmp = NaN;
  let cTailSpeed = NaN;
  let cTailSide = NaN;
  let cPurr = NaN;
  let cHeadBob = NaN;
  let cTouchX = NaN;
  let cTouchY = NaN;
  let cTouchStr = NaN;
  let cTouchMode = NaN;
  let cLookX = NaN;
  let cLookY = NaN;
  let cLookStr = NaN;
  let cOff = NaN;
  let cScale = NaN;

  const touchLru = (entry: TexEntry): void => {
    const idx = texLru.indexOf(entry);
    if (idx !== -1 && idx !== texLru.length - 1) {
      texLru.splice(idx, 1);
      texLru.push(entry);
    }
  };

  const ensureTexture = (img: HTMLImageElement): WebGLTexture | null => {
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    let entry = texMap.get(img);
    if (entry && entry.w === nw && entry.h === nh) {
      touchLru(entry);
      return entry.tex;
    }
    let targetTex: WebGLTexture | null = entry ? entry.tex : null;
    if (!targetTex) {
      if (texLru.length >= MAX_TEX_CACHE) {
        const evicted = texLru.shift()!;
        texMap.delete(evicted.img);
        if (activeTex === evicted.tex) activeTex = null;
        targetTex = evicted.tex;
      } else {
        targetTex = gl.createTexture();
      }
    }
    if (!targetTex) return null;
    gl.bindTexture(gl.TEXTURE_2D, targetTex);
    activeTex = targetTex;
    try {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    } catch {
      // Strict file:// browsers block cross-origin WebGL texImage2D; return null so 2D canvas fallback renders cleanly
      gl.deleteTexture(targetTex);
      if (activeTex === targetTex) activeTex = null;
      if (entry) {
        texMap.delete(img);
        const idx = texLru.indexOf(entry);
        if (idx !== -1) texLru.splice(idx, 1);
      }
      return null;
    }
    if (entry) {
      entry.tex = targetTex;
      entry.w = nw;
      entry.h = nh;
      touchLru(entry);
    } else {
      entry = { img, tex: targetTex, w: nw, h: nh };
      texMap.set(img, entry);
      texLru.push(entry);
    }
    return targetTex;
  };

  const draw = (
    img: HTMLImageElement,
    frameIdx: number,
    totalCols: number,
    timeSec: number,
    profile: MeshMotionProfile,
    dynamic?: MeshDynamicState,
  ): boolean => {
    if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0) {
      return false;
    }
    const targetTex = ensureTexture(img);
    if (!targetTex) {
      return false;
    }
    const cw = canvas.width;
    const ch = canvas.height;
    if (cw !== lastVpW || ch !== lastVpH) {
      gl.viewport(0, 0, cw, ch);
      lastVpW = cw;
      lastVpH = ch;
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (activeTex !== targetTex) {
      gl.bindTexture(gl.TEXTURE_2D, targetTex);
      activeTex = targetTex;
    }

    const cols = Math.max(1, totalCols);
    const idx = Math.max(0, Math.min(cols - 1, frameIdx));
    const inset = 0.5 / Math.max(1, img.naturalWidth);
    const frameScale = (1.0 / cols) - inset * 2.0;
    const frameOffset = (idx / cols) + inset;

    const isCatgirl = dynamic ? (dynamic.isCatgirl ? 1.0 : 0.0) : 1.0;
    const earFold = (profile.earFold ?? 0.0) + (dynamic?.earFoldBias ?? 0.0);
    const tailSpeed = (profile.tailSpeed ?? 2.2) * (dynamic?.tailSpeedMult ?? 1.0);
    const earRate = (profile.earTwitchRate ?? 1.8) * (dynamic?.earRateMult ?? 1.0);
    const headBob = (profile.headBobAmp ?? 0.002) * (dynamic?.headBobMult ?? 1.0);
    const uTimeVal = timeSec * profile.speedRad;
    const earAmpVal = profile.earTwitchAmp ?? 0.014;
    const tailAmpVal = profile.tailAmp ?? 0.014;
    const tailSideVal = profile.tailSide ?? 0.0;
    const purrVal = (profile.purrAmp ?? 0.0) + (dynamic?.purrBoost ?? 0.0);
    const txVal = dynamic?.touchX ?? 0.0;
    const tyVal = dynamic?.touchY ?? 0.0;
    const tStrVal = dynamic?.touchStrength ?? 0.0;
    const tModeVal = dynamic?.touchMode ?? 0.0;
    const lookXVal = dynamic?.lookX ?? 0.0;
    const lookYVal = dynamic?.lookY ?? 0.0;
    const lookStrVal = dynamic?.lookStrength ?? 0.0;

    if (uTimeVal !== cTime) { gl.uniform1f(uTimeLoc, uTimeVal); cTime = uTimeVal; }
    if (timeSec !== cRawTime) { gl.uniform1f(uRawTimeLoc, timeSec); cRawTime = timeSec; }
    if (profile.breathAmp !== cBreath) { gl.uniform1f(uBreathLoc, profile.breathAmp); cBreath = profile.breathAmp; }
    if (profile.swayAmp !== cSway) { gl.uniform1f(uSwayLoc, profile.swayAmp); cSway = profile.swayAmp; }
    if (profile.hairWaveAmp !== cHair) { gl.uniform1f(uHairLoc, profile.hairWaveAmp); cHair = profile.hairWaveAmp; }
    if (profile.pinBottom !== cPinBot) { gl.uniform1f(uPinBotLoc, profile.pinBottom); cPinBot = profile.pinBottom; }
    if (profile.pinTop !== cPinTop) { gl.uniform1f(uPinTopLoc, profile.pinTop); cPinTop = profile.pinTop; }
    if (isCatgirl !== cCatMode) { gl.uniform1f(uCatModeLoc, isCatgirl); cCatMode = isCatgirl; }
    if (earAmpVal !== cEarAmp) { gl.uniform1f(uEarTwitchAmpLoc, earAmpVal); cEarAmp = earAmpVal; }
    if (earRate !== cEarRate) { gl.uniform1f(uEarTwitchRateLoc, earRate); cEarRate = earRate; }
    if (earFold !== cEarFold) { gl.uniform1f(uEarFoldLoc, earFold); cEarFold = earFold; }
    if (tailAmpVal !== cTailAmp) { gl.uniform1f(uTailAmpLoc, tailAmpVal); cTailAmp = tailAmpVal; }
    if (tailSpeed !== cTailSpeed) { gl.uniform1f(uTailSpeedLoc, tailSpeed); cTailSpeed = tailSpeed; }
    if (tailSideVal !== cTailSide) { gl.uniform1f(uTailSideLoc, tailSideVal); cTailSide = tailSideVal; }
    if (purrVal !== cPurr) { gl.uniform1f(uPurrAmpLoc, purrVal); cPurr = purrVal; }
    if (headBob !== cHeadBob) { gl.uniform1f(uHeadBobLoc, headBob); cHeadBob = headBob; }
    if (txVal !== cTouchX || tyVal !== cTouchY) { gl.uniform2f(uTouchPosLoc, txVal, tyVal); cTouchX = txVal; cTouchY = tyVal; }
    if (tStrVal !== cTouchStr) { gl.uniform1f(uTouchStrLoc, tStrVal); cTouchStr = tStrVal; }
    if (tModeVal !== cTouchMode) { gl.uniform1f(uTouchModeLoc, tModeVal); cTouchMode = tModeVal; }
    if (lookXVal !== cLookX || lookYVal !== cLookY || lookStrVal !== cLookStr) {
      gl.uniform3f(uLookTargetLoc, lookXVal, lookYVal, lookStrVal);
      cLookX = lookXVal;
      cLookY = lookYVal;
      cLookStr = lookStrVal;
    }
    if (frameOffset !== cOff) { gl.uniform1f(uOffLoc, frameOffset); cOff = frameOffset; }
    if (frameScale !== cScale) { gl.uniform1f(uScaleLoc, frameScale); cScale = frameScale; }

    gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
    return true;
  };

  const clear = (): void => {
    const cw = canvas.width;
    const ch = canvas.height;
    if (cw !== lastVpW || ch !== lastVpH) {
      gl.viewport(0, 0, cw, ch);
      lastVpW = cw;
      lastVpH = ch;
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  const dispose = (): void => {
    for (const entry of texLru) {
      gl.deleteTexture(entry.tex);
      texMap.delete(entry.img);
    }
    texLru.length = 0;
    activeTex = null;
    if (vbo) gl.deleteBuffer(vbo);
    if (ibo) gl.deleteBuffer(ibo);
    gl.deleteProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  };

  return { supported: true, draw, clear, dispose };
}
