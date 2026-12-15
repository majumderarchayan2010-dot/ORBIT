# ORBIT plan
kind: software (app UI)
what: A spatial knowledge workspace where people map projects, notes, tasks, and bookmarks as connected nodes.
who: individuals and small teams managing personal/team knowledge.
main action: Add a node / open command palette / connect items.
voice: plain, calm, precise. No hype.

## Screen plan (app interface)
1. App shell (100vh): top presence bar + left sidebar + main spatial canvas + node inspector drawer (overlay).
2. Command palette: modal overlay (Cmd/Ctrl+K).

## Palette
- bg #F7F7F4, surface #FFFFFF, alt #F2F2EF, ink #1D1E1C, muted #666864, line #E2E3DF
- accent #2F6B5E (moss teal), accent-ink #FFFFFF, accent-soft #EAF2F0
- canvas #F3F4F1 with dot grid
- type colors: project #2F6B5E, note #4E6E95, task #C67A2D, bookmark #7A6652

## Fonts
- DM Sans (400,500,600,700) - UI
- DM Mono (400,500) - shortcuts/meta

## Components
- Top bar: wordmark, workspace name, search trigger, collaborators, share button
- Sidebar: workspace switcher, nav sections (Workspaces/Projects/Notes/Tasks/Bookmarks), quick filter
- Canvas: 2D/3D toggle, zoom controls, node graph with edges, clusters, minimap hint
- Node cards: type icon, title, meta, status
- Inspector drawer: node header, rich text preview, task checklist, connected items, + Connect to anything pill
- Command palette: search input, filter tabs, results, keyboard hints
- Presence: avatar stack, live status, simulated cursors on canvas
