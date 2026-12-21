/**
 * Lightweight WebGL 2D Subdivided-Mesh Sprite Animator (Three.js PlaneGeometry + ShaderMaterial pipeline).
 *
 * Renders a crisp sprite or strip sub-frame onto a 24x24 subdivided quad mesh and drives
 * smooth 60–120 FPS vertex deformation (feet/desk ground-pinning, breathing, upper-body sway,
 * and Live2D-style hair/cape wind flow) directly on the GPU with ZERO ghosting and ZERO bundle bloat.
 */

export interface MeshMotionProfile {
  /** Vertical ribcage breathing amplitude (in clip-space units, ~0.004..0.014) */
  breathAmp: number;
  /** Upper-body gentle sway amplitude (~0.0..0.018) */
  swayAmp: number;
  /** Outer hair / twin-tail / cape traveling wave amplitude (~0.005..0.018) */
  hairWaveAmp: number;
  /** Normalized height from bottom (0=bottom, 1=top) below which vertices stay 100% locked */
  pinBottom: number;
  /** Normalized height from bottom where full deformation weight is reached */
  pinTop: number;
  /** Cycle speed in radians per second */
  speedRad: number;
}

export const MESH_PROFILES: Record<string, MeshMotionProfile> = {
  idle:       { breathAmp: 0.009, swayAmp: 0.007, hairWaveAmp: 0.010, pinBottom: 0.06, pinTop: 0.48, speedRad: 2.0 },
  sleepy:     { breathAmp: 0.012, swayAmp: 0.003, hairWaveAmp: 0.005, pinBottom: 0.05, pinTop: 0.42, speedRad: 1.35 },
  thinking:   { breathAmp: 0.008, swayAmp: 0.009, hairWaveAmp: 0.011, pinBottom: 0.06, pinTop: 0.50, speedRad: 2.2 },
  reading:    { breathAmp: 0.007, swayAmp: 0.006, hairWaveAmp: 0.010, pinBottom: 0.08, pinTop: 0.52, speedRad: 2.3 },
  coding:     { breathAmp: 0.005, swayAmp: 0.000, hairWaveAmp: 0.009, pinBottom: 0.48, pinTop: 0.78, speedRad: 3.4 },
  sew:        { breathAmp: 0.005, swayAmp: 0.000, hairWaveAmp: 0.009, pinBottom: 0.48, pinTop: 0.78, speedRad: 3.2 },
  draw:       { breathAmp: 0.005, swayAmp: 0.004, hairWaveAmp: 0.010, pinBottom: 0.46, pinTop: 0.78, speedRad: 2.8 },
  compact:    { breathAmp: 0.007, swayAmp: 0.006, hairWaveAmp: 0.010, pinBottom: 0.34, pinTop: 0.70, speedRad: 2.9 },
  bg:         { breathAmp: 0.010, swayAmp: 0.012, hairWaveAmp: 0.014, pinBottom: 0.06, pinTop: 0.46, speedRad: 3.1 },
  greet:      { breathAmp: 0.011, swayAmp: 0.014, hairWaveAmp: 0.015, pinBottom: 0.06, pinTop: 0.45, speedRad: 3.6 },
  summon:     { breathAmp: 0.011, swayAmp: 0.008, hairWaveAmp: 0.018, pinBottom: 0.06, pinTop: 0.45, speedRad: 3.8 },
  celebrate:  { breathAmp: 0.010, swayAmp: 0.010, hairWaveAmp: 0.016, pinBottom: 0.06, pinTop: 0.45, speedRad: 4.2 },
  error:      { breathAmp: 0.008, swayAmp: 0.008, hairWaveAmp: 0.008, pinBottom: 0.06, pinTop: 0.46, speedRad: 4.0 },
  quota_warn: { breathAmp: 0.009, swayAmp: 0.004, hairWaveAmp: 0.006, pinBottom: 0.06, pinTop: 0.46, speedRad: 1.8 },
};

const VERT_SRC = `
attribute vec2 aUv;
varying vec2 vUv;

uniform float uTime;
uniform float uBreathAmp;
uniform float uSwayAmp;
uniform float uHairWaveAmp;
uniform float uPinBottom;
uniform float uPinTop;

float smooth01(float e0, float e1, float x) {
  float t = clamp((x - e0) / max(0.0001, e1 - e0), 0.0, 1.0);
  return t * t * (3.0 - 2.0 * t);
}

void main() {
  vUv = aUv;
  // Convert UV (0..1, y=0 top, y=1 bottom) to NDC (-1..1, y=+1 top, y=-1 bottom)
  vec2 pos = vec2(aUv.x * 2.0 - 1.0, 1.0 - aUv.y * 2.0);
  float heightFromBottom = 1.0 - aUv.y;

  // Ground / furniture pin mask: strictly 0 below uPinBottom (feet & tables stay 100% immovable!)
  float pin = smooth01(uPinBottom, uPinTop, heightFromBottom);

  // Subtle ribcage breathing with area conservation
  float breath = sin(uTime);
  pos.y += breath * uBreathAmp * pin;
  pos.x += (aUv.x - 0.5) * (-breath * uBreathAmp * 0.45) * pin;

  // Gentle upper-body sway anchored at feet/waist
  float sway = sin(uTime * 0.65);
  pos.x += sway * uSwayAmp * pin * pin;

  // Live2D-style outer hair / twin-tail / cape breeze wave (zero center-face distortion!)
  float edge = smooth01(0.16, 0.46, abs(aUv.x - 0.5));
  float wave = sin(uTime * 1.15 - aUv.y * 4.5 + sign(aUv.x - 0.5) * 0.6);
  pos.x += wave * uHairWaveAmp * edge * pin;
  pos.y += cos(uTime * 1.15 - aUv.y * 4.5) * (uHairWaveAmp * 0.35) * edge * pin;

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
  ) => boolean;
  clear: () => void;
  dispose: () => void;
}

export function createPetMeshRenderer(canvas: HTMLCanvasElement): PetMeshRenderer {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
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

  // Build 24x24 subdivided PlaneGeometry mesh
  const segs = 24;
  const verts: number[] = [];
  const indices: number[] = [];
  for (let y = 0; y <= segs; y++) {
    for (let x = 0; x <= segs; x++) {
      verts.push(x / segs, y / segs);
    }
  }
  for (let y = 0; y < segs; y++) {
    for (let x = 0; x < segs; x++) {
      const a = y * (segs + 1) + x;
      const b = a + 1;
      const c = a + (segs + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);

  const ibo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

  const aUvLoc = gl.getAttribLocation(prog, 'aUv');
  const uTimeLoc = gl.getUniformLocation(prog, 'uTime');
  const uBreathLoc = gl.getUniformLocation(prog, 'uBreathAmp');
  const uSwayLoc = gl.getUniformLocation(prog, 'uSwayAmp');
  const uHairLoc = gl.getUniformLocation(prog, 'uHairWaveAmp');
  const uPinBotLoc = gl.getUniformLocation(prog, 'uPinBottom');
  const uPinTopLoc = gl.getUniformLocation(prog, 'uPinTop');
  const uTexLoc = gl.getUniformLocation(prog, 'uTex');
  const uOffLoc = gl.getUniformLocation(prog, 'uFrameOffset');
  const uScaleLoc = gl.getUniformLocation(prog, 'uFrameScale');

  const tex = gl.createTexture();
  let boundImgSrc = '';
  let boundImgW = 0;
  let boundImgH = 0;

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  const draw = (
    img: HTMLImageElement,
    frameIdx: number,
    totalCols: number,
    timeSec: number,
    profile: MeshMotionProfile,
  ): boolean => {
    if (!img.complete || img.naturalWidth <= 0 || img.naturalHeight <= 0 || !tex) {
      return false;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (img.src !== boundImgSrc || img.naturalWidth !== boundImgW || img.naturalHeight !== boundImgH) {
      boundImgSrc = img.src;
      boundImgW = img.naturalWidth;
      boundImgH = img.naturalHeight;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.enableVertexAttribArray(aUvLoc);
    gl.vertexAttribPointer(aUvLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);

    const cols = Math.max(1, totalCols);
    const idx = Math.max(0, Math.min(cols - 1, frameIdx));
    const inset = 0.25 / Math.max(1, img.naturalWidth);
    const frameScale = (1.0 / cols) - inset * 2.0;
    const frameOffset = (idx / cols) + inset;

    gl.uniform1i(uTexLoc, 0);
    gl.uniform1f(uTimeLoc, timeSec * profile.speedRad);
    gl.uniform1f(uBreathLoc, profile.breathAmp);
    gl.uniform1f(uSwayLoc, profile.swayAmp);
    gl.uniform1f(uHairLoc, profile.hairWaveAmp);
    gl.uniform1f(uPinBotLoc, profile.pinBottom);
    gl.uniform1f(uPinTopLoc, profile.pinTop);
    gl.uniform1f(uOffLoc, frameOffset);
    gl.uniform1f(uScaleLoc, frameScale);

    gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    return true;
  };

  const clear = (): void => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  const dispose = (): void => {
    if (tex) gl.deleteTexture(tex);
    if (vbo) gl.deleteBuffer(vbo);
    if (ibo) gl.deleteBuffer(ibo);
    gl.deleteProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  };

  return { supported: true, draw, clear, dispose };
}
