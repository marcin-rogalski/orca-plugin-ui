# 0001 Implementation tech

Status: accepted, 2026-12-22.

## Context

Several Orca plugins will share these panels. A `sandboxed-ui` html panel runs with
`default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; connect-src 'self' data: blob:`.
Panels import only `orca`, `orca/*` and relative files, so any dependency is bundled into the
plugin. There is no network.

## Axes and scores (3 best, 1 worst)

| Option | Size in the frame | Works under the CSP | Several plugins | Testable offline | Total |
| --- | --- | --- | --- | --- | --- |
| CSS and typed vanilla TypeScript | 3: 9 kB JS and 13 kB CSS minified, 3.4 kB and 2.7 kB gzip, tree-shaken per plugin | 3: no eval, no inline script needed | 3: no framework to match across plugins | 3: real Chromium, no server | 12 |
| Preact and TSX | 2: 13 kB minified runtime before any component | 3 | 2: each plugin must accept Preact | 3 | 10 |
| Web components with Lit | 2: 16 kB minified runtime | 3 | 2: shadow DOM hides tokens from plugin CSS and breaks label binding | 2: focus trap across shadow roots needs extra work | 9 |
| CSS only, documented markup | 3 | 3 | 1: every plugin re-implements dialog focus and tabs keys | 2: behaviour is not shipped | 9 |
| React | 1: 223 kB minified runtime | 3 | 2 | 3 | 9 |

## Decision

CSS and typed vanilla TypeScript wins. Preact is the runner-up: it loses on weight and on forcing
a framework on plugins that only need a list and a dialog. If a plugin grows into stateful
views, it can render these classes from Preact without change, because the CSS contract is the
class names and `data-*` attributes.

The package exports its source (`"."` is `src/index.ts`, `"./ui.css"` is `src/ui.css`). A
plugin bundles it with esbuild. This avoids a stale `dist` and gives tree-shaking.
