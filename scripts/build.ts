import { build } from 'esbuild'

await build({
  entryPoints: { gallery: 'gallery/gallery.ts' },
  outdir: 'gallery/dist',
  bundle: true,
  format: 'iife',
  target: 'es2022',
  logLevel: 'info'
})

await build({
  entryPoints: { harness: 'test/harness.ts' },
  outdir: 'test/dist',
  bundle: true,
  format: 'iife',
  target: 'es2022',
  logLevel: 'info'
})
