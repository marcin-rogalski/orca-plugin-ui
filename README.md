# orca-plugin-ui

A small design system for Orca plugin panels. It reads the theme that Orca passes into a
`sandboxed-ui` frame (`--orca-*` variables with shadcn names, and a `light` or `dark` class on
`<html>`), so a theme change restyles every panel in place. Plain CSS plus typed vanilla
TypeScript: no framework and no runtime dependency.

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/hero-light.png">
  <img alt="A panel with sections and rows, a sources list and an add-source dialog" src="docs/hero-dark.png">
</picture>

The image follows your GitHub theme. The full gallery shows every component and state:
[dark](docs/gallery-dark.png) or [light](docs/gallery-light.png). Build it yourself with
`npm run build` and open `gallery/index.html`.

## Install

Orca panels have no build step and refuse bare imports, so a plugin bundles this package into its
own panel files. Depend on a tag of this repository:

```sh
npm install --save-dev github:marcin-rogalski/orca-plugin-ui#v0.1.0 esbuild
```

The package exports its TypeScript source, so there is nothing to build here first. The plugin's
`tsconfig.json` needs `"moduleResolution": "Bundler"` and the DOM library.
A TypeScript 6 or newer plugin also needs `declare module '*.css'` in a `.d.ts` file, because
`import 'orca-plugin-ui/ui.css'` is a side-effect import of a stylesheet.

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

Commit `panel/dist`: an installed plugin has no `node_modules`.

### Orca's content security policy

Orca serves an html panel with `default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:`
and more (the full string is in `test/orca-csp.ts`). The design system needs only that:
no `eval`, no remote font, image or script, no inline event handler. Icons are inline SVG built
with the DOM API, and the bundle is a classic script, so an `iife` build loads under the policy.
A complete plugin is in `examples/panel-plugin`; its test builds it and runs it under the policy
with every request to the network blocked.

## Components

Each component is a function that returns a DOM element. Options are one object; boolean options
start with `is`; every component that has a size, a variant, a tooltip or an unavailable state
uses the same option names.

| Component | Example |
| --- | --- |
| Button | `createButton({ label: 'Add', variant: 'primary', onClick })` |
| IconButton | `createIconButton({ label: 'Delete', icon: 'trash', variant: 'danger', unavailableReason: 'The default cannot be deleted.' })` |
| Tooltip | `attachTooltip(element, 'Explains the control', { placement: 'bottom', align: 'start' })` |
| Badge | `createBadge({ text: 'default' })` |
| Status | `createStatus({ state: 'down', text: 'not responding' })` |
| StatusIcon | `createStatusIcon({ state: 'pinned', text: 'Pinned: it appears in the picker.' })` |
| Tabs | `createTabs({ label: 'View', items: [{ id: 'a', label: 'Models' }, { id: 'b', label: 'Providers' }], value: 'a', onChange })` |
| Field, Input | `createField({ label: 'Address', control: createInput({ value }), hint: 'Include the port.' })` |
| List | `createList({ rows: [createListRow({ title: 'Staging', subtitle: 'staging.example.com:8080', info: [createMeta({ text: '7 items' })], actions: [createIconButton({ label: 'Edit', icon: 'edit' })] })] })` |
| ListHead, ListGroupLabel | `createListHead({ title: 'Pinned', meta: '2' })`, `createListGroupLabel({ text: 'Staging' })` |
| Section | `createSection({ title: 'Pinned', meta: '2', content: [createList({ rows })], onToggle })` |
| Hint | `createHint({ text: 'Pinned items appear at the top of the list.' })` |
| Notice | `showNotice({ text: 'Saved', variant: 'default', dismissLabel: 'Dismiss', timeoutMs: 4000 })` |
| Dialog | `createDialog({ title: 'Add provider', content: [field], secondary: { label: 'Cancel' }, primary: { label: 'Add', onClick } }).open()` |
| Icon | `createIcon('refresh')`, from a small Lucide set (ISC licence) |

Shared options:

- `size`: `'sm'` (24 px) or `'md'` (28 px, the default) on Button, IconButton and Input.
- `variant`: `'default'`, `'primary'` or `'danger'` on Button and IconButton; `'default'` or `'danger'` on Notice.
- `isDisabled`: the native disabled state, dimmed, with no tooltip.
- `unavailableReason`: the control looks disabled and ignores clicks, but stays focusable and shows the reason as its tooltip. Use it when the user should learn why.
- `tooltip`: `{ placement, align, isMultiline }` for the tooltip of the control.
- `isPressed`: a toggle, drawn with the accent fill.

Every interactive component has the same states: hover, focus-visible, pressed and disabled.
`data-force="hover focus pressed"` forces them, which the gallery uses.

### Section

A collapsible container with a subtle fill and no border. The header is a heading that holds one
button: chevron, title and optional `meta`. The button carries `aria-expanded` and
`aria-controls`, and Enter and Space toggle it. `actions` sit beside the button, so an action
never toggles the section. `isExpanded` sets the first state, and `onToggle` runs after every
change so a plugin can persist it. Collapsed content is `inert` at once and `visibility: hidden`
once the height has finished, so it leaves the accessibility tree and the tab order.

### Lists

Rows show their information on the right. Hover or keyboard focus covers it with the row actions,
which fade in over a gradient. A list has a 4 px inset and rows have rounded corners, so the hover
fill is rounded and the row text lines up with a list head at 12 px.

## Tokens and theming

`src/tokens.css` is the one token file, in three tiers. It reads nothing outside `--orca-*`, and
every colour has a VS Code Dark+ fallback for a host that passes none.

| Tier | Names | Notes |
| --- | --- | --- |
| Primitive | `--ds-space-1/2/3/4/6` (4, 8, 12, 16, 24 px), `--ds-radius-sm/md/lg/xl/pill/round`, `--ds-size-control-xs/sm/md` (20, 24, 28 px), `--ds-size-row`, `--ds-size-icon-sm/md` (12, 14 px), `--ds-font-size-meta/body/title`, `--ds-font-weight-regular/medium/strong`, `--ds-duration-fast/base`, `--ds-ease`, `--ds-opacity-disabled`, shadows | The radius scale derives from `--orca-radius`. |
| Semantic | `--ds-color-background`, `-foreground`, `-foreground-muted`, `-raised`, `-muted`, `-selected`, `-selected-foreground`, `-divider`, `-danger`, `-ring`, `-success`, `-info`, `-scrim`, `-surface`, `-section`, `-track`, `-tab-selected` | Mapped from `--orca-background`, `-foreground`, `-muted-foreground`, `-popover`, `-muted`, `-accent`, `-accent-foreground`, `-border`, `-destructive`, `-ring`. `--orca-success` and `--orca-info` are optional; Orca does not pass them today, so the fallbacks apply. |
| Derived | `-hover`, `-pressed`, `-control-border`, `-control-border-hover`, `-focus-ring`, `-danger-text`, `-selected-hover`, `-selected-pressed`, `-tab-selected-hover` | Mixed from the semantic colours with `color-mix`, on the element that owns `--ds-color-surface`. |
| Component | `--ds-container-inset`, `--ds-tabs-inset`, `--ds-list-row-fade-width`, `--ds-tooltip-delay`, `--ds-tooltip-max-width`, `--ds-dialog-width`, `--ds-dialog-offset-top`, `--ds-layer-*` | Only where one component needs a value. |

A component reads tokens and never a literal. A test fails on a stray colour, length, duration or
unused token. Raised surfaces (dialog, notice) carry the `ds-raised` class and a Section carries
`ds-section`; each re-derives hover, pressed and border against its own fill. `.ds-scope` repeats
the tokens on any element, so a page can show two themes at once, as the gallery does.

### Accessibility and reduced motion

- Text is held to 4.5:1 and icons, focus rings and status colours to 3:1, in the dark and the light theme.
  The calm control border has a 1.5:1 floor and the Section fill a 1.05:1 floor, by design.
  `npm run contrast` resolves `tokens.css` against both themes and exits 1 below a floor.
- Every control has a focus-visible ring, an accessible name, and keyboard operation: Tabs use a roving
  tabindex with arrows, Home and End; a Dialog is a native modal that traps Tab and returns focus; a
  tooltip opens on keyboard focus and Esc hides it.
- Every transition and animation reads `--ds-duration-fast` (120 ms), `--ds-duration-base` (180 ms)
  and `--ds-ease`. Under `prefers-reduced-motion: reduce` both durations become `0s`, so every state
  change is instant, `::backdrop` included. The tooltip delay is a delay, not motion, and stays.

## Gallery and tests

```sh
npm ci
npx playwright install chromium   # once
npm run build                     # builds gallery/dist and test/dist
open gallery/index.html           # every component and state, dark and light, under Orca's policy
npm test                          # typecheck, contrast, build, Playwright, example typecheck
npm run contrast                  # WCAG ratios for every token pair in both themes
npm run screenshots               # regenerates the hero and gallery images in docs/
```

Tests run in Chromium and fail on any request that would leave the machine, so they pass offline.
`themes/orca-themes.ts` holds the dark (Orca dark with VS Code Dark+) and light themes.

## Contributing

Issues and pull requests are welcome. Before opening one, run `npm test` and keep it green.

- A change to a colour must keep `npm run contrast` passing.
- A new component reads tokens only, supports the same states and the shared option names above,
  and adds a gallery section and a test.
- Functions are named `create<Thing>` and `attach<Thing>`, with British spelling in names and comments.
- Regenerate the screenshots with `npm run screenshots` when the look changes.

## Licence

[MIT](LICENSE). The icons are paths from [Lucide](https://lucide.dev) (ISC licence).
