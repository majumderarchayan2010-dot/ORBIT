/* ORBIT UI demo — mock data and local UI state only.
   Every handler is a placeholder: replace onNodeOpen, onAction, etc. with real integration later. */

const NODES = [
  { id: 'orbit-launch', type: 'project', title: 'Orbit launch', x: 50, y: 47, tag: 'Q4', meta: '12 items', color: '#1f2de6', hub: true },
  { id: 'brand-notes', type: 'note', title: 'Brand notes', x: 25, y: 23, tag: 'Note', meta: 'Edited 2h ago', color: '#3f6a92' },
  { id: 'qa-pass', type: 'task', title: 'QA pass', x: 72, y: 24, tag: 'In progress', meta: 'Due Fri', color: '#b26a2c' },
  { id: 'design-system', type: 'project', title: 'Design system', x: 77, y: 56, tag: 'Project', meta: '8 items', color: '#1f2de6' },
  { id: 'research', type: 'note', title: 'User research', x: 30, y: 70, tag: 'Note', meta: '6 pages', color: '#3f6a92' },
  { id: 'linear-ref', type: 'bookmark', title: 'Linear — UI patterns', x: 55, y: 18, tag: 'Saved', meta: 'linear.app', color: '#6b5a49' },
  { id: 'roadmap', type: 'project', title: '2026 roadmap', x: 18, y: 46, tag: 'Project', meta: '18 items', color: '#1f2de6' },
  { id: 'copy-draft', type: 'note', title: 'Homepage copy', x: 62, y: 76, tag: 'Draft', meta: 'Edited today', color: '#3f6a92' },
  { id: 'ship-check', type: 'task', title: 'Ship checklist', x: 88, y: 40, tag: 'Blocked', meta: '3 of 7', color: '#b26a2c' },
  { id: 'type-spec', type: 'bookmark', title: 'Funnel type specimen', x: 42, y: 84, tag: 'Saved', meta: 'fonts.google', color: '#6b5a49' },
  { id: 'team-sync', type: 'workspace', title: 'Team sync space', x: 87, y: 72, tag: 'Shared', meta: '4 people', color: '#4b4f57' },
  { id: 'release-notes', type: 'note', title: 'Release notes', x: 14, y: 84, tag: 'Note', meta: ' Edited yesterday', color: '#3f6a92' }
];

const CHECKLISTS = {
  'orbit-launch': [['Lock scope for v1', true], ['Design review', true], ['QA pass', false], ['Publish release notes', false]],
  'qa-pass': [['Run keyboard audit', true], ['Test at 390px', true], ['Cross-browser check', false], ['Sign off', false]],
  default: [['Draft outline', true], ['Review with team', false], ['Publish', false]]
};

const EDGES = [
  ['orbit-launch','brand-notes'], ['orbit-launch','qa-pass'], ['orbit-launch','design-system'],
  ['orbit-launch','research'], ['orbit-launch','copy-draft'], ['orbit-launch','linear-ref'],
  ['brand-notes','linear-ref'], ['brand-notes','roadmap'], ['qa-pass','design-system'],
  ['qa-pass','ship-check'], ['design-system','ship-check'], ['design-system','team-sync'],
  ['research','roadmap'], ['research','type-spec'], ['copy-draft','type-spec'], ['copy-draft','release-notes']
];

const TYPE_LABEL = { project: 'Project', note: 'Note', task: 'Task', bookmark: 'Bookmark', workspace: 'Shared workspace' };
const TYPE_LETTER = { project: 'P', note: 'N', task: 'T', bookmark: 'B', workspace: 'W' };
const TYPE_COLOR = { project: '#1f2de6', note: '#3f6a92', task: '#b26a2c', bookmark: '#6b5a49', workspace: '#4b4f57' };

/* 3D depth is information, not decoration: closer = more central to the work. */
const DEPTH = { workspace: 68, project: 46, task: 34, note: 20, bookmark: 8 };
function nodeDepth(n, i) {
  if (n.hub) return 76;
  return (DEPTH[n.type] ?? 12) + (i % 3) * 4;
}

/* One projection feeds BOTH nodes and edges. No CSS perspective, no drift. */
const NODE_W = 172, HUB_W = 190, NODE_H = 94;
const TILT = .28, PLAN_ROT = -.017, PERSPECTIVE = 620;
const NODE_BY_ID = new Map(NODES.map(n => [n.id, n]));

function project(n, i, w, h) {
  const z = state.mode === '3d' ? nodeDepth(n, i) : 0;
  const scale = 1 + z / PERSPECTIVE;
  let x = n.x / 100 * w;
  let y = n.y / 100 * h;
  y = h / 2 + (y - h / 2) * Math.cos(TILT) - z * Math.sin(TILT) * .6;
  const dx = x - w / 2, dy = y - h / 2;
  x = w / 2 + dx * Math.cos(PLAN_ROT) - dy * Math.sin(PLAN_ROT);
  y = h / 2 + dx * Math.sin(PLAN_ROT) + dy * Math.cos(PLAN_ROT);
  return { x, y, scale, z };
}

const state = {
  selectedId: 'orbit-launch',
  view: 'all',
  mode: '2d',
  zoom: 1,
  paletteFilter: 'all',
  sidebarOpen: false,
  theme: 'light' // 'light' | 'dark' | 'system' — local UI state only
};

/* ------------------------------ icon helpers ------------------------------ */
const ICONS = {
  project: '<svg viewBox="0 0 20 20"><path d="M4 5.5h5l1.5 2H16v8H4z"/></svg>',
  note: '<svg viewBox="0 0 20 20"><path d="M5 3.5h7l3 3v10H5z"/><path d="M12 3.5v3h3M7.5 10h5M7.5 13h3"/></svg>',
  task: '<svg viewBox="0 0 20 20"><rect x="4" y="4" width="12" height="12" rx="2"/><path d="M7 10l2 2 4-4"/></svg>',
  bookmark: '<svg viewBox="0 0 20 20"><path d="M6 3.5h8v13l-4-3-4 3z"/></svg>',
  workspace: '<svg viewBox="0 0 20 20"><rect x="3" y="4" width="14" height="12" rx="2"/><path d="M3 8h14"/></svg>'
};

/* ------------------------------ placeholder integration hooks ------------------------------ */
const hooks = {
  onNodeOpen: (node) => console.info('[ORBIT] open node:', node.id), // replace with real navigation
  onAction: (action, payload) => console.info('[ORBIT] action:', action, payload ?? ''), // replace with real commands
  onFilterChange: (filter) => console.info('[ORBIT] filter:', filter),
  onConnect: (target) => console.info('[ORBIT] connect to:', target)
};

/* ------------------------------ canvas ------------------------------ */
const nodeLayer = document.getElementById('nodeLayer');
const edgeLayer = document.getElementById('edgeLayer');
const world = document.getElementById('canvasWorld');
const viewport = document.getElementById('canvasViewport');

function visibleNodes() {
  return NODES.filter(n => state.view === 'all' || n.type === state.view);
}

/* Negative pad tucks the endpoint under the card so no hairline gap shows. */
function borderPoint(g, tx, ty, pad = -3) {
  const dx = tx - g.x, dy = ty - g.y;
  if (!dx && !dy) return [g.x, g.y];
  const sx = Math.abs(dx) < 1e-6 ? Infinity : (g.w / 2 + pad) / Math.abs(dx);
  const sy = Math.abs(dy) < 1e-6 ? Infinity : (g.h / 2 + pad) / Math.abs(dy);
  const t = Math.min(sx, sy);
  return [g.x + dx * t, g.y + dy * t];
}
function edgePath(sx, sy, ex, ey, sign) {
  const dx = ex - sx, dy = ey - sy, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const bend = sign * Math.min(40, len * .115);
  const c1x = sx + dx * .33 + nx * bend, c1y = sy + dy * .33 + ny * bend;
  const c2x = sx + dx * .67 + nx * bend, c2y = sy + dy * .67 + ny * bend;
  return {
    d: `M${sx.toFixed(1)} ${sy.toFixed(1)} C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    mx: (sx + 3 * c1x + 3 * c2x + ex) / 8,
    my: (sy + 3 * c1y + 3 * c2y + ey) / 8
  };
}

const REDUCE_MOTION = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
let enterTimer;

function renderCanvas(opts) {
  const visible = visibleNodes();
  const w = world.clientWidth || viewport.clientWidth;
  const h = world.clientHeight || viewport.clientHeight;
  const projected = new Map();
  const links = {};
  EDGES.forEach(([a, b]) => { links[a] = (links[a] || 0) + 1; links[b] = (links[b] || 0) + 1; });

  /* Cards bloom outward from the hub: nearer nodes arrive first. */
  const placed = visible.map((n, i) => ({ n, p: project(n, i, w, h) }));
  placed.forEach(({ n, p }) => projected.set(n.id, p));
  const hubNode = NODES.find(n => n.hub);
  const origin = hubNode ? project(hubNode, 0, w, h) : { x: w / 2, y: h / 2 };
  const dists = placed.map(({ p }) => Math.hypot(p.x - origin.x, p.y - origin.y));
  const maxDist = Math.max(1, ...dists);

  nodeLayer.innerHTML = placed.map(({ n, p }, i) => {
    const delay = Math.round((dists[i] / maxDist) * 380);
    return `
    <button class="node-card${n.hub ? ' node-card--hub' : ''}${state.selectedId === n.id ? ' is-selected' : ''}"
      data-node="${n.id}" data-action="open-node"
      style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;--node-color:${n.color};--depth-scale:${p.scale.toFixed(3)};--lift:${(p.z * .32).toFixed(1)}px;--enter-delay:${delay}ms">
      <span class="node-card__top">
        <span class="node-card__icon">${ICONS[n.type]||''}</span>
        <span class="node-card__type">${TYPE_LABEL[n.type] || n.type}</span>
        <span class="node-card__links" title="${links[n.id] || 0} connections" aria-label="${links[n.id] || 0} connections">${links[n.id] || 0}</span>
      </span>
      <span class="node-card__title">${n.title}</span>
      <span class="node-card__meta"><span>${n.meta}</span><span class="node-card__tag">${n.tag}</span></span>
    </button>`;
  }).join('');

  if (!REDUCE_MOTION && !(opts && opts.silent)) {
    nodeLayer.classList.remove('is-entering');
    void nodeLayer.offsetWidth;
    nodeLayer.classList.add('is-entering');
    clearTimeout(enterTimer);
    enterTimer = setTimeout(() => nodeLayer.classList.remove('is-entering'), 1500);
  }

  renderEdges(visible, projected);
  document.getElementById('visibleCount').textContent = visible.length;
  document.getElementById('activeViewLabel').textContent = state.view === 'all' ? 'all types' : TYPE_LABEL[state.view]?.toLowerCase() || state.view;
}

/* Nodes and edges use the same projected centres and the same scaled card boxes. */
function renderEdges(visible, projected) {
  const w = world.clientWidth || viewport.clientWidth;
  const h = world.clientHeight || viewport.clientHeight;
  edgeLayer.setAttribute('viewBox', `0 0 ${w} ${h}`);
  edgeLayer.setAttribute('width', w);
  edgeLayer.setAttribute('height', h);

  const ids = new Set(visible.map(n => n.id));
  const gradients = [];
  const markup = EDGES.filter(([a, b]) => ids.has(a) && ids.has(b)).map(([a, b], i) => {
    const pa = projected.get(a), pb = projected.get(b);
    if (!pa || !pb) return '';
    const na = NODE_BY_ID.get(a), nb = NODE_BY_ID.get(b);
    const ga = { x: pa.x, y: pa.y, w: (na.hub ? HUB_W : NODE_W) * pa.scale, h: NODE_H * pa.scale };
    const gb = { x: pb.x, y: pb.y, w: (nb.hub ? HUB_W : NODE_W) * pb.scale, h: NODE_H * pb.scale };
    const [sx, sy] = borderPoint(ga, gb.x, gb.y);
    const [ex, ey] = borderPoint(gb, ga.x, ga.y);
    const sign = i % 2 ? 1 : -1;
    const p = edgePath(sx, sy, ex, ey, sign);
    const highlight = state.selectedId === a || state.selectedId === b;
    const muted = !!state.selectedId && !highlight;
    const alpha = state.mode === '3d' ? .58 + (((pa.z + pb.z) / 2) / 76) * .34 : 1;
    const gid = `edge-gradient-${a}-${b}`.replace(/[^a-zA-Z0-9_-]/g, '');
    /* Highlighted edges read as tributaries of the selected node: brighter and flowing into it. */
    const selectedIsA = state.selectedId === a;
    const gx1 = selectedIsA ? ex : sx, gy1 = selectedIsA ? ey : sy;
    const gx2 = selectedIsA ? sx : ex, gy2 = selectedIsA ? sy : ey;
    gradients.push(`<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${gx1.toFixed(1)}" y1="${gy1.toFixed(1)}" x2="${gx2.toFixed(1)}" y2="${gy2.toFixed(1)}">${
      highlight
        ? `<stop offset="0" stop-color="var(--accent)" stop-opacity=".34"/><stop offset=".42" stop-color="var(--accent)" stop-opacity=".92"/><stop offset="1" stop-color="var(--accent)"/>`
        : `<stop offset="0" stop-color="var(--line-strong)" stop-opacity=".5"/><stop offset=".45" stop-color="var(--line-strong)"/><stop offset="1" stop-color="var(--line-strong)" stop-opacity=".55"/>`
    }</linearGradient>`);

    const flowPath = selectedIsA ? edgePath(ex, ey, sx, sy, sign).d : p.d;
    let accents = '';
    if (highlight && state.selectedId && !REDUCE_MOTION) {
      accents = `
        <circle class="edge__halo" cx="${p.mx.toFixed(1)}" cy="${p.my.toFixed(1)}" r="3.4"/>
        <circle class="edge__pulse" cx="${p.mx.toFixed(1)}" cy="${p.my.toFixed(1)}" r="3"/>
        <circle class="edge__bead" r="2.1"><animateMotion dur="3.6s" begin="${(-(i % 5) * .58 - .2).toFixed(2)}s" repeatCount="indefinite" path="${flowPath}"/></circle>
        <circle class="edge__bead edge__bead--trail" r="1.35"><animateMotion dur="3.6s" begin="${(-(i % 5) * .58 - .34).toFixed(2)}s" repeatCount="indefinite" path="${flowPath}"/></circle>`;
    } else if (highlight) {
      accents = `<circle class="edge__pulse" cx="${p.mx.toFixed(1)}" cy="${p.my.toFixed(1)}" r="3"/>`;
    }

    return `<g class="edge${highlight ? ' is-highlight' : ''}${muted ? ' is-muted' : ''}"
      style="--edge-alpha:${alpha.toFixed(2)};--edge-stroke:url(#${gid});--pulse-delay:${((i % 6) * -.55).toFixed(2)}s" data-edge="${a}|${b}">
      <path class="edge__casing" d="${p.d}"/>
      <path class="edge__glow" d="${p.d}"/>
      <path class="edge__line" pathLength="1" d="${p.d}"/>${accents}
    </g>`;
  }).join('');
  edgeLayer.innerHTML = `<defs>${gradients.join('')}</defs>${markup}`;
}

/* Pan + zoom are the only world transforms in both modes. Projection is in JS,
   so nodes and edges always share the exact same coordinate space. */
function applyZoom(opts) {
  world.style.transform = `translate(${pan.x}px, ${pan.y}px) scale(${state.zoom})`;
  const pct = Math.round(state.zoom * 100);
  const level = document.getElementById('zoomLevel');
  if (level) level.textContent = `${pct}%`;
  if (!(opts && opts.fromScrub) && zoomScrub?.setValue) zoomScrub.setValue(pct, true);
}

/* Pointer pan (visual only; no persistence) */
const pan = { x: 0, y: 0, startX: 0, startY: 0, baseX: 0, baseY: 0, active: false };
viewport.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, input, .remote-cursor')) return;
  pan.startX = e.clientX; pan.startY = e.clientY;
  pan.baseX = pan.x; pan.baseY = pan.y;
  pan.active = true;
  viewport.classList.add('is-panning', 'is-interacting');
  viewport.setPointerCapture(e.pointerId);
});
viewport.addEventListener('pointermove', (e) => {
  if (!pan.active || state.mode !== '2d') return;
  pan.x = (e.clientX - pan.startX) + pan.baseX;
  pan.y = (e.clientY - pan.startY) + pan.baseY;
  applyZoom();
});
viewport.addEventListener('pointerup', (e) => {
  if (!pan.active) return;
  pan.active = false;
  viewport.classList.remove('is-panning', 'is-interacting');
  try { viewport.releasePointerCapture(e.pointerId); } catch (_) {}
});
viewport.addEventListener('pointercancel', () => {
  pan.active = false;
  viewport.classList.remove('is-panning', 'is-interacting');
});

/* Wheel zoom — works with a normal mouse wheel or trackpad, no modifier needed.
   Shift + wheel pans horizontally. deltaMode is normalised so all devices feel the same. */
let wheelTimer;
viewport.addEventListener('wheel', (e) => {
  e.preventDefault();
  let delta = e.deltaY;
  if (e.deltaMode === 1) delta *= 16;
  else if (e.deltaMode === 2) delta *= 400;

  viewport.classList.add('is-interacting');
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => viewport.classList.remove('is-interacting'), 140);

  if (e.shiftKey) {
    pan.x -= delta + e.deltaX;
  } else {
    const factor = Math.exp(-delta * 0.0015);
    state.zoom = Math.min(2.2, Math.max(.5, state.zoom * factor));
  }
  applyZoom();
}, { passive: false });

/* ------------------------------ inspector ------------------------------ */
const inspector = document.getElementById('inspector');
const inspectorBody = document.getElementById('inspectorBody');
const scrim = document.getElementById('inspectorScrim');

function inspectorMarkup(node) {
  const connections = EDGES.filter(([a,b]) => a === node.id || b === node.id).map(([a,b]) => NODES.find(n => n.id === (a === node.id ? b : a))).filter(Boolean);
  const checklists = {
    'orbit-launch': [['Lock scope for v1', true], ['Design review', true], ['QA pass', false], ['Publish release notes', false]],
    'qa-pass': [['Run keyboard audit', true], ['Test at 390px', true], ['Cross-browser check', false], ['Sign off', false]],
    default: [['Draft outline', true], ['Review with team', false], ['Publish', false]]
  };
  const tasks = checklists[node.id] || checklists.default;
  return `
    <h2>${node.title}</h2>
    <p class="inspector__subtitle">${TYPE_LABEL[node.type]} · ${node.meta} · ${node.tag}</p>
    <div class="inspector__prose">
      <p><strong>Overview.</strong> ${node.type === 'task' ? 'Keep the release on track by closing the remaining checks before the Friday handoff.' : 'A working note connected to the rest of this universe. Rich text previews appear here once the editor is wired up.'}</p>
      <p>Last edited by <strong>Maya Chen</strong>. Linked from <a href="#canvas">${connections.length} items</a> in this workspace.</p>
    </div>
    <div class="inspector__section">
      <h3>Checklist</h3>
      <div class="checklist">
        ${tasks.map(([label, done]) => `
          <button type="button" class="check-item" role="checkbox" aria-checked="${done ? 'true' : 'false'}" data-action="toggle-check" data-label="${label.replace(/"/g, '&quot;')}" data-no-jelly>${label}</button>`).join('')}
      </div>
    </div>
    <div class="inspector__section">
      <h3>Connected to</h3>
      <div class="connected-list">
        ${connections.map(c => `<button class="connected-item" data-node="${c.id}" data-action="open-node">
          <span class="connected-item__icon" style="background:${c.color}">${TYPE_LETTER[c.type]}</span>
          <span class="connected-item__text"><strong>${c.title}</strong><span>${TYPE_LABEL[c.type]}</span></span>
          <span class="connected-item__arrow">↗</span>
        </button>`).join('')}
      </div>
      <button class="connect-pill" data-action="connect">+ Connect to anything</button>
      <div class="inspector__tags"><span class="tag">design</span><span class="tag">launch</span><span class="tag">v1</span></div>
    </div>`;
}

function openInspector(id) {
  const node = NODES.find(n => n.id === id);
  if (!node) return;
  state.selectedId = id;
  inspector.style.setProperty('--node-color', node.color);
  document.getElementById('inspectorType').textContent = TYPE_LABEL[node.type];
  inspectorBody.innerHTML = inspectorMarkup(node);
  inspectorBody.querySelectorAll('[data-action="toggle-check"]').forEach(btn => {
    if (btn.__springCheck) return;
    window.OrbitSpringCheck?.mount(btn, {
      label: btn.dataset.label || btn.textContent.trim(),
      checked: btn.getAttribute('aria-checked') === 'true',
      bounce: 0.2,
      strikeLag: 0.12,
      doneOpacity: 0.55,
      strike: 'left',
      onChange: (checked) => hooks.onAction('toggle-check', { nodeId: id, label: btn.dataset.label || '', checked })
    });
  });
  window.OrbitJelly?.initJellyPress(inspectorBody);
  inspector.classList.add('is-open');
  inspector.setAttribute('aria-hidden', 'false');
  scrim.hidden = false;
  renderCanvas({ silent: true });
  hooks.onNodeOpen(node);
}
function closeInspector() {
  inspector.classList.remove('is-open');
  inspector.setAttribute('aria-hidden', 'true');
  scrim.hidden = true;
}
document.getElementById('closeInspector').addEventListener('click', closeInspector);
scrim.addEventListener('click', closeInspector);

/* ------------------------------ palette ------------------------------ */
const backdrop = document.getElementById('paletteBackdrop');
const paletteInput = document.getElementById('paletteInput');
const paletteResults = document.getElementById('paletteResults');
const COMMANDS = [
  { id: 'cmd-new', title: 'Create new node', sub: 'Command · Add to canvas', type: 'command', kbd: 'N' },
  { id: 'cmd-focus', title: 'Fit canvas to view', sub: 'Command · Reset zoom and pan', type: 'command', kbd: 'F' },
  { id: 'cmd-share', title: 'Share workspace', sub: 'Command · Copy view link', type: 'command', kbd: 'S' },
  { id: 'cmd-theme', title: 'Change appearance', sub: 'Command · Open theme settings', type: 'command', kbd: 'T' }
];

function renderPalette() {
  const q = paletteInput.value.trim().toLowerCase();
  const items = [...NODES, ...COMMANDS].filter(n => {
    const typeOk = state.paletteFilter === 'all' || n.type === state.paletteFilter;
    const qOk = !q || n.title.toLowerCase().includes(q) || (n.sub || '').toLowerCase().includes(q);
    return typeOk && qOk;
  });
  if (!items.length) { paletteResults.innerHTML = '<div class="palette__empty">No results. Try another word or filter.</div>'; return; }
  const recent = !q && state.paletteFilter === 'all';
  paletteResults.innerHTML = (recent ? '<p class="palette__group-title">Recent</p>' : '') + items.map((n, i) => `
    <button class="palette__item${i === 0 ? ' is-active' : ''}" data-node="${n.id.startsWith('cmd-') ? '' : n.id}" data-command="${n.id.startsWith('cmd-') ? n.id : ''}" data-action="${n.id.startsWith('cmd-') ? 'command' : 'palette-node'}">
      <span class="palette__item__icon" style="background:${n.type === 'command' ? '#0b0c0e' : TYPE_COLOR[n.type]}">${n.type === 'command' ? '⌘' : TYPE_LETTER[n.type]}</span>
      <span class="palette__item__body"><strong>${n.title}</strong><span>${n.sub || (TYPE_LABEL[n.type] + ' · ' + n.meta)}</span></span>
      <span class="palette__item__kbd">${n.kbd || (i === 0 ? '↵' : '')}</span>
    </button>`).join('');
  window.OrbitJelly?.initJellyPress(paletteResults);
}
function openPalette() {
  backdrop.hidden = false;
  paletteInput.value = '';
  state.paletteFilter = 'all';
  document.querySelectorAll('.palette__tab').forEach(t => { t.classList.toggle('is-active', t.dataset.filter === 'all'); t.setAttribute('aria-selected', t.dataset.filter === 'all'); });
  const tabs = document.getElementById('paletteTabs');
  if (tabs?._jellySelect) tabs._jellySelect('all', true); else if (tabs?._jellyResync) tabs._jellyResync();
  renderPalette();
  setTimeout(() => paletteInput.focus(), 20);
}
function closePalette() { backdrop.hidden = true; }
document.getElementById('searchTrigger').addEventListener('click', openPalette);
backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closePalette(); });
paletteInput.addEventListener('input', renderPalette);
document.querySelectorAll('.palette__tab').forEach(tab => tab.addEventListener('click', () => {
  state.paletteFilter = tab.dataset.filter;
  document.querySelectorAll('.palette__tab').forEach(t => { t.classList.toggle('is-active', t === tab); t.setAttribute('aria-selected', t === tab); });
  renderPalette();
  hooks.onFilterChange(state.paletteFilter);
}));
paletteInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    const first = paletteResults.querySelector('.palette__item');
    if (first) first.click();
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const items = [...paletteResults.querySelectorAll('.palette__item')];
    const active = items.findIndex(i => i.classList.contains('is-active'));
    const next = e.key === 'ArrowDown' ? Math.min(items.length - 1, active + 1) : Math.max(0, active - 1);
    items.forEach((it, idx) => it.classList.toggle('is-active', idx === next));
    items[next]?.scrollIntoView({ block: 'nearest' });
  }
});

/* ------------------------------ global interactions ------------------------------ */
document.addEventListener('click', (e) => {
  const actionEl = e.target.closest('[data-action]');
  const action = actionEl?.dataset.action;

  if (action === 'open-node') { openInspector(actionEl.dataset.node); return; }
  if (action === 'palette-node') { closePalette(); openInspector(actionEl.dataset.node); return; }
  if (action === 'command') {
    closePalette();
    if (actionEl.dataset.command === 'cmd-theme') { openSettings(); return; }
    hooks.onAction('command', actionEl.dataset.command);
    return;
  }
  if (action === 'open-settings') { openSettings(); return; }
  if (action === 'switch-view') {
    state.view = actionEl.dataset.view;
    document.querySelectorAll('.nav-item[data-view]').forEach(i => i.classList.toggle('is-active', i === actionEl));
    renderCanvas({ silent: true });
    hooks.onFilterChange(state.view);
    return;
  }
  if (action === 'set-mode') {
    const btn = actionEl.closest('[data-mode]') || actionEl;
    state.mode = btn.dataset.mode;
    document.querySelectorAll('[data-action="set-mode"]').forEach(b => { const on = b.dataset.mode === state.mode; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    const modeToggle = document.getElementById('modeToggle');
    if (modeToggle?._jellySelect) modeToggle._jellySelect(state.mode, false);
    viewport.classList.toggle('is-3d', state.mode === '3d');
    renderCanvas({ silent: true });
    applyZoom();
    return;
  }
  if (action === 'connect') { hooks.onConnect(state.selectedId); return; }
  if (action === 'toggle-check') { return; }
  if (action === 'copy-link') { hooks.onAction('copy-link'); return; }
  if (action === 'placeholder') { hooks.onAction(actionEl.textContent.trim() || action); return; }
});

/* sidebar collapse + mobile drawer */
document.getElementById('sidebarToggle').addEventListener('click', () => {
  if (window.innerWidth < 768) {
    state.sidebarOpen = !state.sidebarOpen;
    document.getElementById('sidebar').classList.toggle('is-mobile-open', state.sidebarOpen);
    document.getElementById('sidebarToggle').setAttribute('aria-expanded', String(state.sidebarOpen));
  } else {
    const collapsed = document.getElementById('app').classList.toggle('is-collapsed');
    document.getElementById('sidebarToggle').setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    document.getElementById('sidebarToggle').setAttribute('aria-expanded', String(!collapsed));
  }
});

/* share popover */
const shareBtn = document.getElementById('shareBtn');
const sharePopover = document.getElementById('sharePopover');
shareBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = sharePopover.hidden;
  sharePopover.hidden = !open;
  shareBtn.setAttribute('aria-expanded', String(open));
  if (open) hooks.onAction('open-share');
});
document.addEventListener('click', (e) => {
  if (!sharePopover.hidden && !sharePopover.contains(e.target) && e.target !== shareBtn) {
    sharePopover.hidden = true; shareBtn.setAttribute('aria-expanded', 'false');
  }
});

/* Dot Field background — React Bits port, mounted once and theme-aware. */
const dotField = window.OrbitDotField?.mount(
  document.getElementById('dotField'),
  document.getElementById('dotFieldCanvas')
);

/* Theme + settings (local UI state; teammates can persist via onAction) */
const settingsBackdrop = document.getElementById('settingsBackdrop');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme(choice) {
  state.theme = choice;
  const resolved = choice === 'system' ? (systemDark.matches ? 'dark' : 'light') : choice;
  document.documentElement.dataset.theme = resolved;
  dotField?.setTheme(resolved === 'dark');
  document.querySelectorAll('[data-theme-choice]').forEach(btn => {
    const on = btn.dataset.themeChoice === choice;
    btn.setAttribute('aria-checked', String(on));
    btn.setAttribute('data-on', on ? 'true' : 'false');
    btn.setAttribute('tabindex', on ? '0' : '-1');
  });
  const themeGroup = document.getElementById('themeOptions');
  if (themeGroup?._jellySelect) themeGroup._jellySelect(choice, false);
  hooks.onAction('set-theme', { choice, resolved });
}
function openSettings() {
  settingsBackdrop.hidden = false;
  document.getElementById('closeSettings').focus();
}
function closeSettings() { settingsBackdrop.hidden = true; }

document.querySelectorAll('[data-theme-choice]').forEach(btn => btn.addEventListener('click', () => applyTheme(btn.dataset.themeChoice)));
document.getElementById('closeSettings').addEventListener('click', closeSettings);
document.getElementById('doneSettings').addEventListener('click', closeSettings);
settingsBackdrop.addEventListener('click', (e) => { if (e.target === settingsBackdrop) closeSettings(); });
systemDark.addEventListener('change', () => { if (state.theme === 'system') applyTheme('system'); });

/* zoom controls (Scrub Field + reset) */
const clampZoom = (v, min, max) => Math.min(max, Math.max(min, v));
const zoomScrub = window.OrbitScrubField?.mount(document.getElementById('zoomScrub'), {
  label: 'Zoom',
  suffix: '%',
  min: 50,
  max: 220,
  step: 1,
  defaultValue: 100,
  sensitivity: 1.4,
  coarseMultiplier: 10,
  fineMultiplier: 1,
  onChange: (v) => { state.zoom = clampZoom(v / 100, 0.5, 2.2); applyZoom({ fromScrub: true }); }
});
document.getElementById('zoomReset').addEventListener('click', () => { state.zoom = 1; pan.x = 0; pan.y = 0; pan.baseX = 0; pan.baseY = 0; applyZoom(); hooks.onAction('reset-view'); });
document.getElementById('addNodeBtn').addEventListener('click', () => hooks.onAction('add-node'));

/* quick filter dims non-matching nodes (local visual only) */
document.getElementById('quickFilter').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('.node-card').forEach(card => {
    const node = NODES.find(n => n.id === card.dataset.node);
    card.classList.toggle('is-dim', !!q && !node?.title.toLowerCase().includes(q));
  });
});

/* keyboard shortcuts */
document.addEventListener('keydown', (e) => {
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); backdrop.hidden ? openPalette() : closePalette(); return; }
  if (e.key === 'Escape') { if (!backdrop.hidden) closePalette(); if (!settingsBackdrop.hidden) closeSettings(); closeInspector(); sharePopover.hidden = true; state.sidebarOpen = false; document.getElementById('sidebar').classList.remove('is-mobile-open'); document.getElementById('sidebarToggle').setAttribute('aria-expanded', 'false'); return; }
  if (e.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) { e.preventDefault(); document.getElementById('quickFilter').focus(); }
});

/* Keep projection and connectors in sync with the real canvas size. */
if (window.ResizeObserver) {
  new ResizeObserver(() => renderCanvas({ silent: true })).observe(viewport);
} else {
  window.addEventListener('resize', renderCanvas);
}

/* init */
applyTheme('light');
renderCanvas();
applyZoom();
