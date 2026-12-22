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
| Semantic | `--ds-color-background`, `-foreground`, `-foreground-muted`, `-raised`, `-muted`, `-selected`, `-selected-foreground`, `-divider`, `-danger`, `-ring` | `--orca-background`, `-foreground`, `-muted-foreground`, `-popover`, `-muted`, `-accent`, `-accent-foreground`, `-border`, `-destructive`, `-ring`, each with a VS Code Dark+ fallback |
| Status | `--ds-color-success` | `--orca-success` with a fallback, since Orca passes none: `#3fb950` in dark and `#15803d` in light, gated at 3:1 as an icon |
| Derived | `-hover` (7% foreground), `-pressed` (12%), `-control-border` (24%, about 1.9:1), `-control-border-hover` (36%), `-focus-ring`, `-danger-text`, `-selected-hover`, `-selected-pressed`, `-section` (4% foreground over the background), `-track` (the Tabs track: 25% black over the background in dark, 5% in light), `-tab-selected` (the selected segment: the accent in dark, the background in light) | mixed from the semantic tier with `color-mix` |
| Motion | `--ds-duration-fast` 120 ms, `--ds-duration-base` 180 ms, `--ds-ease` `cubic-bezier(0.2, 0, 0, 1)` | fixed; both durations become `0s` under `prefers-reduced-motion` |
| Scale | `--ds-space-1/2/3/4/6` = 4, 8, 12, 16, 24 px; `--ds-font-size-meta/body/title` = 12, 13, 14 px; weights 400, 500, 600; `--ds-radius-control/container/dialog` from `--orca-radius` | fixed, or from `--orca-radius` |
| Component | `--ds-radius-row` (4 px), `--ds-list-inset` (4 px), `--ds-row-fade-width`, `--ds-tooltip-delay`, `--ds-dialog-width`, sizes of control, row, badge and icon | only where a component needs one |

Orca's `primary`, `secondary`, `card`, `muted` and `input` are not used: primary is the accent
fill. Raised surfaces (dialog, notice) carry the `ds-raised` class, which re-derives hover,
pressed and border against the raised colour. `.ds-scope` repeats the tokens on any element, so
a gallery can show two themes on one page. A Section carries `ds-section`, which does the same
against the section fill.

## Motion

Every transition and animation reads `--ds-duration-fast`, `--ds-duration-base` and `--ds-ease`.
There are no springs. Under `prefers-reduced-motion: reduce` the two durations are `0s` on
`:root` and `.ds-scope`, so every consumer is instant, `::backdrop` included. The tooltip delay
is a delay, not motion, and stays. A component that needs motion reads the tokens; a test fails on a
literal duration in `components.css`.

| Where | Motion | Duration |
| --- | --- | --- |
| Button, IconButton, Tab, Input, row, Section header | colour, background and border on hover and focus | fast |
| Row actions | fade in and slide 4 px from the right as they cover the info | fast |
| Tooltip | fade | fast |
| Dialog | the scrim fades; the dialog fades and scales from 0.98 | base |
| Notice | slides up 16 px while it fades in | base |
| Tabs | the selected segment changes fill with a plain colour transition; nothing slides | base |
| Section | the height animates; the chevron rotates 90 degrees | base |

Closing a dialog or a notice is instant.

## Components

Each is a function that returns a DOM element. Names follow the owner's molds: `create<Thing>`.

| Component | Call | Notes |
| --- | --- | --- |
| Button | `createButton({ label, variant: 'default' \| 'primary', onClick })` | Calm border on both; primary is the accent fill |
| IconButton | `createIconButton({ label, icon, variant: 'default' \| 'danger', isPressed, unavailableReason, onClick })` | `label` is the `aria-label` and the tooltip; `unavailableReason` dims the button, ignores clicks and shows the reason as the tooltip, which `isDisabled` cannot |
| Tooltip | `attachTooltip(host, text, { placement, align })` | Hover after 400 ms, keyboard focus at once, Esc hides |
| Badge, Status | `createBadge(text)`, `createStatus({ state: 'ok' \| 'down', text })` | Status always has text |
| Tabs | `createTabs({ label, items, value, onChange, semantics })` | Segmented in a borderless inset track, darker than the panel; the selected segment is lighter and changes state in place; roving tabindex, arrows, Home, End; `semantics: 'radiogroup'` inside forms |
| StatusIcon | `createStatusIcon({ state: 'ok' \| 'down' \| 'pending' \| 'pinned', text })` | A green check, red exclamation, grey ellipsis or grey pin in a circle; `tooltipAlign: 'end'` for an icon at the right edge; `text` is its `aria-label` and its multi-line tooltip; focusable, so the keyboard opens the tooltip |
| Section | `createSection({ title, meta, actions, content, isExpanded, onToggle })` | Collapsible container; see below |
| Hint | `createHint({ text })` | Muted note with an info icon, `role="note"`; it never acts |
| Field, Input | `createField({ label, control, hint, error })`, `createInput(...)` | Binds label, hint and error with `for` and `aria-describedby` |
| ListHead, ListGroupLabel, ListRow | `createListHead`, `createListGroupLabel`, `createListRow({ title, subtitle, leading, info, actions })`, `createList(rows)` | Actions cover the info on hover or keyboard focus |
| Notice | `showNotice({ text, tone, action, dismissLabel, timeoutMs })` | Fixed above the bottom edge; one at a time; no layout shift |
| Dialog | `createDialog({ title, description, content, primary, secondary, start })` then `.open()` | Native modal: Esc closes, Tab stays inside, focus returns to the opener |

### Section

A raised fill without a border, using the container radius. The header is a heading that holds one
button: chevron, title and optional `meta`, such as a count. The button carries `aria-expanded` and
`aria-controls`, and Enter and Space toggle it. `actions` sit beside the button, not inside it, so
an action never toggles the section. A divider separates the header from the content while it is
expanded.

`isExpanded` sets the state on first render. `onToggle(isExpanded)` runs after every change, also
after `setExpanded`, so a plugin can persist it. The handle has `isExpanded()`, `setExpanded(value)`
and `toggleButton`. Collapsed content is `inert` at once and `visibility: hidden` once the height
has finished, so it leaves the accessibility tree and the tab order. The content has no padding of
its own: a list brings its inset, and a `Hint` placed directly in the content gets one.

### Lists

A list has a 4 px inset inside its container, and rows have 4 px rounded corners, so the hover fill
is rounded. Rows use 8 px side padding, so their text still lines up with a
list head or group label at 12 px.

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
The control border has only a 1.5:1 floor, because its calm look is a design decision. The Section
has no border: its fill, 4% of the foreground over the background, is held to a 1.05:1 floor
against the panel background, so the fill alone carries the boundary. Hint text and its icon are checked on the muted fill.
`themes/orca-themes.ts` holds both themes. Tests run in Chromium from the Playwright cache and
fail on any request that would leave the machine.
