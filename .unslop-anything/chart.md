# ORBIT unslop chart

Platforms: Web (static HTML/CSS/JS). Scope reviewed: `gui/landing.html` only; the canvas app (`gui/index.html`) and the asset demo pages are out of scope.

Top tasks on the landing page:
1. Understand what ORBIT does and how it is different from a list.
2. Open the canvas (`index.html`) from any viewport.

Brand decisions:
- Wordmark: ORBIT; mark is a ring.
- Colors: cool grey (`#eef0f3`, `#0b0c0e`) with cobalt/accent `#1f2de6`; inverse accent `#8ea0ff`.
- Type: Funnel Display, Funnel Sans, DM Mono.
- The cobalt radial field in the hero and the cobalt tint in the canvas mock are the brand field, not the generic purple/pink gradient. Keep.

Accepted:
- `slop-gradient` on the hero/canvas cobalt gradients: recorded brand field above.
- `status-dot` on `.mock-node__dot` and the SVG graph node dots: these encode node type (project/note/task/bookmark) and always sit beside a text type label; not color-only status.

Visits: on.
