import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

// Load PET_SHARED_CSS directly from src/petView.ts
const petCssMatch = fs.readFileSync('src/petView.ts', 'utf-8').match(/export const PET_SHARED_CSS = `([\s\S]*?)`;/);
if (!petCssMatch) {
  throw new Error('Failed to extract PET_SHARED_CSS from src/petView.ts');
}
const sharedCss = petCssMatch[1];
{
  const opens = (sharedCss.match(/\{/g) || []).length;
  const closes = (sharedCss.match(/\}/g) || []).length;
  if (opens !== closes) {
    throw new Error(`PET_SHARED_CSS brace mismatch: {=${opens}, }=${closes}`);
  }
}

const KNOWN_GLOBALS = new Set([
  // JS built-ins & keywords
  'Infinity', 'NaN', 'undefined', 'globalThis',
  'Object', 'Function', 'Boolean', 'Symbol', 'Error', 'AggregateError', 'EvalError',
  'RangeError', 'ReferenceError', 'SyntaxError', 'TypeError', 'URIError',
  'Number', 'BigInt', 'Math', 'Date', 'String', 'RegExp', 'Array',
  'Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array',
  'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array', 'BigInt64Array', 'BigUint64Array',
  'Map', 'Set', 'WeakMap', 'WeakSet', 'ArrayBuffer', 'SharedArrayBuffer', 'DataView',
  'JSON', 'Promise', 'Reflect', 'Proxy', 'Intl', 'FinalizationRegistry', 'WeakRef',
  'encodeURI', 'encodeURIComponent', 'decodeURI', 'decodeURIComponent',
  'isFinite', 'isNaN', 'parseFloat', 'parseInt', 'eval', 'structuredClone', 'atob', 'btoa',
  // Browser / DOM / WebGL globals
  'window', 'document', 'self', 'top', 'parent', 'frames', 'navigator', 'location', 'history',
  'screen', 'performance', 'console', 'crypto', 'localStorage', 'sessionStorage', 'indexedDB',
  'fetch', 'Headers', 'Request', 'Response', 'URL', 'URLSearchParams', 'Blob', 'File', 'FileReader',
  'FormData', 'AbortController', 'AbortSignal', 'Event', 'CustomEvent', 'MessageEvent', 'ErrorEvent',
  'MouseEvent', 'PointerEvent', 'KeyboardEvent', 'TouchEvent', 'WheelEvent', 'MessageChannel', 'MessagePort',
  'EventTarget', 'Node', 'Element', 'HTMLElement', 'SVGElement', 'Document', 'DocumentFragment',
  'HTMLImageElement', 'HTMLCanvasElement', 'HTMLButtonElement', 'HTMLInputElement', 'HTMLDivElement',
  'HTMLSpanElement', 'SVGSVGElement', 'SVGGElement', 'SVGPathElement', 'Image', 'Audio',
  'MutationObserver', 'ResizeObserver', 'IntersectionObserver', 'DOMParser', 'XMLSerializer',
  'WebSocket', 'EventSource', 'TextEncoder', 'TextDecoder', 'ReadableStream', 'WritableStream',
  'TransformStream', 'WebGLRenderingContext', 'WebGL2RenderingContext', 'CanvasRenderingContext2D',
  'Path2D', 'CSS', 'DOMRect', 'DOMMatrix', 'AbortError',
  'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval',
  'requestAnimationFrame', 'cancelAnimationFrame', 'queueMicrotask',
  'getComputedStyle', 'matchMedia', 'devicePixelRatio', 'innerWidth', 'innerHeight',
  'alert', 'confirm', 'prompt', 'addEventListener', 'removeEventListener', 'dispatchEvent',
  'webkit', 'chrome', 'module', 'exports', 'require', 'process', 'Buffer',
  // Non-identifier JS keywords that may appear before `(`
  'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'return', 'throw',
  'typeof', 'void', 'delete', 'new', 'in', 'instanceof', 'of', 'await', 'yield', 'async',
  'function', 'class', 'extends', 'super', 'this', 'true', 'false', 'null', 'try', 'catch',
  'finally', 'break', 'continue', 'var', 'let', 'const', 'import', 'export', 'from', 'as',
  'get', 'set', 'static', 'debugger', 'with',
]);

function stripCommentsAndStrings(src) {
  const parts = [];
  let chunkStart = 0;
  let i = 0;
  const n = src.length;
  const stack = []; // template literal brace depth stack
  let prevNonWs = '';
  let tailBuf = '';

  const flushTo = (end) => {
    if (end > chunkStart) {
      const seg = src.slice(chunkStart, end);
      parts.push(seg);
      tailBuf = seg.length >= 16 ? seg.slice(-16) : (tailBuf + seg).slice(-16);
    }
  };
  const emit = (lit) => {
    parts.push(lit);
    tailBuf = lit.length >= 16 ? lit.slice(-16) : (tailBuf + lit).slice(-16);
  };

  const canStartRegex = () =>
    !prevNonWs || '=([{,;:!&|?~+-*%^<>'.includes(prevNonWs) || /\b(return|throw|case|in|of|typeof|void|delete|new|else|do)$/.test(tailBuf);

  while (i < n) {
    const ch = src[i];
    const next = src[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      flushTo(i);
      while (i < n && src[i] !== '\n') i++;
      chunkStart = i;
      continue;
    }
    // Block comment
    if (ch === '/' && next === '*') {
      flushTo(i);
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      emit(' ');
      chunkStart = i;
      continue;
    }
    // Single/double string
    if (ch === "'" || ch === '"') {
      flushTo(i);
      const q = ch;
      i++;
      while (i < n) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === q) { i++; break; }
        i++;
      }
      emit(' "" ');
      prevNonWs = '"';
      chunkStart = i;
      continue;
    }
    // Template literal (preserve ${...} expressions)
    if (ch === '`') {
      flushTo(i);
      i++;
      emit(' "" ');
      while (i < n) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === '`') { i++; break; }
        if (src[i] === '$' && src[i + 1] === '{') {
          i += 2;
          stack.push(0);
          emit(' ( ');
          prevNonWs = '(';
          break;
        }
        i++;
      }
      chunkStart = i;
      continue;
    }
    // Closing brace ending a template interpolation
    if (ch === '}' && stack.length > 0 && stack[stack.length - 1] === 0) {
      flushTo(i);
      stack.pop();
      i++;
      emit(' ) ');
      prevNonWs = ')';
      while (i < n) {
        if (src[i] === '\\') { i += 2; continue; }
        if (src[i] === '`') { i++; break; }
        if (src[i] === '$' && src[i + 1] === '{') {
          i += 2;
          stack.push(0);
          emit(' ( ');
          prevNonWs = '(';
          break;
        }
        i++;
      }
      chunkStart = i;
      continue;
    }
    if (ch === '{' && stack.length > 0) stack[stack.length - 1]++;
    if (ch === '}' && stack.length > 0) stack[stack.length - 1]--;

    // Regex literal
    if (ch === '/' && next !== '/' && next !== '*') {
      flushTo(i);
      if (canStartRegex()) {
        let j = i + 1;
        let inClass = false;
        let valid = true;
        while (j < n) {
          const c = src[j];
          if (c === '\\') { j += 2; continue; }
          if (c === '\n' || c === '\r') { valid = false; break; }
          if (c === '[') inClass = true;
          else if (c === ']') inClass = false;
          else if (c === '/' && !inClass) { j++; break; }
          j++;
        }
        if (valid && j > i + 1 && j <= n) {
          while (j < n && /[a-z]/i.test(src[j])) j++;
          emit(' /r/ ');
          prevNonWs = '/';
          i = j;
          chunkStart = i;
          continue;
        }
      }
      chunkStart = i;
    }

    if (ch !== ' ' && ch !== '\t' && ch !== '\n' && ch !== '\r') prevNonWs = ch;
    i++;
  }
  flushTo(n);
  return parts.join('');
}

function collectPatternBindings(pat, declared) {
  const cleaned = pat.replace(/=[^,\[\]{}]*(?:(?:\([^)]*\)|\[[^\]]*\]|\{[^}]*\})[^,\[\]{}]*)*/g, ' ');
  for (const m of cleaned.matchAll(/(?:^|[,{(\[\s])([A-Za-z_$][A-Za-z0-9_$]*)(?=\s*(?:[,}\])=]|$))/g)) {
    const id = m[1];
    if (!KNOWN_GLOBALS.has(id)) declared.add(id);
  }
}

const STUB_STATIC_SPRITES_PLUGIN = {
  name: 'stub-static-sprites-for-gate',
  setup(build) {
    build.onLoad({ filter: /sprites\.generated\.ts$/ }, () => ({
      contents: 'export const SPRITES: Record<string, string> = {}; export const PERSONA_SPRITES: Record<string, Record<string, string>> = {};',
      loader: 'ts',
    }));
  },
};

async function assertNoUndeclaredCalls(entryPoint, label) {
  const unmin = (
    await esbuild.build({
      entryPoints: [entryPoint],
      bundle: true,
      format: 'iife',
      target: ['es2020'],
      minify: false,
      write: false,
      plugins: [STUB_STATIC_SPRITES_PLUGIN],
    })
  ).outputFiles[0].text;

  // Validate syntax via vm.Script
  new vm.Script(unmin, { filename: `${label}.bundle.js` });

  const clean = stripCommentsAndStrings(unmin);
  const declared = new Set();

  // 1. var/let/const declarations
  for (const m of clean.matchAll(/\b(?:var|let|const)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g)) {
    declared.add(m[1]);
  }
  // 2. function/class declarations & named expressions
  for (const m of clean.matchAll(/\b(?:async\s+)?function\s*\*?\s*([A-Za-z_$][A-Za-z0-9_$]*)/g)) {
    declared.add(m[1]);
  }
  for (const m of clean.matchAll(/\bclass\s+([A-Za-z_$][A-Za-z0-9_$]*)/g)) {
    declared.add(m[1]);
  }
  // 3. catch (err) bindings
  for (const m of clean.matchAll(/\bcatch\s*\(\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*\)/g)) {
    declared.add(m[1]);
  }
  // 4. destructuring declarations: const/let/var { a, b: c } or [x, y]
  for (const m of clean.matchAll(/\b(?:var|let|const)\s*(\{[^;{}]*\}|\[[^;\[\]]*\])/g)) {
    collectPatternBindings(m[1], declared);
  }
  // 5. function / arrow / method parameter lists
  for (const m of clean.matchAll(/\bfunction\s*\*?\s*[A-Za-z_$0-9]*\s*\(([^)]*)\)/g)) {
    collectPatternBindings(m[1], declared);
  }
  for (const m of clean.matchAll(/\(([^()]*)\)\s*=>/g)) {
    collectPatternBindings(m[1], declared);
  }
  for (const m of clean.matchAll(/\b([A-Za-z_$][A-Za-z0-9_$]*)\s*=>/g)) {
    declared.add(m[1]);
  }
  // 6. for (const/let/var x of/in ...)
  for (const m of clean.matchAll(/\bfor\s*\(\s*(?:var|let|const)\s+([A-Za-z_$][A-Za-z0-9_$]*)/g)) {
    declared.add(m[1]);
  }
  // 7. class/object method names and their parameter lists (can appear followed by `(`)
  for (const m of clean.matchAll(/(?:^|[,{};\s])(?:async\s+|get\s+|set\s+|static\s+)?([A-Za-z_$][A-Za-z0-9_$]*)\s*\(([^()]*)\)\s*\{/gm)) {
    const name = m[1];
    if (KNOWN_GLOBALS.has(name)) continue;
    declared.add(name);
    collectPatternBindings(m[2], declared);
  }
  // 8. multi-declarator var/let/const lists: `let a = 1, b = 2;`
  for (const m of clean.matchAll(/\b(?:var|let|const)\s+([^;\n]+)/g)) {
    for (const pm of m[1].matchAll(/(?:^|,)\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*(?==|,|$)/g)) {
      declared.add(pm[1]);
    }
  }

  // Scan bare function calls `ident(` not preceded by `.` or `?.`
  const missing = new Set();
  for (const m of clean.matchAll(/(?<![.\w$])([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/g)) {
    const id = m[1];
    if (KNOWN_GLOBALS.has(id) || declared.has(id)) continue;
    const before = clean.slice(Math.max(0, m.index - 20), m.index);
    if (/\?\.\s*$/.test(before) || /\.\s*$/.test(before)) continue;
    missing.add(id);
  }
  if (missing.size > 0) {
    throw new Error(`[build gate] Undeclared call(s) in ${label}: ${[...missing].sort().join(', ')}`);
  }
}

const uiDir = process.env.HAJIMI_UI_OUT || path.resolve('..', 'ui');
fs.mkdirSync(uiDir, { recursive: true });

// Run static gates and production esbuild bundles concurrently for stage.html & overlay.html
const [, , stageBuild, overlayBuild] = await Promise.all([
  assertNoUndeclaredCalls('src/stageEntry.ts', 'stageEntry'),
  assertNoUndeclaredCalls('src/overlayEntry.ts', 'overlayEntry'),
  esbuild.build({
    entryPoints: ['src/stageEntry.ts'],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    minify: true,
    write: false,
  }),
  esbuild.build({
    entryPoints: ['src/overlayEntry.ts'],
    bundle: true,
    format: 'iife',
    target: ['es2020'],
    minify: true,
    write: false,
  }),
]);
const stageJs = stageBuild.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');
const overlayJs = overlayBuild.outputFiles[0].text.replace(/<\/script>/gi, '<\\/script>');

const stageCss = `
  :root {
    --bg: var(--color-background-primary, #0F1020);
    --surface: rgba(22, 24, 48, 0.72);
    --surface-2: rgba(28, 31, 62, 0.78);
    --fg: var(--color-text-primary, #E8EAF6);
    --muted: var(--color-text-secondary, #949CC2);
    --subtle: #7A82A8;
    --border: var(--color-border-primary, rgba(167, 155, 255, 0.22));
    --chip-bg: rgba(20, 22, 44, 0.66);
    --tile-bg: rgba(16, 18, 36, 0.64);
    --stage-grad: var(--surface);
    --shadow: 0 10px 28px rgba(5, 6, 18, 0.36);
  }
  html[data-theme="light"] {
    --bg: var(--color-background-primary, #F4F5FB);
    --surface: rgba(255, 255, 255, 0.88);
    --surface-2: rgba(246, 247, 253, 0.96);
    --fg: var(--color-text-primary, #1E2242);
    --muted: var(--color-text-secondary, #5B6285);
    --subtle: #6E7699;
    --border: var(--color-border-primary, rgba(109, 92, 231, 0.20));
    --chip-bg: rgba(255, 255, 255, 0.84);
    --tile-bg: rgba(244, 245, 253, 0.90);
    --stage-grad: var(--surface);
    --shadow: 0 10px 24px rgba(54, 60, 108, 0.10);
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0;
    background: var(--bg); color: var(--fg);
    font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif);
    font-size: 12.5px; line-height: 1.45;
  }
  .shell {
    max-width: 1080px;
    margin: 0 auto;
    padding: 16px 18px 26px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  /* Header HUD */
  .hud {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding-bottom: 2px;
  }
  .hud-l { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .hud-r { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .star { color: #F6C177; font-size: 15px; text-shadow: 0 0 10px rgba(246,193,119,0.55); }
  .title { font-weight: 700; font-size: 15px; letter-spacing: 0.2px; }
  .badge {
    font-size: 10.5px; font-weight: 600;
    padding: 2px 9px; border-radius: 999px;
    background: rgba(139,124,255,0.20);
    border: 1px solid rgba(139,124,255,0.45);
    color: var(--fg);
  }
  .model-tag {
    font-size: 10.5px; color: #C4B5FD;
    padding: 2px 8px; border-radius: 999px;
    background: rgba(139,124,255,0.10);
    border: 1px solid var(--border);
  }
  html[data-theme="light"] .model-tag { color: #5B4BD6; }
  .btn-sm {
    border: 1px solid rgba(184,174,255,0.34);
    background: linear-gradient(135deg, rgba(139,124,255,0.20), rgba(96,165,250,0.14));
    color: var(--fg); border-radius: 999px;
    padding: 4px 11px; font-size: 11px; font-weight: 600; cursor: pointer;
    transition: transform 0.12s ease, border-color 0.15s ease;
  }
  .btn-sm:hover { border-color: rgba(196,181,253,0.72); transform: translateY(-1px); }
  .btn-sm.gold {
    border-color: rgba(246,193,119,0.46);
    background: linear-gradient(135deg, rgba(246,193,119,0.18), rgba(139,124,255,0.12));
  }
  html[data-theme="light"] .btn-sm { border-color: rgba(109,92,231,0.28); }

  /* Hero Interactive Stage */
  .hero-grid {
    display: grid;
    grid-template-columns: 344px minmax(0, 1fr);
    gap: 12px;
    align-items: stretch;
  }
  @media (max-width: 820px) {
    .hero-grid { grid-template-columns: 1fr; }
  }
  .hero-stage-box {
    position: relative;
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--stage-grad);
    box-shadow: var(--shadow);
    padding: 10px 12px 12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    overflow: visible;
    min-height: 274px;
  }
  .composer-edge {
    width: 100%;
    margin-top: 6px;
    padding: 6px 10px;
    border-radius: 10px;
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--muted);
    font-size: 10px;
    text-align: center;
  }
  .hero-panel {
    border-radius: 16px;
    border: 1px solid var(--border);
    background: var(--surface);
    box-shadow: var(--shadow);
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 11px;
    min-width: 0;
  }
  .panel-block { display: flex; flex-direction: column; gap: 7px; }
  .panel-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 11px;
    font-weight: 700;
    color: var(--muted);
  }
  .mini-pill {
    border: 1px solid var(--border);
    background: var(--chip-bg);
    color: var(--muted);
    border-radius: 999px;
    padding: 2px 9px;
    font-size: 10px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .mini-pill:hover { color: var(--fg); border-color: rgba(196,181,253,0.62); }
  .mini-pill.active {
    background: rgba(139,124,255,0.24);
    border-color: rgba(139,124,255,0.68);
    color: var(--fg);
  }
  .mini-pill.clone-btn.active {
    background: rgba(52,211,153,0.18);
    border-color: rgba(52,211,153,0.62);
    color: #6EE7B7;
  }
  html[data-theme="light"] .mini-pill.clone-btn.active { color: #047857; }

  .persona-chips {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }
  @media (max-width: 640px) {
    .persona-chips { grid-template-columns: repeat(auto-fill, minmax(145px, 1fr)); }
  }
  .p-chip {
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 5px 8px;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: var(--chip-bg);
    color: var(--fg);
    cursor: pointer;
    text-align: left;
    min-width: 0;
    transition: transform 0.12s ease, border-color 0.15s ease, box-shadow 0.15s ease;
  }
  .p-chip:hover {
    transform: translateY(-1px);
    border-color: var(--chip-c, #8B7CFF);
  }
  .p-chip.active {
    border-color: var(--chip-c, #8B7CFF);
    background: linear-gradient(135deg, color-mix(in srgb, var(--chip-c) 22%, transparent), color-mix(in srgb, var(--chip-c2) 12%, transparent));
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--chip-c) 45%, transparent), 0 4px 12px color-mix(in srgb, var(--chip-c) 22%, transparent);
  }
  .p-chip img { width: 30px; height: 30px; object-fit: contain; flex-shrink: 0; }
  .p-chip-txt { display: flex; flex-direction: column; min-width: 0; }
  .p-chip-txt strong { font-size: 10.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p-chip-txt small { font-size: 9px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .pills { display: flex; flex-wrap: wrap; gap: 5px; }
  .pill {
    border: 1px solid var(--border);
    background: var(--chip-bg);
    color: var(--muted);
    border-radius: 999px;
    padding: 3px 10px;
    font-size: 10.5px;
    cursor: pointer;
    transition: all 0.14s ease;
  }
  .pill:hover { color: var(--fg); border-color: rgba(196,181,253,0.58); }
  .pill.active {
    background: rgba(139,124,255,0.28);
    border-color: rgba(139,124,255,0.72);
    color: var(--fg);
    font-weight: 600;
  }

  .kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }
  @media (max-width: 960px) { .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 420px) { .kpi-grid { grid-template-columns: 1fr; } }
  .kpi {
    background: var(--tile-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 7px 9px;
    min-width: 0;
  }
  .kpi-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; margin-bottom: 1px; }
  .k-name { font-size: 9.5px; color: var(--muted); white-space: nowrap; }
  .k-pct { font-size: 10.5px; font-weight: 700; color: #8B7CFF; font-variant-numeric: tabular-nums; }
  .k-pct.gold { color: #F6C177; }
  .k-pct.mint { color: #34D399; }
  .k-pct.warn { color: #F6C177; }
  .k-pct.low  { color: #FB7185; }
  html[data-theme="light"] .k-pct.mint { color: #059669; }
  html[data-theme="light"] .k-pct.warn { color: #B45309; }
  html[data-theme="light"] .k-pct.low  { color: #E11D48; }
  .kpi-cache { position: relative; cursor: default; }
  .kpi-cache-tip {
    position: absolute;
    left: 0;
    bottom: calc(100% + 7px);
    min-width: 268px;
    padding: 7px 9px;
    border-radius: 10px;
    background: linear-gradient(180deg, rgba(24, 27, 52, 0.98), rgba(16, 18, 36, 0.99));
    border: 1px solid rgba(52, 211, 153, 0.44);
    box-shadow: 0 12px 26px rgba(6, 7, 18, 0.56), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    color: #E8EAF6;
    font-size: 10px;
    line-height: 1.4;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    pointer-events: none;
    opacity: 0;
    transform: translateY(4px) scale(0.97);
    transition: opacity 0.16s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
    z-index: 40;
  }
  @media (max-width: 960px) { .kpi-cache-tip { left: auto; right: 0; } }
  @media (max-width: 420px) { .kpi-cache-tip { left: 0; right: 0; min-width: 0; } }
  .kpi-cache:hover .kpi-cache-tip { opacity: 1; transform: translateY(0) scale(1); }
  html[data-theme="light"] .kpi-cache-tip {
    background: linear-gradient(180deg, rgba(255, 255, 255, 0.99), rgba(245, 247, 255, 0.98));
    border-color: rgba(5, 150, 105, 0.34);
    box-shadow: 0 10px 24px rgba(60, 65, 110, 0.18);
    color: #1E2242;
  }
  .kt-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-weight: 700; padding-bottom: 3px; margin-bottom: 3px; border-bottom: 1px solid var(--border); }
  .kt-calls { font-weight: 500; color: var(--muted); font-size: 9.5px; }
  .kt-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 1px 0; }
  .kt-k { color: var(--muted); font-size: 9.5px; }
  .kt-tok { text-align: right; font-size: 9.5px; }
  .kt-pct { font-weight: 700; text-align: right; min-width: 28px; color: #34D399; }
  .kt-pct.warn { color: #F6C177; }
  .kt-pct.low { color: #FB7185; }
  .kt-pct.dim { color: var(--muted); font-weight: 500; }
  html[data-theme="light"] .kt-pct { color: #059669; }
  html[data-theme="light"] .kt-pct.warn { color: #B45309; }
  html[data-theme="light"] .kt-pct.low { color: #E11D48; }
  .kt-empty { color: var(--muted); font-size: 9.5px; }
  .kt-models {
    margin-top: 4px;
    padding-top: 4px;
    border-top: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-height: 196px;
    overflow-y: auto;
  }
  .kt-m { display: flex; flex-direction: column; gap: 1px; }
  .kt-m-top { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 5px; }
  .kt-m-dot { width: 5.5px; height: 5.5px; border-radius: 50%; flex-shrink: 0; box-shadow: 0 0 0 0.5px rgba(148, 156, 194, 0.45); }
  .kt-m-id { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 9px; font-weight: 600; letter-spacing: -0.15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .kt-m-sub { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-left: 10.5px; font-size: 8.6px; color: var(--muted); }
  .kt-m-last { font-weight: 600; color: #34D399; }
  .kt-m-last.warn { color: #F6C177; }
  .kt-m-last.low { color: #FB7185; }
  html[data-theme="light"] .kt-m-last { color: #059669; }
  html[data-theme="light"] .kt-m-last.warn { color: #B45309; }
  html[data-theme="light"] .kt-m-last.low { color: #E11D48; }
  .kpi-val { font-size: 11.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
  .kpi-sub { font-size: 9px; color: var(--subtle); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }

  /* Full 5x8 Gallery */
  .gallery-wrap { display: flex; flex-direction: column; gap: 12px; }
  .gallery-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
    padding: 2px 2px 0;
  }
  .gh-l { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .gh-l h2 { margin: 0; font-size: 14px; font-weight: 700; }
  .gh-count {
    font-size: 10px; font-weight: 600;
    color: #C4B5FD;
    padding: 1px 8px; border-radius: 999px;
    background: rgba(139,124,255,0.14);
    border: 1px solid var(--border);
  }
  html[data-theme="light"] .gh-count { color: #5B4BD6; }
  .gh-tip { font-size: 10.5px; color: var(--muted); }

  .gallery-group { display: flex; flex-direction: column; gap: 9px; }
  .group-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 2px;
  }
  .group-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; }
  .group-title i { font-style: normal; color: #8B7CFF; }
  .family-claude .group-title i { color: #D97757; }
  .group-badge { font-size: 10px; color: var(--muted); }

  .persona-list { display: flex; flex-direction: column; gap: 10px; }
  .persona-card {
    border-radius: 14px;
    border: 1px solid var(--border);
    border-top: 2.5px solid var(--card-c, #8B7CFF);
    background: var(--surface);
    box-shadow: var(--shadow);
    padding: 11px 12px 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .pc-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
  }
  .pc-identity { display: flex; align-items: center; gap: 9px; min-width: 0; }
  .pc-avatar {
    width: 40px; height: 40px;
    border-radius: 10px;
    background: var(--tile-bg);
    border: 1px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }
  .pc-avatar img { width: 34px; height: 34px; object-fit: contain; }
  .pc-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .pc-name { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .pc-emblem { color: var(--card-c, #8B7CFF); font-size: 12px; }
  .pc-name strong { font-size: 13px; font-weight: 700; }
  .pc-role {
    font-size: 9.5px; font-weight: 600;
    padding: 1px 7px; border-radius: 999px;
    background: color-mix(in srgb, var(--card-c) 18%, transparent);
    border: 1px solid color-mix(in srgb, var(--card-c) 42%, transparent);
    color: var(--fg);
  }
  .pc-sub { font-size: 10px; color: var(--muted); }
  .pc-try-btn {
    border: 1px solid color-mix(in srgb, var(--card-c) 48%, transparent);
    background: color-mix(in srgb, var(--card-c) 16%, transparent);
    color: var(--fg);
    border-radius: 999px;
    padding: 4px 12px;
    font-size: 10.5px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.12s ease, background 0.15s ease;
  }
  .pc-try-btn:hover {
    transform: translateY(-1px);
    background: color-mix(in srgb, var(--card-c) 28%, transparent);
  }

  .action-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 7px;
  }
  @media (max-width: 640px) {
    .action-grid { grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); }
  }
  .action-tile {
    position: relative;
    border-radius: 11px;
    border: 1px solid var(--border);
    background: var(--tile-bg);
    color: var(--fg);
    padding: 7px 6px 6px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    cursor: pointer;
    transition: transform 0.14s ease, border-color 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
  }
  .action-tile:hover {
    transform: translateY(-2px);
    border-color: color-mix(in srgb, var(--card-c) 72%, transparent);
    box-shadow: 0 6px 16px color-mix(in srgb, var(--card-c) 24%, transparent);
  }
  .action-tile.active {
    border-color: var(--card-c, #8B7CFF);
    background: linear-gradient(180deg, color-mix(in srgb, var(--card-c) 22%, transparent), var(--tile-bg));
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--card-c) 55%, transparent), 0 8px 18px color-mix(in srgb, var(--card-c) 28%, transparent);
  }
  .t-stage {
    position: relative;
    width: 72px;
    height: 72px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    overflow: visible;
  }
  .t-stage img,
  .t-stage .t-cv {
    width: 68px;
    height: 68px;
    object-fit: contain;
    display: block;
    filter: drop-shadow(0 4px 8px rgba(4, 5, 16, 0.45));
    transition: filter 0.3s ease;
    transform-origin: 50% 92%;
    -webkit-user-drag: none;
  }
  .t-stage .t-cv {
    position: absolute;
    left: 2px;
    bottom: 0;
    display: none;
    pointer-events: none;
  }
  .t-stage .t-cv.active { display: block; }
  html[data-theme="light"] .t-stage img,
  html[data-theme="light"] .t-stage .t-cv {
    filter: drop-shadow(0 4px 8px rgba(86, 92, 148, 0.20));
  }
  .p-chip img, .pc-avatar img {
    filter: brightness(0.90) contrast(1.06);
    transition: filter 0.3s ease;
  }
  html[data-theme="light"] .p-chip img, html[data-theme="light"] .pc-avatar img {
    filter: brightness(1.08) contrast(0.96);
  }
  .t-label { font-size: 11px; font-weight: 700; line-height: 1.25; margin-top: 2px; }
  .t-hint { font-size: 9px; color: var(--subtle); line-height: 1.2; }

  .t-fx {
    position: absolute;
    pointer-events: none;
    font-weight: 700;
    z-index: 2;
    opacity: 0;
  }
  .t-fx-thinking { right: 4px; top: 4px; color: #C4A7FF; font-size: 12px; opacity: 0.9; animation: hjFloatBob 1.9s ease-in-out infinite; }
  .t-fx-coding   { right: 1px; top: 6px; color: #8EEAC5; font-size: 8.5px; font-family: ui-monospace, SFMono-Regular, monospace; animation: hjSparkUp 1.8s ease-out infinite; }
  .t-fx-reading  { left: 4px; top: 8px; color: #60A5FA; font-size: 10px; animation: hjSparkUp 2.3s ease-out infinite; }
  .t-fx-celebrate { right: 2px; top: 5px; color: #F6C177; font-size: 11px; animation: hjSparkUp 1.3s ease-out infinite; }
  .t-fx-error    { right: 3px; top: 6px; font-size: 10px; opacity: 0.95; animation: hjFloatBob 1.4s ease-in-out infinite; }
  .t-fx-sleepy   { right: 4px; top: 8px; color: #C4B5FD; font-size: 10px; animation: hjZzz 2.7s ease-in-out infinite; }
  .t-seal-floor {
    display: none;
  }
  .t-poof {
    position: absolute;
    width: 14px;
    height: 11px;
    border-radius: 999px;
    background: radial-gradient(circle, rgba(248, 250, 255, 0.92), rgba(203, 213, 255, 0.56));
    pointer-events: none;
  }
  .t-poof-l { left: 2px;  bottom: 20px; animation: hjTilePoofL 1.4s ease-out infinite; }
  .t-poof-r { right: 2px; bottom: 20px; animation: hjTilePoofR 1.4s ease-out 0.1s infinite; }
  .t-pack-snap {
    position: absolute;
    left: 50%;
    bottom: 18px;
    margin-left: -6px;
    font-size: 13px;
    color: #FDE047;
    text-shadow: 0 0 8px rgba(246, 193, 119, 0.9);
    pointer-events: none;
    animation: hjPackSnap 1.38s ease-out infinite;
  }
  .t-pack-note {
    position: absolute;
    left: 4px;
    top: 10px;
    font-size: 10px;
    color: #F6C177;
    pointer-events: none;
    animation: hjPackNote 1.38s ease-out infinite;
  }
  .t-star {
    position: absolute;
    left: 50%;
    top: 10px;
    margin-left: -7px;
    width: 14px;
    height: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    line-height: 1;
    color: #60A5FA;
    text-shadow: 0 1px 4px rgba(96, 165, 250, 0.55);
    pointer-events: none;
    z-index: 3;
    will-change: transform;
  }
  html[data-theme="light"] .t-star {
    color: #4F46E5;
    text-shadow: 0 1px 3px rgba(79, 70, 229, 0.32);
  }
  .t-star.is-claude {
    color: #D97757;
    text-shadow: 0 1px 4px rgba(217, 119, 87, 0.48);
  }
  html[data-theme="light"] .t-star.is-claude {
    color: #C25937;
    text-shadow: 0 1px 3px rgba(194, 89, 55, 0.28);
  }
  .t-star-idle { animation: hjTileStarIdle 3.2s ease-in-out infinite; }
  .t-star-idle.is-claude { animation: hjTileStarClaudeIdle 3.8s ease-in-out infinite; }
  .t-star-thinking { animation: hjTileStarThink 2.6s ease-in-out infinite; }
  .action-tile[data-persona="hydrogen"] .t-star-thinking,
  .action-tile[data-persona="helium"] .t-star-thinking { animation: hjTileStarThinkTurbo 1.5s ease-in-out infinite; }
  .action-tile[data-persona="carbon"] .t-star-thinking { animation: hjTileStarThinkTitan 3.2s ease-in-out infinite; }
  .t-star-thinking.is-claude { animation: hjTileStarClaudeArc 3.6s ease-in-out infinite; }
  .t-star-reading { animation: hjTileStarRead 2.4s ease-in-out infinite; }
  .t-star-coding,
  .t-star-running,
  .t-star-bg_tasks { animation: hjTileStarWork 1.75s ease-in-out infinite; }
  .t-star-celebrate { animation: hjTileStarCheer 1.85s ease-in-out infinite; }
  .t-star-goal { animation: hjTileStarGoal 2.2s ease-in-out infinite; }
  .t-star-error { animation: hjTileStarErr 2.4s ease-in-out infinite; }
  .t-star-sleepy { animation: hjTileStarSleep 4.2s ease-in-out infinite; }

  /* Smooth micro-animations on gallery tiles (visible when no 18f strip canvas is active) */
  .action-tile[data-mood="idle"] .t-stage img,
  .action-tile[data-mood="goal"] .t-stage img { animation: hjTileBreath 3.2s ease-in-out infinite; }
  .action-tile[data-mood="summoning"] .t-stage img { animation: hjTileSeal 1.15s ease-in-out infinite; }
  .action-tile[data-mood="celebrate"] .t-stage img { animation: hjTileJump 1.05s ease-in-out infinite; }
  .action-tile[data-mood="error"] .t-stage img { animation: hjTileShake 1.3s ease-in-out infinite; }
  .action-tile[data-mood="sleepy"] .t-stage img { animation: hjTileSleep 4.2s ease-in-out infinite; }

  @keyframes hjTileStarIdle {
    0%, 100% { transform: translate(22px, 14px) rotate(0deg) scale(1); }
    28%      { transform: translate(-20px, -2px) rotate(-18deg) scale(1.08); }
    52%      { transform: translate(18px, 6px) rotate(14deg) scale(0.95); }
    76%      { transform: translate(-12px, 18px) rotate(-12deg) scale(1.05); }
  }
  @keyframes hjTileStarClaudeIdle {
    0%, 100% { transform: translate(22px, 12px) rotate(0deg); }
    50%      { transform: translate(-22px, -2px) rotate(180deg); }
  }
  @keyframes hjTileStarThink {
    0%, 100% { transform: translate(22px, 2px) rotate(-10deg); }
    50%      { transform: translate(-22px, -4px) rotate(16deg); }
  }
  @keyframes hjTileStarThinkTurbo {
    0%, 100% { transform: translate(23px, 4px) rotate(-18deg) scale(1.08); }
    25%      { transform: translate(0px, -6px) rotate(12deg) scale(0.95); }
    50%      { transform: translate(-23px, 4px) rotate(22deg) scale(1.08); }
    75%      { transform: translate(0px, 6px) rotate(-14deg) scale(0.96); }
  }
  @keyframes hjTileStarThinkTitan {
    0%, 100% { transform: translate(24px, 4px) rotate(0deg); }
    45%      { transform: translate(6px, 12px) rotate(-14deg); }
    62%      { transform: translate(4px, 10px) rotate(-18deg); }
    85%      { transform: translate(24px, 2px) rotate(6deg); }
  }
  @keyframes hjTileStarClaudeArc {
    0%, 100% { transform: translate(22px, 2px) rotate(0deg); }
    50%      { transform: translate(-22px, -4px) rotate(180deg); }
  }
  @keyframes hjTileStarRead {
    0%, 100% { transform: translate(18px, 8px) rotate(-8deg); }
    50%      { transform: translate(8px, 20px) rotate(-20deg) scale(1.06); }
  }
  @keyframes hjTileStarWork {
    0%, 100% { transform: translate(22px, 12px) rotate(-10deg); }
    50%      { transform: translate(14px, 0px) rotate(12deg) scale(1.08); }
  }
  @keyframes hjTileStarCheer {
    0%, 100% { transform: translate(24px, 10px) rotate(0deg) scale(1.05); }
    25%      { transform: translate(0px, -6px) rotate(22deg) scale(1.16); }
    50%      { transform: translate(-24px, 10px) rotate(-22deg) scale(1.05); }
    75%      { transform: translate(0px, -3px) rotate(16deg) scale(1.12); }
  }
  @keyframes hjTileStarGoal {
    0%, 100% { transform: translate(-6px, -6px) scale(1.06); }
    50%      { transform: translate(6px, -8px) scale(1.16); }
  }
  @keyframes hjTileStarErr {
    0%, 100% { transform: translate(16px, 10px) rotate(0deg); }
    24%      { transform: translate(26px, -4px) rotate(18deg) scale(0.95); }
    62%      { transform: translate(10px, 16px) rotate(-14deg) scale(1.06); }
  }
  @keyframes hjTileStarSleep {
    0%, 100% { transform: translate(15px, 32px) scale(0.95); opacity: 0.88; }
    50%      { transform: translate(13px, 29px) scale(1.02); opacity: 1; }
  }

  @keyframes hjTilePoofL {
    0%   { opacity: 0; transform: translate(8px, 4px) scale(0.3); }
    24%  { opacity: 0.92; transform: translate(0, 0) scale(1); }
    100% { opacity: 0; transform: translate(-10px, -8px) scale(1.3); }
  }
  @keyframes hjTilePoofR {
    0%   { opacity: 0; transform: translate(-8px, 4px) scale(0.3); }
    24%  { opacity: 0.92; transform: translate(0, 0) scale(1); }
    100% { opacity: 0; transform: translate(10px, -8px) scale(1.3); }
  }
  @keyframes hjTilePageL {
    0%   { opacity: 0; transform: translate(-4px, -4px) rotate(-14deg); }
    20%  { opacity: 0.95; }
    62%  { opacity: 0.85; transform: translate(24px, 0) rotate(0deg) scale(0.4); }
    78%, 100% { opacity: 0; }
  }
  @keyframes hjTilePageR {
    0%   { opacity: 0; transform: translate(4px, -4px) rotate(14deg); }
    20%  { opacity: 0.95; }
    62%  { opacity: 0.85; transform: translate(-24px, 0) rotate(0deg) scale(0.4); }
    78%, 100% { opacity: 0; }
  }

  @keyframes hjTileBreath {
    0%, 100% { transform: scale(1, 1); }
    50%      { transform: scale(0.99, 1.022); }
  }
  @keyframes hjTileSleep {
    0%, 100% { transform: scale(1, 1); }
    50%      { transform: scale(1.018, 0.975); }
  }
  @keyframes hjTileSeal {
    0%, 100% { transform: translateY(0px) scale(1, 1); }
    50%      { transform: translateY(-3.5px) scale(0.988, 1.02); }
  }
  @keyframes hjTileShake {
    0%, 70%, 100% { transform: translateX(0px); }
    76%           { transform: translateX(-2px); }
    82%           { transform: translateX(2px); }
    88%           { transform: translateX(-1.2px); }
    94%           { transform: translateX(1.2px); }
  }
  @keyframes hjTileJump {
    0%, 100% { transform: translateY(0px) scale(1, 1); }
    16%      { transform: translateY(0px) scale(1.03, 0.96); }
    44%      { transform: translateY(-8px) scale(0.98, 1.02); }
    74%      { transform: translateY(0px) scale(1.02, 0.98); }
  }

  /* Recent Lifecycle Events */
  .hist {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 9px 12px;
  }
  .hist-head { font-size: 11px; color: var(--muted); font-weight: 700; margin-bottom: 6px; }
  .hist ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
  .hist li { display: flex; align-items: center; gap: 7px; font-size: 11px; }
  .hist li.empty { color: var(--subtle); font-style: italic; }
  .hist li i { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }
  .hist li span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .h-tool { color: #F6C177; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 10px; }
  html[data-theme="light"] .h-tool { color: #B45309; }
  .hist li time { color: var(--subtle); font-size: 10px; flex-shrink: 0; font-variant-numeric: tabular-nums; }

  @media (prefers-reduced-motion: reduce) {
    .action-tile .t-stage img, .action-tile .t-fx, .action-tile .t-star, .action-tile .t-seal-floor, .action-tile .t-poof, .action-tile .t-pack-snap, .action-tile .t-pack-note { animation: none !important; }
  }
  ${sharedCss}
  .hero-stage-box .pet-stage.pet-stage .hover-card {
    bottom: 42px !important;
    top: auto !important;
    max-height: 356px;
  }
  @media (max-width: 820px) {
    .hero-stage-box .pet-stage.pet-stage .hover-card {
      bottom: auto !important;
      top: calc(100% + 6px) !important;
      z-index: 60;
    }
  }
`;

const stageHtml = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>Hajimi Starlight</title><style>${stageCss}</style></head>
<body><div id="app"></div><script>${stageJs}</script></body>
</html>`;
fs.writeFileSync(path.join(uiDir, 'stage.html'), stageHtml, 'utf-8');

// 2. Write overlay.html (Lightweight transparent macOS floating widget; overlayJs built in parallel above)
const overlayCss = `
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0;
    width: 100%; height: 100%;
    overflow: hidden;
    background: transparent !important;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
    pointer-events: none;
  }
  #app {
    width: 100%; height: 100%;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 390px;
    pointer-events: none;
  }
  ${sharedCss}
  .hero-stage-box .pet-stage.pet-stage .hover-card {
    bottom: 42px !important;
    top: auto !important;
    max-height: 356px;
  }
  @media (max-width: 820px) {
    .hero-stage-box .pet-stage.pet-stage .hover-card {
      bottom: auto !important;
      top: calc(100% + 6px) !important;
      z-index: 60;
    }
  }
`;

const overlayHtml = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>Hajimi Starlight Overlay</title><style>${overlayCss}</style></head>
<body><div id="app"></div><script>${overlayJs}</script></body>
</html>`;
fs.writeFileSync(path.join(uiDir, 'overlay.html'), overlayHtml, 'utf-8');

console.log(`Built stage.html (${Buffer.byteLength(stageHtml)} B) & overlay.html (${Buffer.byteLength(overlayHtml)} B)`);

// 3. Auto-sync README preview GIFs when Pillow/NumPy is available
const previewScript = path.resolve('..', 'scripts', 'build_readme_previews.py');
if (fs.existsSync(previewScript)) {
  try {
    execFileSync('python3', [previewScript, '--if-pil'], { stdio: 'inherit' });
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      console.warn('Warning: python3 not found; skipping README preview sync.');
    } else {
      throw err;
    }
  }
}
