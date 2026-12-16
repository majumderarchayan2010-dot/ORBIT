/* Spring Check (vanilla port of React Bits SpringCheck)
   - Animated checkbox with spring fill, tick draw, and strikethrough.
   - Exposes window.OrbitSpringCheck.mount(el, options) and init(root).
*/
(function () {
  'use strict';

  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');
  var VISUAL_DURATION = 0.24; // seconds
  var SWELL = 0.35;
  var RULE_END = 0.84;
  // Simple checkmark path (normalized to 24x24 viewBox), pathLength will be normalized in code
  var TICK_D = 'M4.5 12.5l5 5 10-11';

  function clamp01(v) { return Math.min(1, Math.max(0, v)); }
  function zetaOf(bounce) {
    if (bounce <= 0) return 1;
    return -Math.log(bounce) / Math.sqrt(Math.PI * Math.PI + Math.log(bounce) * Math.log(bounce));
  }

  function readings(t, doneOpacity, strikeLag) {
    var held = clamp01(t);
    return {
      fill: 'scale(' + Math.max(t, 0) + ')',
      box: 'scale(' + (1 + SWELL * Math.max(0, t - 1)) + ')',
      tick: 1 - clamp01((held - 0.26) / 0.74),
      word: 1 - (1 - doneOpacity) * held,
      rule: 'scaleX(' + clamp01((held - strikeLag) / Math.max(0.01, RULE_END - strikeLag)) + ')'
    };
  }

  function springAnimate(from, to, bounce, onUpdate, onDone) {
    // damped spring approximation matching "visualDuration/bounce" feel
    if (REDUCE.matches) { onUpdate(to); if (onDone) onDone(); return function () {}; }
    var zeta = zetaOf(bounce);
    // choose omega_n so visual duration roughly matches
    var omega = 8 / Math.max(VISUAL_DURATION, 0.1); // rad/s
    var vel = 0;
    var pos = from;
    var last = null;
    var raf = null;
    var stopped = false;
    // for underdamped case use standard spring; for overdamped/critical use damping
    function step(now) {
      if (stopped) return;
      if (last === null) last = now;
      var dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      // spring toward 'to' (target 0 in displacement space)
      var x = pos - to;
      var acc = -omega * omega * x - 2 * zeta * omega * vel;
      vel += acc * dt;
      pos += vel * dt;
      // allow slight overshoot (swell) naturally; clamp tick/word via readings but keep pos
      onUpdate(pos);
      if (Math.abs(pos - to) < 0.0015 && Math.abs(vel) < 0.01) {
        onUpdate(to);
        if (onDone) onDone();
        return;
      }
      raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return function () { stopped = true; if (raf) cancelAnimationFrame(raf); };
  }

  function mount(btn, opts) {
    if (!btn || btn.__springCheck) return btn && btn.__springCheck;
    opts = opts || {};
    var on = !!opts.checked;
    var disabled = !!opts.disabled;
    var bounce = opts.bounce == null ? 0.2 : +opts.bounce;
    var strikeLag = opts.strikeLag == null ? 0.12 : +opts.strikeLag;
    var doneOpacity = opts.doneOpacity == null ? 0.55 : +opts.doneOpacity;
    var strike = opts.strike || 'left';
    var label = opts.label || (btn.dataset.label || btn.textContent.trim() || 'Item');
    var onChange = opts.onChange || function () {};

    // Build DOM if not already structured
    if (!btn.querySelector('.spring-check__box')) {
      btn.innerHTML =
        '<span class="spring-check__press">' +
          '<span class="spring-check__box">' +
            '<span class="spring-check__ring" aria-hidden="true"></span>' +
            '<span class="spring-check__fill"></span>' +
            '<svg class="spring-check__tick" viewBox="0 0 24 24" aria-hidden="true"><path d="' + TICK_D + '" pathLength="1" stroke-dasharray="1"></path></svg>' +
          '</span>' +
        '</span>' +
        '<span class="spring-check__label">' +
          '<span class="spring-check__word"></span>' +
          (strike !== 'none' ? '<span class="spring-check__rule" aria-hidden="true"></span>' : '') +
        '</span>';
    }
    btn.classList.add('spring-check');
    btn.setAttribute('type', 'button');
    btn.setAttribute('role', 'checkbox');
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
    if (disabled) btn.disabled = true;

    var box = btn.querySelector('.spring-check__box');
    var fill = btn.querySelector('.spring-check__fill');
    var tick = btn.querySelector('.spring-check__tick path');
    var word = btn.querySelector('.spring-check__word');
    var rule = btn.querySelector('.spring-check__rule');
    var wordEl = btn.querySelector('.spring-check__word');
    if (wordEl) wordEl.textContent = label;

    var t = on ? 1 : 0;
    var cancelAnim = null;
    var viaPointer = false;

    function write(val) {
      var r = readings(val, doneOpacity, strikeLag);
      if (fill) fill.style.transform = r.fill;
      if (box) box.style.transform = r.box;
      if (tick) tick.style.strokeDashoffset = String(r.tick);
      if (word) word.style.opacity = String(r.word);
      if (rule) rule.style.transform = r.rule;
    }
    write(t);

    function setChecked(next, optsSet) {
      optsSet = optsSet || {};
      if (next === on) return;
      on = next;
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      var target = on ? 1 : 0;
      if (cancelAnim) cancelAnim();
      if (optsSet.instant || REDUCE.matches) {
        t = target; write(t);
      } else {
        cancelAnim = springAnimate(t, target, bounce, function (v) { t = v; write(v); }, function () { t = target; write(t); });
      }
      if (!optsSet.silent) onChange(on);
    }

    btn.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || btn.disabled) return;
      viaPointer = true;
      btn.dataset.pressed = '';
    });
    function clearPress() { delete btn.dataset.pressed; }
    btn.addEventListener('pointerup', function () {
      // Keep viaPointer true through click so toggles use the smooth spring,
      // then reset shortly after.
      clearPress();
      setTimeout(function () { viaPointer = false; }, 0);
    });
    btn.addEventListener('pointerleave', function () { viaPointer = false; clearPress(); });
    btn.addEventListener('pointercancel', function () { viaPointer = false; clearPress(); });
    btn.addEventListener('click', function (e) {
      if (btn.disabled) return;
      // prevent double-toggle if someone also listens; but we own this control
      e.preventDefault();
      var instant = !viaPointer;
      viaPointer = false;
      var next = !on;
      // manual toggle to control instant
      on = next;
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      var target = on ? 1 : 0;
      if (cancelAnim) cancelAnim();
      if (instant || REDUCE.matches) { t = target; write(t); }
      else { cancelAnim = springAnimate(t, target, bounce, function (v) { t = v; write(v); }, function () { t = target; write(t); }); }
      onChange(on);
    });
    btn.addEventListener('keydown', function (e) {
      // Space/Enter handled by button, but ensure no scroll on space is default for button; fine.
    });

    var api = {
      isChecked: function () { return on; },
      setChecked: function (v, silent) { setChecked(!!v, { silent: !!silent, instant: true }); },
      destroy: function () { if (cancelAnim) cancelAnim(); }
    };
    btn.__springCheck = api;
    return api;
  }

  function init(root) {
    (root || document).querySelectorAll('[data-spring-check]').forEach(function (el) {
      if (el.__springCheck) return;
      mount(el, {
        label: el.dataset.label || el.textContent.trim(),
        checked: el.getAttribute('aria-checked') === 'true' || el.dataset.checked === 'true',
        bounce: el.dataset.bounce ? parseFloat(el.dataset.bounce) : 0.2,
        strikeLag: el.dataset.strikeLag ? parseFloat(el.dataset.strikeLag) : 0.12,
        doneOpacity: el.dataset.doneOpacity ? parseFloat(el.dataset.doneOpacity) : 0.55,
        strike: el.dataset.strike || 'left'
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(document); });
  else init(document);

  window.OrbitSpringCheck = { mount: mount, init: init };
})();
