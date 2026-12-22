# orca-plugin-ui

A small design system for Orca plugin panels. It reads the theme Orca passes into a
`sandboxed-ui` frame (`--orca-*` variables with shadcn names, a `light` or `dark` class on
`<html>`), so a theme change restyles every panel in place. Plain CSS plus typed vanilla
TypeScript: no framework, no runtime dependency.

Not published. The first consumer is the Claude router panel.

## Install

A plugin depends on this repository as a local package and bundles it into its own panel files.
Orca has no build step and refuses bare imports, so the bundle is what ships.

```sh
# in the plugin folder
npm install --save-dev orca-plugin-ui@file:../orca-plugin-ui esbuild
```

```ts
// src/main.ts
import 'orca-plugin-ui/ui.css'
import { createButton, createTabs } from 'orca-plugin-ui'
```

```js
// build.mjs: esbuild writes panel/dist/main.js and panel/dist/main.css
import { build } from 'esbuild'
await build({
  entryPoints: { main: 'src/main.ts' },
  outdir: 'panel/dist',
  bundle: true,
  format: 'iife',
  minify: true,
  external: ['orca', 'orca/*']
})
```

```html
<!-- panel/index.html -->
<link rel="stylesheet" href="dist/main.css" />
<body class="ds-root"><script src="dist/main.js"></script></body>
```

Commit `panel/dist`: an installed plugin has no `node_modules`. The package exports its
TypeScript source, so there is nothing to build here first and no stale `dist`. The plugin's
`tsconfig.json` needs `"moduleResolution": "Bundler"`. A complete plugin is in
`examples/panel-plugin`; its test builds it and runs it under Orca's content security policy.

Later, replace `file:../orca-plugin-ui` with a git dependency pinned to a tag. Nothing else changes.

## Tokens

`src/tokens.css` is the one token file. It has two tiers and reads nothing outside `--orca-*`.

| Tier | Names | Source |
| --- | --- | --- |
| Semantic | `--ds-color-background`, `-foreground`, `-foreground-muted`, `-raised`, `-selected`, `-selected-foreground`, `-divider`, `-danger`, `-ring` | `--orca-background`, `-foreground`, `-muted-foreground`, `-popover`, `-accent`, `-accent-foreground`, `-border`, `-destructive`, `-ring`, each with a VS Code Dark+ fallback |
| Derived | `-hover` (7% foreground), `-pressed` (12%), `-control-border` (24%, about 1.9:1), `-control-border-hover` (36%), `-focus-ring`, `-danger-text`, `-selected-hover`, `-selected-pressed` | mixed from the semantic tier with `color-mix` |
| Scale | `--ds-space-1/2/3/4/6` = 4, 8, 12, 16, 24 px; `--ds-font-size-meta/body/title` = 12, 13, 14 px; weights 400, 500, 600; `--ds-radius-control/container/dialog` from `--orca-radius` | fixed, or from `--orca-radius` |
| Component | `--ds-row-fade-width`, `--ds-tooltip-delay`, `--ds-dialog-width`, sizes of control, row, badge and icon | only where a component needs one |

Orca's `primary`, `secondary`, `card`, `muted` and `input` are not used: primary is the accent
fill. Raised surfaces (dialog, notice) carry the `ds-raised` class, which re-derives hover,
pressed and border against the raised colour. `.ds-scope` repeats the tokens on any element, so
a gallery can show two themes on one page.

## Components

Each is a function that returns a DOM element. Names follow the owner's molds: `create<Thing>`.

| Component | Call | Notes |
| --- | --- | --- |
| Button | `createButton({ label, variant: 'default' \| 'primary', onClick })` | Calm border on both; primary is the accent fill |
| IconButton | `createIconButton({ label, icon, variant: 'default' \| 'danger', isPressed, onClick })` | `label` is the `aria-label` and the tooltip |
| Tooltip | `attachTooltip(host, text, { placement, align })` | Hover after 400 ms, keyboard focus at once, Esc hides |
| Badge, Status | `createBadge(text)`, `createStatus({ state: 'ok' \| 'down', text })` | Status always has text |
| Tabs | `createTabs({ label, items, value, onChange, semantics })` | Segmented; roving tabindex, arrows, Home, End; `semantics: 'radiogroup'` inside forms |
| Field, Input | `createField({ label, control, hint, error })`, `createInput(...)` | Binds label, hint and error with `for` and `aria-describedby` |
| ListHead, ListGroupLabel, ListRow | `createListHead`, `createListGroupLabel`, `createListRow({ title, subtitle, info, actions })`, `createList(rows)` | Actions cover the info on hover or keyboard focus |
| Notice | `showNotice({ text, tone, action, dismissLabel, timeoutMs })` | Fixed above the bottom edge; one at a time; no layout shift |
| Dialog | `createDialog({ title, description, content, primary, secondary, start })` then `.open()` | Native modal: Esc closes, Tab stays inside, focus returns to the opener |

States covered by every interactive component: hover, focus-visible, pressed, disabled.
`data-force="hover focus pressed"` forces them for the gallery.

Icons come from `createIcon(name)` (Lucide paths, ISC licence); an `IconButton` also takes any
`SVGElement`.

## Gallery and tests

```sh
npm install
npm run build   # builds gallery/dist and test/dist
open gallery/index.html   # every component and state, light and dark, under Orca's policy
npm test        # typecheck, contrast, build, then Playwright
npm run contrast   # WCAG ratios for every token pair in both themes
```

`npm run contrast` resolves the real `tokens.css` against Orca's dark base with VS Code Dark+
and Orca's light base. It exits 1 below 4.5:1 for text and below 3:1 for icons and focus rings.
The control border has only a 1.5:1 floor, because its calm look is a design decision.
`themes/orca-themes.ts` holds both themes. Tests run in Chromium from the Playwright cache and
fail on any request that would leave the machine.
