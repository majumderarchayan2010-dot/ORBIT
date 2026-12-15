/* Dot Field — vanilla port of React Bits' WebGL background.
   Same shaders and lens math, no React/Tailwind dependency. UI-only. */
(function () {
  'use strict';

  const PIXEL_BUDGET = 9e6;
  const MAX_DOTS = 120000;
  const PATTERNS = { grid: 0, hex: 1, spiral: 2, scatter: 3 };
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

  const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aDot;
uniform vec2 uSize;
uniform float uPixel;
uniform float uRadius;
uniform float uCell;
uniform vec4 uLens;
uniform vec2 uWarp;
uniform vec3 uGlow;
uniform vec3 uFrom;
uniform vec3 uTo;
uniform vec4 uGlowColor;
uniform vec3 uGradient;
uniform float uTime;
uniform float uWave;
uniform float uSparkle;
uniform float uFocus;
uniform float uBase;
uniform float uLight;
out vec2 vLocal;
out float vRadius;
out float vBlur;
out float vHalo;
out float vHaloWidth;
out vec3 vColor;
out float vAlpha;

vec3 toRgb(vec3 lab) {
  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s = lab.x - 0.0894841775 * lab.y - 1.291485548 * lab.z;
  vec3 lms = vec3(l * l * l, m * m * m, s * s * s);
  vec3 lin = clamp(vec3(
    4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z,
    -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
    -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.707614701 * lms.z
  ), 0.0, 1.0);
  return mix(lin * 12.92, 1.055 * pow(lin, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, lin));
}

vec3 blend(vec3 a, vec3 b, float t) {
  vec2 ab = mix(a.yz, b.yz, t);
  float chroma = mix(length(a.yz), length(b.yz), t);
  float len = length(ab);
  return vec3(mix(a.x, b.x, t), len > 1e-5 ? ab * (chroma / len) : ab);
}

vec3 wave(vec2 p, float t) {
  float ay = p.x * 0.018 + t + 1.1 * sin(p.y * 0.016 - t * 0.4);
  float ax = p.y * 0.021 + t * 0.7 + 1.3 * sin(p.x * 0.013 + t * 0.3);
  float spread = cos(ay) * 0.0176 * cos(p.y * 0.016 - t * 0.4) + 0.5 * cos(ax) * 0.0169 * cos(p.x * 0.013 + t * 0.3);
  return uWave * vec3(0.5 * sin(ax), sin(ay), spread);
}

void main() {
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec2 center = uSize * 0.5;
  vec3 swell = wave(aDot.xy, uTime);
  vec2 source = center + (aDot.xy - center) * mix(1.12, 1.0, uFocus) + swell.xy;

  vec2 rel = source - uLens.xy;
  float x = length(rel) / uLens.z;
  float y = clamp(1.0 - x * x, 0.0, 1.0);
  float w = y * y * y;
  float k = uWarp.x * uLens.w;
  float grow = 1.0 + k * w;
  float spread = 1.0 + k * (w - 6.0 * x * x * y * y);
  float theta = uWarp.y * uLens.w * w;
  vec2 turn = vec2(cos(theta), sin(theta));
  vec2 display = uLens.xy + vec2(turn.x * rel.x - turn.y * rel.y, turn.y * rel.x + turn.x * rel.y) * grow;
  float scale = sqrt(max(grow * spread, 0.02));

  float spark = 0.0;
  if (uSparkle > 0.0) {
    float phase = 0.5 + 0.5 * sin(uTime * (0.55 + aDot.w * 0.9) + aDot.z * 6.2831853);
    spark = pow(phase, 48.0) * step(0.72, fract(aDot.z * 7.31 + aDot.w * 3.17)) * uSparkle;
  }

  float pool = 0.0;
  if (uGlow.x > 0.0) {
    float g = length(display - uLens.xy) / uGlow.x;
    float q = clamp(1.0 - g * g, 0.0, 1.0);
    pool = q * q * uGlow.y * uLens.w;
  }

  float radius = uRadius * (1.0 + 0.7 * spark);
  float device = radius * scale * uPixel;
  float fade = 1.0;
  if (device < 0.75) {
    fade = device * device / 0.5625;
    radius = 0.75 / (scale * uPixel);
  }
  float blur = (1.0 - uFocus) * uCell * 0.42;
  float energy = pow(radius / (radius + blur), 1.15);
  float halo = pool * uGlow.z;
  float haloWidth = 2.0 + radius * 1.5;
  float pad = radius + blur * 1.2 + 1.5 / (scale * uPixel) + (halo > 0.0 ? haloWidth * 2.5 : 0.0);

  float t = clamp(dot(aDot.xy - center, uGradient.xy) / uGradient.z + 0.5, 0.0, 1.0);
  vec3 tone = blend(uFrom, uTo, t);
  vec3 deep = vec3(tone.x * 0.72, tone.yz * 1.3);
  vec3 base = toRgb(tone);
  vec3 lit = toRgb(mix(deep, uGlowColor.xyz, uGlowColor.w));
  vec3 color = mix(base, lit, clamp(pool, 0.0, 1.0) * 0.8);
  color = mix(color, uLight > 0.5 ? color * 0.6 : vec3(1.0), spark * 0.55);

  vLocal = corner * pad;
  vRadius = radius + blur;
  vBlur = blur * 0.7;
  vHalo = halo;
  vHaloWidth = haloWidth;
  vColor = color;
  float shade = clamp(1.0 - swell.z * 2.5, 0.4, 1.6);
  vAlpha = mix(min(uBase * shade, 1.0), 1.0, clamp(max(pool, spark), 0.0, 1.0)) * fade * energy * smoothstep(0.0, 0.25, uFocus + 0.08);
  vec2 point = display + corner * pad * scale;
  gl_Position = vec4(point.x / uSize.x * 2.0 - 1.0, 1.0 - point.y / uSize.y * 2.0, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;
uniform float uOpacity;
in vec2 vLocal;
in float vRadius;
in float vBlur;
in float vHalo;
in float vHaloWidth;
in vec3 vColor;
in float vAlpha;
out vec4 fragColor;

void main() {
  float dist = length(vLocal);
  float d = dist - vRadius;
  float edge = max(fwidth(dist), 1e-4) + vBlur;
  float cover = 1.0 - smoothstep(-0.5 * edge, 0.5 * edge, d);
  float glow = vHalo * exp(-max(d, 0.0) / vHaloWidth) * 0.5;
  float alpha = min(cover + glow, 1.0) * vAlpha * uOpacity;
  if (alpha < 0.002) discard;
  fragColor = vec4(vColor * alpha, alpha);
}`;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const parseColor = (value) => {
    const text = String(value || '').trim();
    const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
    if (hex) {
      const full = hex[1].length === 3 ? hex[1].replace(/./g, d => d + d) : hex[1];
      return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255);
    }
    const rgb = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(text);
    if (rgb) return [rgb[1], rgb[2], rgb[3]].map(c => clamp(parseFloat(c) / 255, 0, 1));
    return null;
  };
  const toLinear = c => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const toOklab = (color) => {
    const [r, g, b] = color.map(toLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    ];
  };
  const toInk = (value, fallback, light) => {
    const lab = toOklab(parseColor(value) || fallback);
    if (!light) return lab;
    const hue = (Math.atan2(lab[2], lab[1]) * 180) / Math.PI;
    const warmth = clamp(1 - Math.abs(hue - 85) / 40, 0, 1);
    const ceiling = 0.6 + 0.16 * warmth * warmth * (3 - 2 * warmth);
    if (lab[0] <= ceiling) return lab;
    const boost = 1 + (lab[0] - ceiling) * 1.6;
    return [ceiling, lab[1] * boost, lab[2] * boost];
  };
  const chroma = value => {
    const lab = toOklab(parseColor(value) || [1, 1, 1]);
    return Math.hypot(lab[1], lab[2]);
  };
  const hash = (a, b, c) => {
    let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1274126177)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const lensReach = (radius, strength, twist) => {
    let peak = 0;
    for (let i = 1; i < 48; i++) {
      const x = i / 48;
      const w = (1 - x * x) ** 3;
      const sigma = x * radius;
      const grow = 1 + strength * w;
      const theta = twist * w;
      peak = Math.max(peak, Math.hypot(sigma * (grow * Math.cos(theta) - 1), sigma * grow * Math.sin(theta)));
    }
    return peak;
  };
  const buildDots = (width, height, step, pattern, margin) => {
    const cx = width / 2, cy = height / 2;
    const minX = -margin, maxX = width + margin, minY = -margin, maxY = height + margin;
    const out = [];
    const push = (x, y, a, b) => { if (x >= minX && x <= maxX && y >= minY && y <= maxY) out.push(x, y, a, b); };
    if (pattern === PATTERNS.spiral) {
      const spacing = step / Math.sqrt(Math.PI);
      const reach = Math.hypot(width / 2 + margin, height / 2 + margin);
      const count = Math.ceil((reach / spacing) ** 2);
      for (let i = 0; i < count; i++) {
        const r = spacing * Math.sqrt(i + 0.5);
        const angle = i * GOLDEN_ANGLE;
        push(cx + r * Math.cos(angle), cy + r * Math.sin(angle), hash(i, 0, 3), hash(i, 0, 4));
      }
    } else {
      const rowStep = pattern === PATTERNS.hex ? (step * Math.sqrt(3)) / 2 : step;
      const cols = Math.ceil((width / 2 + margin) / step) + 1;
      const rows = Math.ceil((height / 2 + margin) / rowStep) + 1;
      for (let row = -rows; row <= rows; row++) {
        for (let col = -cols; col <= cols; col++) {
          let x = cx + col * step + (pattern === PATTERNS.hex && row & 1 ? step / 2 : 0);
          let y = cy + row * rowStep;
          if (pattern === PATTERNS.scatter) {
            x += (hash(col, row, 1) - 0.5) * step * 0.8;
            y += (hash(col, row, 2) - 0.5) * step * 0.8;
          }
          push(x, y, hash(col, row, 3), hash(col, row, 4));
        }
      }
    }
    return new Float32Array(out);
  };
  const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('[ORBIT DotField] shader:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  };
  const link = gl => {
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('[ORBIT DotField] link:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return null;
    }
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i);
      if (info) uniforms[info.name] = gl.getUniformLocation(program, info.name);
    }
    return { program, uniforms };
  };

  /* Dashboard-tuned defaults: quiet field, visible lens, subtle glow. */
  const DEFAULTS = {
    dotRadius: 1.15, dotSpacing: 15, pattern: 'grid',
    gradientFrom: '#1f2de6', gradientTo: '#7c6cf0', gradientAngle: 135,
    cursorRadius: 230, bulgeStrength: .48, twist: 10,
    glowColor: '#ffffff', glowRadius: 150, glowIntensity: .55,
    baseOpacity: .42, waveAmplitude: 1.6, sparkle: true, speed: .7,
    holdToZoom: false, intro: true, lightMode: true, opacity: .9, maxRatio: 2
  };

  function mount(container, canvas, overrides) {
    if (!container || !canvas) return { setTheme() {}, destroy() {} };
    const gl = canvas.getContext('webgl2', {
      alpha: true, premultipliedAlpha: true, antialias: false,
      depth: false, stencil: false, powerPreference: 'high-performance'
    });
    const shader = gl && link(gl);
    if (!gl || !shader) {
      container.classList.add('dot-field--fallback');
      return { setTheme() {}, destroy() {} };
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = Object.assign({}, DEFAULTS, overrides);
    const direction = (() => {
      const a = (s.gradientAngle * Math.PI) / 180;
      return [Math.sin(a), -Math.cos(a)];
    })();

    const settings = {
      radius: clamp(s.dotRadius, .25, 12),
      step: clamp(s.dotRadius, .25, 12) * 2 + clamp(s.dotSpacing, 1, 200),
      pattern: PATTERNS[s.pattern] ?? 0,
      from: toInk(s.gradientFrom, [.32, .15, 1], s.lightMode),
      to: toInk(s.gradientTo, [1, .62, .99], s.lightMode),
      glowColor: toInk(s.glowColor, [1, 1, 1], s.lightMode),
      glowWeight: s.lightMode ? clamp((chroma(s.glowColor) - .02) / .06, 0, 1) : 1,
      direction,
      lensRadius: clamp(s.cursorRadius, 20, 2000),
      strength: clamp(s.bulgeStrength, -1, 1),
      twist: (clamp(s.twist, -360, 360) * Math.PI) / 180,
      glowRadius: Math.max(0, s.glowRadius),
      glowIntensity: clamp(s.glowIntensity, 0, 2),
      base: clamp(s.baseOpacity, 0, 1),
      wave: clamp(s.waveAmplitude, 0, 60),
      sparkle: s.sparkle ? 1 : 0,
      speed: Math.max(0, s.speed),
      holdToZoom: s.holdToZoom,
      intro: s.intro,
      light: s.lightMode,
      opacity: clamp(s.opacity, 0, 1),
      maxRatio: clamp(s.maxRatio, .5, 3)
    };

    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    gl.vertexAttribDivisor(0, 1);
    gl.bindVertexArray(null);

    const size = { width: 1, height: 1, ratio: 1 };
    const pointer = { x: 0, y: 0, inside: false, down: false };
    const lens = { x: 0, y: 0, vx: 0, vy: 0, presence: 0, zoom: 0, ready: false };
    let layoutKey = '', count = 0, time = Math.random() * 100;
    let focus = settings.intro && !reduced ? 0 : 1;
    let raf = 0, last = 0, resizePending = true, lost = false;
    let visible = true, pageVisible = document.visibilityState !== 'hidden';

    const strengthOf = (v, zoom) => {
      const base = v.strength >= 0 ? v.strength * 1.2 : v.strength * .7;
      return clamp(base * (1 + zoom * .6), -.85, 1.45);
    };
    const layout = () => {
      const reach = lensReach(settings.lensRadius, strengthOf(settings, settings.holdToZoom ? 1 : 0), settings.twist * (settings.holdToZoom ? 1.6 : 1));
      const margin = Math.ceil(reach + settings.wave + settings.step * 2);
      const area = (size.width + margin * 2) * (size.height + margin * 2);
      const step = Math.max(settings.step, Math.sqrt(area / MAX_DOTS));
      const key = `${size.width}|${size.height}|${step}|${settings.pattern}|${margin}`;
      if (key === layoutKey) return;
      layoutKey = key;
      const data = buildDots(size.width, size.height, step, settings.pattern, margin);
      count = data.length / 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    };
    const applyResize = () => {
      const rect = container.getBoundingClientRect();
      const cssWidth = Math.max(1, rect.width), cssHeight = Math.max(1, rect.height);
      const ratio = Math.min(window.devicePixelRatio || 1, settings.maxRatio, Math.sqrt(PIXEL_BUDGET / (cssWidth * cssHeight)));
      const width = Math.max(1, Math.round(cssWidth * ratio)), height = Math.max(1, Math.round(cssHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
      size.width = cssWidth; size.height = cssHeight; size.ratio = width / cssWidth;
      layout();
    };

    const frame = now => {
      raf = 0;
      if (resizePending) { resizePending = false; applyResize(); }
      if (lost) return;
      const dt = clamp((now - last) / 1000 || 0, 0, .05);
      last = Math.max(last, now);
      if (!reduced) time += dt * settings.speed;
      if (focus < 1) focus = Math.min(1, focus + dt / 1.8);

      const tracking = pointer.inside;
      if (tracking && (!lens.ready || lens.presence < .01)) {
        lens.x = pointer.x; lens.y = pointer.y; lens.vx = 0; lens.vy = 0; lens.ready = true;
      }
      if (lens.ready) {
        const omega = 18, f = 1 + 2 * dt * omega, oo = omega * omega;
        const hoo = dt * oo, hhoo = dt * hoo, inv = 1 / (f + hhoo);
        const nx = (f * lens.x + dt * lens.vx + hhoo * pointer.x) * inv;
        const ny = (f * lens.y + dt * lens.vy + hhoo * pointer.y) * inv;
        lens.vx = (lens.vx + hoo * (pointer.x - lens.x)) * inv;
        lens.vy = (lens.vy + hoo * (pointer.y - lens.y)) * inv;
        lens.x = nx; lens.y = ny;
      }
      const presenceTarget = tracking ? 1 : 0;
      lens.presence += (presenceTarget - lens.presence) * (1 - Math.exp(-dt / (tracking ? .18 : .4)));
      const zoomTarget = tracking && pointer.down && settings.holdToZoom ? 1 : 0;
      lens.zoom += (zoomTarget - lens.zoom) * (1 - Math.exp(-dt / .14));

      const eased = focus < .5 ? 4 * focus * focus * focus : 1 - Math.pow(-2 * focus + 2, 3) / 2;
      const presence = lens.presence * lens.presence * (3 - 2 * lens.presence);
      const extent = Math.abs(size.width * settings.direction[0]) + Math.abs(size.height * settings.direction[1]);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(shader.program);
      gl.bindVertexArray(vao);
      const u = shader.uniforms;
      gl.uniform2f(u.uSize, size.width, size.height);
      gl.uniform1f(u.uPixel, size.ratio);
      gl.uniform1f(u.uRadius, settings.radius);
      gl.uniform1f(u.uCell, settings.step);
      gl.uniform4f(u.uLens, lens.x, lens.y, settings.lensRadius * (1 + lens.zoom * .12), presence);
      gl.uniform2f(u.uWarp, strengthOf(settings, lens.zoom), settings.twist * (1 + lens.zoom * .6));
      gl.uniform3f(u.uGlow, settings.glowRadius * (1 + lens.zoom * .1), settings.glowIntensity * (1 + lens.zoom * .25), settings.light ? 0 : 1);
      gl.uniform3f(u.uFrom, settings.from[0], settings.from[1], settings.from[2]);
      gl.uniform3f(u.uTo, settings.to[0], settings.to[1], settings.to[2]);
      gl.uniform4f(u.uGlowColor, settings.glowColor[0], settings.glowColor[1], settings.glowColor[2], settings.glowWeight);
      gl.uniform3f(u.uGradient, settings.direction[0], settings.direction[1], Math.max(extent, 1));
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uWave, settings.wave);
      gl.uniform1f(u.uSparkle, settings.sparkle);
      gl.uniform1f(u.uFocus, eased);
      gl.uniform1f(u.uBase, settings.light ? Math.min(1, settings.base * 1.3) : settings.base);
      gl.uniform1f(u.uLight, settings.light ? 1 : 0);
      gl.uniform1f(u.uOpacity, settings.opacity);
      if (count) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);

      const moving = Math.abs(pointer.x - lens.x) + Math.abs(pointer.y - lens.y) > .05 || Math.hypot(lens.vx, lens.vy) > .5;
      const settling = Math.abs(presenceTarget - lens.presence) > .002 || Math.abs(zoomTarget - lens.zoom) > .002 || (lens.presence > .002 && moving);
      const animated = !reduced && settings.speed > 0 && (settings.wave > 0 || settings.sparkle > 0);
      if ((focus < 1 || settling || animated) && visible && pageVisible) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (raf || lost || !visible || !pageVisible) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const requestResize = () => { resizePending = true; wake(); };

    const locate = event => {
      const r = container.getBoundingClientRect();
      return {
        x: event.clientX - r.left, y: event.clientY - r.top,
        inside: event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom
      };
    };
    const onMove = event => {
      const p = locate(event);
      pointer.x = p.x; pointer.y = p.y; pointer.inside = p.inside; wake();
    };
    const onDown = event => {
      const p = locate(event);
      pointer.x = p.x; pointer.y = p.y; pointer.inside = p.inside; pointer.down = p.inside; wake();
    };
    const onUp = event => { pointer.down = false; if (event.pointerType !== 'mouse') pointer.inside = false; wake(); };
    const onLeave = () => { pointer.inside = false; pointer.down = false; wake(); };
    const onLost = event => { event.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; };
    const onContext = () => { lost = false; requestResize(); };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onContext);
    const ro = new ResizeObserver(requestResize); ro.observe(container);
    const io = new IntersectionObserver(entries => { visible = entries.some(e => e.isIntersecting); wake(); });
    io.observe(container);
    const onVisibility = () => { pageVisible = document.visibilityState !== 'hidden'; wake(); };
    document.addEventListener('visibilitychange', onVisibility);

    requestResize(); wake();

    return {
      setTheme(dark) {
        settings.light = !dark;
        settings.from = toInk(dark ? '#6b78ff' : s.gradientFrom, [.32, .15, 1], !dark);
        settings.to = toInk(dark ? '#9a7cf0' : s.gradientTo, [1, .62, .99], !dark);
        settings.glowColor = toInk(s.glowColor, [1, 1, 1], !dark);
        settings.glowWeight = !dark ? clamp((chroma(s.glowColor) - .02) / .06, 0, 1) : 1;
        settings.base = clamp(s.baseOpacity, 0, 1);
        wake();
      },
      destroy() {
        cancelAnimationFrame(raf);
        ro.disconnect(); io.disconnect();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        document.removeEventListener('visibilitychange', onVisibility);
        canvas.removeEventListener('webglcontextlost', onLost);
        canvas.removeEventListener('webglcontextrestored', onContext);
        if (!gl.isContextLost()) { gl.deleteBuffer(buffer); gl.deleteVertexArray(vao); gl.deleteProgram(shader.program); }
      }
    };
  }

  window.OrbitDotField = { mount };
})();
