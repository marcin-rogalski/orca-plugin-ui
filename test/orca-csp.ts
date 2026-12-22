/**
 * The content security policy Orca puts on `sandboxed-ui` html panels, read from Orca's
 * plugin runtime. A change in Orca's policy shows up here as a failing test, not in a plugin.
 */
export const orcaPanelContentSecurityPolicy =
  "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
