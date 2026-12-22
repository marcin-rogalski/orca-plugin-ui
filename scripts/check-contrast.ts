import { readFileSync } from 'node:fs'
import { checkContrast } from './lib/contrast.ts'
import { parseTokenSheet } from './lib/css-colour.ts'
import { themes } from '../themes/orca-themes.ts'

const sheet = parseTokenSheet(readFileSync(new URL('../src/tokens.css', import.meta.url), 'utf8'))
const results = checkContrast(sheet, themes)

for (const theme of themes) {
  console.log(`\n${theme.name}`)
  for (const result of results.filter((candidate) => candidate.theme === theme.name)) {
    const status = result.isPassing ? 'ok  ' : 'FAIL'
    console.log(
      `  ${status} ${result.ratio.toFixed(2).padStart(5)}:1  min ${result.minimum}  ${result.pair.kind.padEnd(6)} ${result.pair.name}  (${result.foregroundHex} on ${result.backgroundHex})`
    )
  }
}

const failures = results.filter((result) => !result.isPassing)
console.log(`\n${results.length - failures.length} of ${results.length} pairs pass`)
if (failures.length > 0) process.exit(1)
