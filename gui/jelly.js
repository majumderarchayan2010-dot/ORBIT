/* Jelly Radio + Jelly press (vanilla port of React Bits JellyRadio)
   - initJellyRadios(): upgrades .jelly-radio groups with the swell/barge spring.
   - initJellyPress(): adds a jelly squash to standalone clickable buttons.
   No dependencies. Respects prefers-reduced-motion. */
(function () {
  'use strict';

  var REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* --- tiny spring solver (critically-damped-ish, matches motion/react feel) --- */
  function springTo(mv, prop, to, cfg, delay) {
    var k = cfg.k, bounce = cfg.bounce, mass = cfg.mass || 0.9;
    var damping = 2 * Math.sqrt(k * mass) * (1 - bounce);
    var from = mv[prop];
    if (REDUCE.matches) { mv[prop] = to; mv['v' + prop] = 0; mv.render(); return; }
    var vel = mv['v' + prop] || 0;
    var start = performance.now() + (delay || 0) * 1000;
    var last = null;
    var running = true;
    function cancel() { running = false; }
    // cancel previous for this prop
    if (mv['cancel_' + prop]) mv['cancel_' + prop]();
    mv['cancel_' + prop] = cancel;
    function frame(now) {
      if (!running) return;
      if (now < start) { requestAnimationFrame(frame); return; }
      if (last === null) last = now;
      var dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      // semi-implicit euler spring
      var disp = from - to;
      var force = -k * disp - damping * vel;
      var acc = force / mass;
      vel += acc * dt;
      from += vel * dt;
      mv[prop] = from;
      mv.render();
      if (Math.abs(from - to) < 0.0015 && Math.abs(vel) < 0.01) {
        mv[prop] = to; mv['v' + prop] = 0; mv.render(); return;
      }
      mv['v' + prop] = vel;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function makeMV(el) {
    return {
      el: el, x: 0, sx: 1, sy: 1, vx: 0, vsx: 0, vsy: 0,
      render: function () {
        this.el.style.transform = 'translateX(' + this.x.toFixed(3) + 'px) scale(' + this.sx.toFixed(4) + ',' + this.sy.toFixed(4) + ')';
      }
    };
  }

  function initJellyRadio(group) {
    if (group.__jellyInit) return;
    group.__jellyInit = true;
    var chips = Array.prototype.slice.call(group.querySelectorAll('.jelly-radio__chip'));
    if (!chips.length) return;
    var mvs = chips.map(makeMV);
    var widths = [];
    var applied = chips.findIndex(function (c) { return c.getAttribute('data-on') === 'true'; });
    if (applied < 0) applied = 0;

    var opts = {
      swell: parseFloat(group.dataset.swell || '0.2'),
      barge: parseFloat(group.dataset.barge || '6'),
      shrink: parseFloat(group.dataset.shrink || '0.05'),
      jelly: parseFloat(group.dataset.jelly || '1'),
      bounce: parseFloat(group.dataset.bounce || '0.25'),
      stagger: parseFloat(group.dataset.stagger || '22'),
      stiffness: parseFloat(group.dataset.stiffness || '580')
    };

    function measure() {
      widths = chips.map(function (el) { return el.offsetWidth || 0; });
      var chipH = (chips[0] && chips[0].offsetHeight) || 0;
      var maxW = Math.max.apply(null, [0].concat(widths));
      group.style.setProperty('--jr-pad-x', (Math.ceil((maxW * opts.swell * 1.3) / 2 + opts.barge) + 2) + 'px');
      group.style.setProperty('--jr-pad-y', (Math.ceil((chipH * opts.swell) / 2) + 2) + 'px');
    }

    function apply(sel, instant) {
      var rtl = getComputedStyle(group).direction === 'rtl';
      var push = ((widths[sel] || 0) * opts.swell) / 2 + opts.barge;
      for (var i = 0; i < chips.length; i++) {
        var mv = mvs[i];
        var on = i === sel;
        var far = Math.abs(i - sel);
        var dir = (i === sel ? 0 : (i > sel ? 1 : -1)) * (rtl ? -1 : 1);
        var x = dir * push * (far < 2 ? 1 : 0.72);
        var s = on ? 1 + opts.swell : 1 - opts.shrink / Math.max(far, 1);
        if (instant || REDUCE.matches) {
          mv.x = x; mv.sx = s; mv.sy = s; mv.vx = mv.vsx = mv.vsy = 0;
          if (mv.cancel_x) mv.cancel_x(); if (mv.cancel_sx) mv.cancel_sx(); if (mv.cancel_sy) mv.cancel_sy();
          mv.render();
          continue;
        }
        var k = opts.stiffness * (1 - 0.12 * Math.min(far, 3));
        var inFlight = (mv.vx || mv.vsx || mv.vsy);
        var delay = inFlight ? 0 : (far * opts.stagger) / 1000;
        var j = opts.jelly;
        springTo(mv, 'x', x, { k: k, bounce: opts.bounce, mass: 0.9 }, delay);
        springTo(mv, 'sx', s, { k: k * (1 + 0.24 * j), bounce: Math.min(0.85, opts.bounce + 0.3 * j), mass: 0.9 - 0.1 * j }, delay);
        springTo(mv, 'sy', s, { k: k * (1 - 0.14 * j), bounce: opts.bounce, mass: 0.9 + 0.05 * j }, delay + 0.032 * j);
      }
    }

    function select(index, instant) {
      if (index < 0 || index >= chips.length) return;
      if (chips[index].disabled || chips[index].getAttribute('aria-disabled') === 'true') return;
      applied = index;
      chips.forEach(function (c, i) {
        var on = i === index;
        c.setAttribute('data-on', on ? 'true' : 'false');
        c.setAttribute('aria-checked', on ? 'true' : 'false');
        c.setAttribute('tabindex', on ? '0' : '-1');
      });
      apply(index, instant);
      // dispatch a custom event so app code can react
      group.dispatchEvent(new CustomEvent('jelly-change', { bubbles: true, detail: { value: chips[index].dataset.value, index: index, button: chips[index] } }));
    }

    // expose for external sync
    group._jellySelect = function (value, instant) {
      var idx = chips.findIndex(function (c) { return c.dataset.value === value; });
      if (idx >= 0) select(idx, instant !== false);
    };
    group._jellyResync = function () {
      var idx = chips.findIndex(function (c) { return c.getAttribute('data-on') === 'true'; });
      if (idx < 0) idx = 0;
      applied = idx;
      measure();
      apply(applied, true);
    };

    chips.forEach(function (chip, i) {
      chip.addEventListener('click', function (e) {
        if (chip.disabled) return;
        // Let existing handlers run too; we just animate/sync.
        select(i, e.detail === 0);
      });
      chip.addEventListener('keydown', function (e) {
        var next = null;
        var rtl = getComputedStyle(group).direction === 'rtl';
        var n = chips.length;
        function stepFrom(from, dir) {
          var j = from;
          for (var t = 0; t < n; t++) { j = (j + dir + n) % n; if (!chips[j].disabled) return j; }
          return from;
        }
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = stepFrom(i, (rtl && e.key === 'ArrowRight') ? -1 : 1);
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = stepFrom(i, (rtl && e.key === 'ArrowLeft') ? 1 : -1);
        else if (e.key === 'Home') next = stepFrom(-1, 1);
        else if (e.key === 'End') next = stepFrom(n, -1);
        if (next === null) return;
        e.preventDefault();
        select(next, false);
        chips[next].focus();
      });
    });

    // initial layout
    measure();
    apply(applied, true);
    // re-measure after fonts
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { measure(); apply(applied, true); });
    }
    window.addEventListener('resize', function () { measure(); apply(applied, true); }, { passive: true });
  }

  function initJellyRadios(root) {
    (root || document).querySelectorAll('.jelly-radio').forEach(initJellyRadio);
  }

  /* --- standalone jelly press for non-radio clickable buttons --- */
  function jellyPress(el, press) {
    if (REDUCE.matches) { el.style.transform = ''; return; }
    // squash on press, overshoot on release
    if (press) {
      el.style.transition = 'transform 120ms cubic-bezier(0.23, 1, 0.32, 1)';
      el.style.transform = 'scale(0.94, 0.96)';
    } else {
      el.style.transition = 'transform 420ms cubic-bezier(0.22, 1.4, 0.36, 1)';
      el.style.transform = 'scale(1.03, 0.98)';
      clearTimeout(el.__jellyTimer);
      el.__jellyTimer = setTimeout(function () {
        el.style.transition = 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)';
        el.style.transform = '';
      }, 140);
    }
  }

  function initJellyPress(root) {
    var scope = root || document;
    // All clickable buttons except zoom adjuster controls
    var selector = 'button, [role="button"], .btn, .icon-btn, .nav-item, .recent-item, .palette__item, .palette__tab, .connected-item, .theme-option, .search-trigger';
    scope.querySelectorAll(selector).forEach(function (el) {
      if (el.__jellyPress) return;
      // Exclude zoom adjuster buttons
      if (el.closest('.zoom-group')) return;
      if (el.id === 'zoomIn' || el.id === 'zoomOut' || el.id === 'zoomReset') return;
      // Exclude chips inside jelly-radio (they have their own animation)
      if (el.classList.contains('jelly-radio__chip')) return;
      // Exclude graph/node cards (per UX: no jelly on canvas cards)
      if (el.classList.contains('node-card') || el.closest('.node-layer')) return;
      // Exclude elements that opt out
      if (el.hasAttribute('data-no-jelly')) return;
      el.__jellyPress = true;
      el.classList.add('jelly-press');
      el.addEventListener('pointerdown', function () { jellyPress(el, true); });
      el.addEventListener('pointerup', function () { jellyPress(el, false); });
      el.addEventListener('pointerleave', function () {
        if (el.style.transform && el.style.transform !== '') {
          el.style.transition = 'transform 260ms cubic-bezier(0.23, 1, 0.32, 1)';
          el.style.transform = '';
        }
      });
      el.addEventListener('pointercancel', function () { el.style.transform = ''; });
    });
  }

  // Auto-init on DOM ready
  function boot() {
    initJellyRadios(document);
    initJellyPress(document);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // expose for dynamic content (palette renders items dynamically)
  window.OrbitJelly = { initJellyRadios: initJellyRadios, initJellyPress: initJellyPress, initJellyRadio: initJellyRadio };
})();
