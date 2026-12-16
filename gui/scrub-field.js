/* Scrub Field (vanilla port of React Bits ScrubField)
   - Drag horizontally to scrub a numeric value (Shift = coarse, Alt = fine)
   - Arrow/Page/Home/End + direct typing supported
   - Rubber-bands past min/max and springs back
   - Exposes window.OrbitScrubField.mount(el, options)
*/
(function () {
  'use strict';

  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
  function decimalsOf(n) {
    var s = String(n);
    var i = s.indexOf('.');
    return i < 0 ? 0 : s.length - i - 1;
  }

  function mount(el, opts) {
    if (!el || el.__scrub) return el && el.__scrub;
    opts = opts || {};
    var label = opts.label || 'Value';
    var suffix = opts.suffix || '';
    var min = opts.min == null ? 0 : +opts.min;
    var max = opts.max == null ? 100 : +opts.max;
    var step = opts.step == null ? 1 : +opts.step;
    var value = clamp(opts.defaultValue == null ? min : +opts.defaultValue, min, max);
    var sensitivity = opts.sensitivity == null ? 2 : +opts.sensitivity;
    var rubberReach = opts.rubberReach == null ? 8 : +opts.rubberReach;
    var returnDuration = opts.returnDuration == null ? 300 : +opts.returnDuration;
    var coarseMultiplier = opts.coarseMultiplier == null ? 10 : +opts.coarseMultiplier;
    var fineMultiplier = opts.fineMultiplier == null ? 0.1 : +opts.fineMultiplier;
    var showDelta = opts.showDelta !== false;
    var showFill = opts.showFill !== false;
    var onChange = opts.onChange || function () {};
    var onCommit = opts.onCommit || function () {};

    var baseDecimals = decimalsOf(step);
    var fineDecimals = Math.min(6, baseDecimals + decimalsOf(fineMultiplier));

    function fmt(v) {
      var scaled = v * Math.pow(10, baseDecimals);
      return v.toFixed(Math.abs(scaled - Math.round(scaled)) < 1e-6 ? baseDecimals : fineDecimals);
    }
    function signed(d) { return (d < 0 ? '-' : '+') + fmt(Math.abs(d)); }

    var reach = (rubberReach / 100) * Math.max(max - min, Number.EPSILON);
    function bend(raw) { return reach ? Math.sign(raw) * reach * Math.log1p(Math.abs(raw) / reach) : 0; }
    function unbend(over) { return reach ? Math.sign(over) * reach * Math.expm1(Math.abs(over) / reach) : 0; }
    function toShown(raw) { var c = clamp(raw, min, max); return c + bend(raw - c); }
    function toRaw(shown) { var c = clamp(shown, min, max); return c + unbend(shown - c); }
    function multOf(e) { return e.shiftKey ? coarseMultiplier : e.altKey ? fineMultiplier : 1; }

    el.classList.add('scrub-field');
    el.innerHTML =
      (showFill ? '<span class="scrub-field__track" aria-hidden="true"><span class="scrub-field__fill"></span></span>' : '') +
      '<label class="scrub-field__handle">' +
        '<svg width="9" height="14" viewBox="0 0 9 14" fill="currentColor" aria-hidden="true">' +
          [2, 7, 12].map(function (y) { return '<g><circle cx="2" cy="' + y + '" r="1.25"/><circle cx="7" cy="' + y + '" r="1.25"/></g>'; }).join('') +
        '</svg>' +
        '<span class="scrub-field__label"></span>' +
      '</label>' +
      '<input class="scrub-field__input" type="text" inputMode="decimal" role="spinbutton" />' +
      (suffix ? '<span class="scrub-field__suffix" aria-hidden="true"></span>' : '') +
      (showDelta ? '<span class="scrub-field__ghost" aria-hidden="true"></span>' : '');

    var fill = el.querySelector('.scrub-field__fill');
    var labelEl = el.querySelector('.scrub-field__label');
    var input = el.querySelector('.scrub-field__input');
    var suffixEl = el.querySelector('.scrub-field__suffix');
    var ghost = el.querySelector('.scrub-field__ghost');
    labelEl.textContent = label;
    if (suffixEl) suffixEl.textContent = suffix;
    input.setAttribute('aria-valuemin', String(min));
    input.setAttribute('aria-valuemax', String(max));
    input.setAttribute('aria-label', label);

    var display = value; // visual (can overshoot)
    var typing = false;
    var drag = null;
    var movedRef = false;
    var raf = null;
    var springState = null;

    function setDirty() { el.dataset.dirty = (Math.abs(value - (opts.defaultValue == null ? min : opts.defaultValue)) > 1e-9) ? 'true' : 'false'; }
    function renderDisplay(d) {
      display = d;
      if (!typing) input.value = fmt(d);
      if (fill) {
        var pct = (clamp(d, min, max) - min) / Math.max(max - min, Number.EPSILON) * 100;
        fill.style.width = pct + '%';
      }
      var over = d < min - 1e-9 || d > max + 1e-9;
      el.dataset.over = over ? 'true' : 'false';
      // lean transform
      if (over && !REDUCE.matches) {
        var lean = clamp((d - clamp(d, min, max)) / (reach || 1), -1, 1) * 4;
        el.style.transform = 'translateX(' + lean.toFixed(2) + 'px)';
      } else {
        el.style.transform = '';
      }
    }
    function commit(next, silent) {
      var rounded = clamp(Number(next.toFixed(fineDecimals)), min, max);
      if (Math.abs(rounded - value) < 1e-9) return false;
      value = rounded;
      input.setAttribute('aria-valuenow', String(value));
      input.setAttribute('aria-valuetext', fmt(value) + (suffix ? ' ' + suffix : ''));
      setDirty();
      if (!silent) onChange(value);
      return true;
    }
    function setValue(next, optsSet) {
      optsSet = optsSet || {};
      commit(next, !!optsSet.silent);
      cancelSpring();
      renderDisplay(value);
      if (!optsSet.silentCommit && optsSet.commit) onCommit(value);
    }

    function cancelSpring() { if (raf) { cancelAnimationFrame(raf); raf = null; } springState = null; }
    function springDisplay(to) {
      if (REDUCE.matches) { renderDisplay(to); return; }
      cancelSpring();
      var from = display;
      var vel = 0;
      var k = 700, mass = 0.9, bounce = 0;
      var damping = 2 * Math.sqrt(k * mass) * (1 - bounce);
      var last = null;
      springState = { to: to };
      function frame(now) {
        if (!springState || springState.to !== to) return;
        if (last === null) last = now;
        var dt = Math.min((now - last) / 1000, 0.032);
        last = now;
        var disp = from - to;
        var force = -k * disp - damping * vel;
        var acc = force / mass;
        vel += acc * dt;
        from += vel * dt;
        renderDisplay(from);
        if (Math.abs(from - to) < 0.01 && Math.abs(vel) < 0.02) { renderDisplay(to); raf = null; springState = null; return; }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    }

    // init
    input.value = fmt(value);
    input.setAttribute('aria-valuenow', String(value));
    input.setAttribute('aria-valuetext', fmt(value) + (suffix ? ' ' + suffix : ''));
    setDirty();
    renderDisplay(value);

    // pointer scrub
    el.addEventListener('pointerdown', function (e) {
      if (drag || e.button !== 0 || typing) return;
      if (e.target.closest('input') && typing) return;
      // allow focusing input on click without starting drag logic interfering; we detect move
      if (e.pointerType !== 'touch') e.preventDefault();
      cancelSpring();
      movedRef = false;
      drag = {
        id: e.pointerId, x: e.clientX, raw: toRaw(display),
        mult: multOf(e), moved: false, before: value,
        slack: e.pointerType === 'touch' ? 8 : 3,
        left: el.getBoundingClientRect().left
      };
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
    });

    el.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.abs(e.clientX - drag.x) < drag.slack) return;
        drag.moved = true;
        movedRef = true;
        drag.x = e.clientX;
        el.dataset.dragging = 'true';
        document.documentElement.style.cursor = 'ew-resize';
      }
      var m = multOf(e);
      if (m !== drag.mult) { drag.mult = m; drag.raw = toRaw(display); drag.x = e.clientX; }
      var raw = drag.raw + Math.round((e.clientX - drag.x) / sensitivity) * step * m;
      var shown = toShown(raw);
      renderDisplay(shown);
      commit(clamp(raw, min, max));
      if (ghost) {
        ghost.style.translate = 'calc(' + (e.clientX - drag.left) + 'px - 50%) -100%';
        ghost.textContent = signed(shown - drag.before);
      }
    });

    function endDrag(cancel) {
      if (!drag) return;
      var g = drag;
      drag = null;
      el.dataset.dragging = 'false';
      document.documentElement.style.cursor = '';
      if (cancel) {
        commit(g.before);
        renderDisplay(value);
        return;
      }
      if (!g.moved) {
        input.focus();
        return;
      }
      var bound = clamp(display, min, max);
      if (Math.abs(display - bound) > 0.001) springDisplay(bound);
      else renderDisplay(bound);
      if (g.moved && Math.abs(value - g.before) > 1e-9) onCommit(value);
    }

    el.addEventListener('pointerup', function () { endDrag(false); });
    el.addEventListener('pointercancel', function () { endDrag(true); });
    el.addEventListener('lostpointercapture', function () { endDrag(false); });

    // keyboard
    input.addEventListener('keydown', function (e) {
      var typedNumber = (typing && input.value.trim() !== '') ? Number(input.value) : NaN;
      var from = Number.isNaN(typedNumber) ? value : typedNumber;
      var delta = null;
      if (e.key === 'ArrowUp') delta = step * multOf(e);
      else if (e.key === 'ArrowDown') delta = -step * multOf(e);
      else if (e.key === 'PageUp') delta = step * coarseMultiplier;
      else if (e.key === 'PageDown') delta = -step * coarseMultiplier;
      if (delta !== null || e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        typing = false; el.dataset.typing = 'false';
        commit(delta !== null ? from + delta : (e.key === 'Home' ? min : max));
        renderDisplay(value);
        input.value = fmt(value);
        onCommit(value);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        input.blur();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        typing = false; el.dataset.typing = 'false';
        input.value = fmt(value);
        renderDisplay(value);
        input.blur();
      }
    });
    input.addEventListener('focus', function () { typing = true; el.dataset.typing = 'true'; input.select(); });
    input.addEventListener('input', function () { typing = true; el.dataset.typing = 'true'; });
    input.addEventListener('blur', function () {
      if (typing) {
        var n = parseFloat(String(input.value).replace(/[^\d.\-]/g, ''));
        if (!Number.isNaN(n)) { commit(n); onCommit(value); }
      }
      typing = false; el.dataset.typing = 'false';
      renderDisplay(value);
      input.value = fmt(value);
    });

    // prevent label click from re-focusing weirdly after drag
    el.querySelector('.scrub-field__handle').addEventListener('click', function (e) {
      if (movedRef) e.preventDefault();
    });

    var api = {
      getValue: function () { return value; },
      setValue: function (v, silent) {
        commit(v, !!silent);
        cancelSpring();
        renderDisplay(value);
      },
      setRange: function (newMin, newMax) {
        min = +newMin; max = +newMax;
        input.setAttribute('aria-valuemin', String(min));
        input.setAttribute('aria-valuemax', String(max));
      }
    };
    el.__scrub = api;
    return api;
  }

  window.OrbitScrubField = { mount: mount };
})();
