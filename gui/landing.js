/* ORBIT landing — cinematic motion controller.
   Loaded at the end of <body>; degrades to static content without JS or with
   prefers-reduced-motion. */
(() => {
  'use strict';

  const root = document.documentElement;
  const NS = 'http://www.w3.org/2000/svg';
  const XLINK = 'http://www.w3.org/1999/xlink';
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  let reduceMotion = motionQuery.matches;

  /* ------------------------------------------------------------------ *
   * Scroll progress + sticky header state + hero window scroll tilt
   * ------------------------------------------------------------------ */
  const progress = document.querySelector('.lp-progress');
  const header = document.querySelector('.lp-header');
  const stage = document.querySelector('.lp-window-stage');
  let tiltEnd = 320;
  let tiltEnabled = false;

  function updateWindowTilt(y) {
    if (!stage) return;
    if (!tiltEnabled || reduceMotion) {
      stage.style.setProperty('--tilt', '0deg');
      stage.style.setProperty('--win-scale', '1');
      stage.style.setProperty('--win-lift', '0px');
      return;
    }
    const p = Math.min(1, Math.max(0, y / tiltEnd));
    const e = 1 - Math.pow(1 - p, 3);
    stage.style.setProperty('--tilt', `${(8 * (1 - e)).toFixed(2)}deg`);
    stage.style.setProperty('--win-scale', (0.96 + 0.04 * e).toFixed(4));
    stage.style.setProperty('--win-lift', `${(16 * (1 - e)).toFixed(1)}px`);
  }

  function measureTilt() {
    tiltEnabled = window.innerWidth >= 768;
    if (!stage) return;
    if (!tiltEnabled) {
      updateWindowTilt(0);
      return;
    }
    const top = stage.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0);
    tiltEnd = Math.max(240, top - Math.max(180, window.innerHeight * 0.42));
    updateWindowTilt(window.scrollY || 0);
  }

  let scrollQueued = false;
  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      const doc = document.documentElement;
      const y = window.scrollY || doc.scrollTop || 0;
      const max = doc.scrollHeight - window.innerHeight;
      if (progress) {
        progress.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, y / max)).toFixed(4) : 0})`;
      }
      if (header) header.classList.toggle('is-scrolled', y > 12);
      updateWindowTilt(y);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { measureTilt(); onScroll(); }, { passive: true });

  /* ------------------------------------------------------------------ *
   * Hero pointer parallax — spotlight + floating graph cards
   * ------------------------------------------------------------------ */
  const hero = document.querySelector('.lp-hero');
  if (hero && finePointer.matches) {
    const spot = hero.querySelector('.lp-hero__spot');
    const nodes = Array.from(hero.querySelectorAll('[data-graph-node]'));
    let px = 0, py = 0, pRaf = 0;

    const applyParallax = () => {
      pRaf = 0;
      if (reduceMotion) { px = 0; py = 0; }
      if (spot) {
        spot.style.setProperty('--mx', `${(50 + px * 16).toFixed(2)}%`);
        spot.style.setProperty('--my', `${(30 + py * 14).toFixed(2)}%`);
      }
      nodes.forEach((node) => {
        node.style.setProperty('--par-x', `${(px * 9).toFixed(2)}px`);
        node.style.setProperty('--par-y', `${(py * 7).toFixed(2)}px`);
      });
    };

    hero.addEventListener('pointermove', (e) => {
      if (reduceMotion) return;
      const r = hero.getBoundingClientRect();
      if (!r.width || !r.height) return;
      px = ((e.clientX - r.left) / r.width - 0.5) * 2;
      py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!pRaf) pRaf = requestAnimationFrame(applyParallax);
    }, { passive: true });

    hero.addEventListener('pointerleave', () => {
      px = 0; py = 0;
      if (!pRaf) pRaf = requestAnimationFrame(applyParallax);
    });
  }

  /* ------------------------------------------------------------------ *
   * Hero graph: compute S-curve edges between the preview cards and
   * animate two beads along each edge (SMIL animateMotion).
   * ------------------------------------------------------------------ */
  let heroEdges = [];
  let heroPairs = [];
  let heroStage = null;

  function initHeroGraph() {
    heroStage = document.querySelector('.lp-stage');
    const svg = heroStage && heroStage.querySelector('.lp-graph');
    if (!heroStage || !svg) return;

    const nodes = Array.from(heroStage.querySelectorAll('[data-graph-node]'));
    if (nodes.length < 2) return;

    for (let i = 0; i < nodes.length - 1; i++) heroPairs.push([nodes[i], nodes[i + 1]]);

    heroPairs.forEach((_, i) => {
      const g = document.createElementNS(NS, 'g');
      const delay = `${380 + i * 150}ms`;

      const casing = document.createElementNS(NS, 'path');
      casing.setAttribute('class', 'lp-edge-casing lp-edge-draw');
      casing.setAttribute('pathLength', '1');
      casing.style.setProperty('--draw-delay', delay);

      const glow = document.createElementNS(NS, 'path');
      glow.setAttribute('class', 'lp-edge-glow lp-edge-draw');
      glow.setAttribute('pathLength', '1');
      glow.setAttribute('stroke', '#6b78ff');
      glow.setAttribute('stroke-width', '7');
      glow.setAttribute('stroke-opacity', '.4');
      glow.style.setProperty('--draw-delay', delay);

      const line = document.createElementNS(NS, 'path');
      line.setAttribute('class', 'lp-edge-line lp-edge-draw');
      line.setAttribute('id', `lp-hero-edge-${i}`);
      line.setAttribute('pathLength', '1');
      line.setAttribute('stroke', '#1f2de6');
      line.setAttribute('stroke-width', '2');
      line.style.setProperty('--draw-delay', delay);

      g.append(casing, glow, line);

      if (!reduceMotion) {
        for (let b = 0; b < 2; b++) {
          const bead = document.createElementNS(NS, 'circle');
          bead.setAttribute('class', 'lp-bead lp-bead--light');
          bead.setAttribute('r', b === 0 ? '3.1' : '2.1');
          bead.setAttribute('fill', b === 0 ? '#1f2de6' : '#6b78ff');
          bead.setAttribute('fill-opacity', b === 0 ? '1' : '.9');

          const motion = document.createElementNS(NS, 'animateMotion');
          motion.setAttribute('dur', `${3.3 + i * 0.7 + b * 0.5}s`);
          motion.setAttribute('repeatCount', 'indefinite');
          motion.setAttribute('begin', `${-(b * 1.6 + i * 0.55)}s`);

          const mpath = document.createElementNS(NS, 'mpath');
          mpath.setAttribute('href', `#lp-hero-edge-${i}`);
          mpath.setAttributeNS(XLINK, 'xlink:href', `#lp-hero-edge-${i}`);
          motion.appendChild(mpath);
          bead.appendChild(motion);
          g.appendChild(bead);
        }
      }

      svg.appendChild(g);
      heroEdges.push({ group: g, casing, glow, line });
    });

    updateHeroGraph();

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(updateHeroGraph);
      ro.observe(heroStage);
      nodes.forEach((n) => ro.observe(n));
    }
    window.addEventListener('resize', updateHeroGraph, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateHeroGraph).catch(() => {});
  }

  function updateHeroGraph() {
    if (!heroStage || !heroEdges.length) return;
    if (!heroStage.offsetWidth || !heroStage.offsetHeight) return;

    heroPairs.forEach(([a, b], i) => {
      // offset* ignores CSS transforms (reveal tilt, parallax bob) and gives
      // stable positions relative to the stage's padding box.
      const ax = a.offsetLeft + a.offsetWidth / 2;
      const ay = a.offsetTop + a.offsetHeight / 2;
      const bx = b.offsetLeft + b.offsetWidth / 2;
      const by = b.offsetTop + b.offsetHeight / 2;
      const dx = bx - ax;
      const dy = by - ay;
      let d;

      if (Math.abs(dx) >= Math.abs(dy)) {
        const amp = Math.min(34, Math.abs(dx) * 0.22) * (i % 2 ? -1 : 1);
        d = `M ${ax.toFixed(1)} ${ay.toFixed(1)} C ${(ax + dx * 0.46).toFixed(1)} ${(ay + amp).toFixed(1)}, ${(bx - dx * 0.46).toFixed(1)} ${(by - amp).toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}`;
      } else {
        const amp = Math.min(30, Math.abs(dy) * 0.35) * (i % 2 ? -1 : 1);
        d = `M ${ax.toFixed(1)} ${ay.toFixed(1)} C ${(ax + amp).toFixed(1)} ${(ay + dy * 0.46).toFixed(1)}, ${(bx - amp).toFixed(1)} ${(by - dy * 0.46).toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}`;
      }

      const edge = heroEdges[i];
      if (!edge) return;
      edge.casing.setAttribute('d', d);
      edge.glow.setAttribute('d', d);
      edge.line.setAttribute('d', d);
    });
  }

  /* ------------------------------------------------------------------ *
   * Connections diagram: select a node to trace its direct links
   * ------------------------------------------------------------------ */
  const diagram = document.querySelector('[data-diagram]');
  let layoutDiagramEdges = () => {};

  if (diagram) {
    const gnodes = Array.from(diagram.querySelectorAll('.lp-gnode'));
    const edges = Array.from(diagram.querySelectorAll('.lp-edge-g[data-from][data-to]'));
    const DEFAULT_NODE = 'task';
    const diagramSvg = diagram.querySelector('svg');
    const nodeById = new Map(gnodes.map((n) => [n.dataset.nodeId, n]));

    // Recompute edge paths from the real layout so the links always meet the
    // cards exactly, at any viewport width.
    layoutDiagramEdges = () => {
      if (!diagramSvg) return;
      const dw = diagram.clientWidth;
      const dh = diagram.clientHeight;
      if (!dw || !dh) return;
      diagramSvg.setAttribute('viewBox', `0 0 ${dw} ${dh}`);
      diagramSvg.setAttribute('preserveAspectRatio', 'none');

      // offset* values are transform-independent; walk the offsetParent chain
      // up to the diagram since nodes sit in positioned row wrappers.
      const offsetInDiagram = (el) => {
        let x = 0, y = 0, cur = el;
        while (cur && cur !== diagram) {
          x += cur.offsetLeft;
          y += cur.offsetTop;
          cur = cur.offsetParent;
        }
        return { x, y };
      };
      const box = (el) => {
        const off = offsetInDiagram(el);
        const x = off.x + el.offsetWidth / 2;
        const y = off.y + el.offsetHeight / 2;
        return {
          x, y,
          left: x - el.offsetWidth / 2,
          right: x + el.offsetWidth / 2,
          top: y - el.offsetHeight / 2,
          bottom: y + el.offsetHeight / 2,
          w: el.offsetWidth, h: el.offsetHeight,
        };
      };

      edges.forEach((edge) => {
        const fromEl = nodeById.get(edge.dataset.from);
        const toEl = nodeById.get(edge.dataset.to);
        if (!fromEl || !toEl) return;
        if (!fromEl.offsetWidth || !toEl.offsetWidth) return;
        const a = box(fromEl);
        const b = box(toEl);
        const goingDown = b.y > a.y;
        const startX = a.x;
        const startY = goingDown ? a.bottom : a.top;
        const endX = b.x;
        const endY = goingDown ? b.top : b.bottom;
        const my = (startY + endY) / 2;
        const d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} C ${startX.toFixed(1)} ${my.toFixed(1)}, ${endX.toFixed(1)} ${my.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`;
        edge.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
      });
    };

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(layoutDiagramEdges);
      ro.observe(diagram);
      gnodes.forEach((n) => ro.observe(n));
    }
    window.addEventListener('resize', layoutDiagramEdges, { passive: true });

    const selectNode = (id) => {
      const direct = new Set([id]);
      edges.forEach((edge) => {
        if (edge.dataset.from === id) direct.add(edge.dataset.to);
        if (edge.dataset.to === id) direct.add(edge.dataset.from);
      });
      gnodes.forEach((node) => {
        const nid = node.dataset.nodeId;
        const isSelected = nid === id;
        const isLinked = !isSelected && direct.has(nid);
        node.classList.toggle('is-selected', isSelected);
        node.classList.toggle('is-linked', isLinked);
        node.classList.toggle('is-muted', !direct.has(nid));
        node.setAttribute('aria-pressed', String(isSelected));
      });
      edges.forEach((edge) => {
        const active = edge.dataset.from === id || edge.dataset.to === id;
        edge.classList.toggle('is-active', active);
        edge.classList.toggle('is-dim', !active);
      });
    };

    gnodes.forEach((node) => {
      node.addEventListener('click', () => selectNode(node.dataset.nodeId));
      node.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        selectNode(node.dataset.nodeId);
      });
    });
    diagram.addEventListener('click', (e) => {
      if (e.target === diagram) selectNode(DEFAULT_NODE);
    });
    selectNode(DEFAULT_NODE);
  }

  /* ------------------------------------------------------------------ *
   * Depth preview toggle (Feature card 3)
   * ------------------------------------------------------------------ */
  document.querySelectorAll('[data-depth-toggle]').forEach((toggle) => {
    const demo = toggle.closest('.lp-demo--depth');
    if (!demo) return;
    const opts = Array.from(toggle.querySelectorAll('.lp-toggle__opt'));

    const applyDepth = (is3d) => {
      demo.classList.toggle('is-3d', is3d);
      toggle.setAttribute('aria-pressed', String(is3d));
      toggle.setAttribute('aria-label', is3d
        ? 'Depth preview: 3D. Switch to graph view'
        : 'Depth preview: graph. Switch to 3D view');
      opts.forEach((opt, idx) => {
        const on = is3d ? idx === 1 : idx === 0;
        opt.classList.toggle('is-on', on);
      });
    };

    toggle.addEventListener('click', () => applyDepth(!demo.classList.contains('is-3d')));
    applyDepth(demo.classList.contains('is-3d'));
  });

  /* ------------------------------------------------------------------ *
   * Stats count-up
   * ------------------------------------------------------------------ */
  const statData = new Map();
  document.querySelectorAll('[data-count-to]').forEach((el) => {
    const raw = el.textContent.replace(/\s+/g, ' ').trim();
    const match = raw.match(/^([\d,]+)(.*)$/);
    const target = match ? parseInt(match[1].replace(/,/g, ''), 10) : null;
    statData.set(el, { raw, target, suffix: match ? match[2] : '', started: false });
  });

  function animateStat(el) {
    const s = statData.get(el);
    if (!s || s.started || s.target === null) return;
    s.started = true;
    if (reduceMotion) { el.textContent = s.raw; return; }
    const duration = 1150;
    const startAt = performance.now() + 160;
    el.textContent = `0${s.suffix}`;
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - startAt) / duration));
      const e = 1 - Math.pow(1 - t, 3);
      el.textContent = `${Math.round(s.target * e)}${s.suffix}`;
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = s.raw;
    };
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------ *
   * Scroll reveal
   * ------------------------------------------------------------------ */
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));

  function startStatFor(target) {
    if (target.hasAttribute('data-count-to')) animateStat(target);
    target.querySelectorAll('[data-count-to]').forEach(animateStat);
  }

  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => {
      el.classList.add('is-in');
      startStatFor(el);
    });
  } else {
    const revealIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        startStatFor(entry.target);
        revealIO.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => revealIO.observe(el));
  }

  /* ------------------------------------------------------------------ *
   * Active nav link
   * ------------------------------------------------------------------ */
  const navLinks = Array.from(document.querySelectorAll('.lp-nav a'));
  const navSections = new Map();
  navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    if (!href || !href.startsWith('#')) return;
    const section = document.querySelector(href);
    if (section) navSections.set(section, link);
  });
  if (navSections.size && 'IntersectionObserver' in window) {
    const navIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const link = navSections.get(entry.target);
        if (!link) return;
        if (entry.isIntersecting) {
          navLinks.forEach((a) => a.classList.remove('is-active'));
          link.classList.add('is-active');
        } else {
          link.classList.remove('is-active');
        }
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    navSections.forEach((_, section) => navIO.observe(section));
  }

  /* ------------------------------------------------------------------ *
   * Reduced-motion sync for SMIL beads + scroll tilt
   * ------------------------------------------------------------------ */
  const smilSvgs = Array.from(document.querySelectorAll('.lp-stage .lp-graph, [data-diagram] svg'));

  function syncReducedMotion() {
    reduceMotion = motionQuery.matches;
    smilSvgs.forEach((svg) => {
      try {
        if (reduceMotion) svg.pauseAnimations();
        else svg.unpauseAnimations();
      } catch (_) { /* SMIL unsupported */ }
    });
    if (reduceMotion) {
      root.classList.remove('lp-anim');
      revealEls.forEach((el) => el.classList.add('is-in'));
      updateWindowTilt(0);
    } else {
      root.classList.add('lp-anim');
      measureTilt();
    }
  }

  if (motionQuery.addEventListener) motionQuery.addEventListener('change', syncReducedMotion);
  else if (motionQuery.addListener) motionQuery.addListener(syncReducedMotion);

  /* ------------------------------------------------------------------ *
   * Init
   * ------------------------------------------------------------------ */
  initHeroGraph();
  layoutDiagramEdges();
  measureTilt();
  onScroll();
  if (reduceMotion) {
    root.classList.remove('lp-anim');
    smilSvgs.forEach((svg) => {
      try { svg.pauseAnimations(); } catch (_) {}
    });
  }
})();
