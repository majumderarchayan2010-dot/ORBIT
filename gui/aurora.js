/* Aurora background (vanilla port inspired by React Bits Aurora, WebGL/OGL-style shader)
   Mount with: window.OrbitAurora.mount(canvasEl, { colorStops: ['#1f2de6','#7fb0ff','#a1ffcb'] })
*/
(function () {
  'use strict';
  var VERT = `#version 300 es
  in vec2 position;
  void main() {
    gl_Position = vec4(position, 0.0, 1.0);
  }`;

  var FRAG = `#version 300 es
  precision highp float;
  uniform float uTime;
  uniform float uAmplitude;
  uniform vec3 uColorStops[3];
  uniform vec2 uResolution;
  uniform float uBlend;
  out vec4 fragColor;

  vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
  float snoise(vec2 v){
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m; m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution;
    vec3 c0 = uColorStops[0];
    vec3 c1 = uColorStops[1];
    vec3 c2 = uColorStops[2];

    float stop0 = 0.0;
    float stop1 = 0.5;
    float stop2 = 1.0;

    vec3 rampColor;
    if (uv.x < stop1) {
      rampColor = mix(c0, c1, smoothstep(stop0, stop1, uv.x));
    } else {
      rampColor = mix(c1, c2, smoothstep(stop1, stop2, uv.x));
    }

    float height = snoise(vec2(uv.x * 2.0 + uTime * 0.1, uTime * 0.25)) * 0.5 * uAmplitude;
    height = exp(height);
    height = (uv.y * 2.0 - height + 0.2);
    float intensity = 0.6 * height;

    float midPoint = 0.20;
    float auroraAlpha = smoothstep(midPoint - uBlend * 0.5, midPoint + uBlend * 0.5, intensity);

    vec3 auroraColor = mix(vec3(0.0), rampColor, clamp(intensity * 1.4, 0.0, 1.0));
    // Premultiply a bit and keep soft edges for light backgrounds
    fragColor = vec4(auroraColor * auroraAlpha, auroraAlpha * 0.9);
  }`;

  function hexToRgb01(hex) {
    var h = String(hex || '').trim().replace('#','');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    if (isNaN(n)) return [0.4, 0.7, 1.0];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('[Aurora] shader compile failed', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function mount(canvas, opts) {
    if (!canvas) return null;
    if (canvas.__aurora) return canvas.__aurora;
    opts = opts || {};
    var colorStops = (opts.colorStops && opts.colorStops.length ? opts.colorStops : ['#5227FF', '#7cff67', '#5227FF']).slice(0,3);
    while (colorStops.length < 3) colorStops.push(colorStops[colorStops.length - 1]);
    var amplitude = opts.amplitude == null ? 1.0 : +opts.amplitude;
    var blend = opts.blend == null ? 0.5 : +opts.blend;
    var speed = opts.speed == null ? 1.0 : +opts.speed;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) {
      canvas.parentElement && canvas.parentElement.classList.add('aurora-bg--fallback');
      return null;
    }

    var vs = compile(gl, gl.VERTEX_SHADER, VERT);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { canvas.parentElement && canvas.parentElement.classList.add('aurora-bg--fallback'); return null; }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[Aurora] program link failed', gl.getProgramInfoLog(prog));
      canvas.parentElement && canvas.parentElement.classList.add('aurora-bg--fallback');
      return null;
    }
    gl.useProgram(prog);

    // Fullscreen triangle
    var tri = new Float32Array([-1,-1, 3,-1, -1,3]);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, tri, gl.STATIC_DRAW);
    var locPos = gl.getAttribLocation(prog, 'position');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    var locTime = gl.getUniformLocation(prog, 'uTime');
    var locAmp = gl.getUniformLocation(prog, 'uAmplitude');
    var locStops = gl.getUniformLocation(prog, 'uColorStops');
    var locRes = gl.getUniformLocation(prog, 'uResolution');
    var locBlend = gl.getUniformLocation(prog, 'uBlend');

    function setColors() {
      var flat = [];
      colorStops.slice(0,3).forEach(function (c) { flat = flat.concat(hexToRgb01(c)); });
      gl.uniform3fv(locStops, new Float32Array(flat));
    }
    setColors();
    gl.uniform1f(locAmp, amplitude);
    gl.uniform1f(locBlend, blend);

    gl.clearColor(0,0,0,0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      var h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(locRes, canvas.width, canvas.height);
    }

    var raf = 0;
    var start = performance.now();
    function frame(now) {
      resize();
      var t = ((now - start) / 1000) * speed * 0.6;
      gl.uniform1f(locTime, t);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduce) raf = requestAnimationFrame(frame);
    }
    resize();
    frame(performance.now());

    var ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(resize); ro.observe(canvas); }

    var api = {
      destroy: function () {
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        canvas.__aurora = null;
      },
      setColors: function (stops) { colorStops = stops.slice(0,3); setColors(); }
    };
    canvas.__aurora = api;
    return api;
  }

  function auto() {
    document.querySelectorAll('[data-aurora]').forEach(function (el) {
      var canvas = el.querySelector('canvas');
      if (!canvas) return;
      var stops = (el.getAttribute('data-aurora') || '').split(',').map(function (s){return s.trim();}).filter(Boolean);
      mount(canvas, { colorStops: stops.length ? stops : undefined, amplitude: 1.0, blend: 0.55, speed: 0.8 });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
  window.OrbitAurora = { mount: mount };
})();
