import { build } from 'esbuild'

await build({
  entryPoints: { main: 'src/main.ts' },
  outdir: 'panel/dist',
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  external: ['orca', 'orca/*']
})
