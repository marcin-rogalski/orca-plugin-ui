import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, openHarness, repositoryRoot, test } from './fixtures.ts'
import { checkContrast, contrastPairs, minimumRatios } from '../scripts/lib/contrast.ts'
import { parseTokenSheet, resolveToken, toHex } from '../scripts/lib/css-colour.ts'
import { darkTheme, themes } from '../themes/orca-themes.ts'

const sheet = parseTokenSheet(readFileSync(resolve(repositoryRoot, 'src/tokens.css'), 'utf8'))

const colourTokens = [
  ...new Set(contrastPairs.flatMap((pair) => [pair.foreground, pair.background])),
  '--ds-color-selected-hover',
  '--ds-color-pressed',
  '--ds-color-control-border-hover'
]

test('every pair passes: 4.5:1 for text, 3:1 for icons, and the border stays visible', () => {
  const results = checkContrast(sheet, themes)
  const failures = results.filter((result) => !result.isPassing).map((result) => `${result.theme}: ${result.pair.name} ${result.ratio.toFixed(2)}`)
  expect(failures).toEqual([])
  for (const result of results) expect(result.minimum).toBe(minimumRatios[result.pair.kind])
})

test('the control border is about 1.9:1 in the owner theme', () => {
  const result = checkContrast(sheet, [darkTheme]).find((candidate) => candidate.pair.name === 'control border on background')!
  expect(result.ratio).toBeGreaterThan(1.8)
  expect(result.ratio).toBeLessThan(2)
})

for (const theme of themes) {
  for (const surface of ['base', 'raised'] as const) {
    test(`the script resolves every token to what the browser computes: ${theme.name}, ${surface}`, async ({ page }) => {
      await openHarness(page, theme.name)
      const computed = await page.evaluate(
        ({ tokens, isRaised }) => {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 1
          const context = canvas.getContext('2d', { willReadFrequently: true })!
          const probe = document.createElement('div')
          probe.className = isRaised ? 'ds-raised' : ''
          document.body.append(probe)
          const result: Record<string, number[]> = {}
          for (const token of tokens) {
            probe.style.color = `var(${token})`
            context.clearRect(0, 0, 1, 1)
            context.fillStyle = '#000'
            context.fillStyle = getComputedStyle(probe).color
            context.fillRect(0, 0, 1, 1)
            result[token] = [...context.getImageData(0, 0, 1, 1).data]
          }
          return result
        },
        { tokens: colourTokens, isRaised: surface === 'raised' }
      )
      for (const token of colourTokens) {
        const expected = resolveToken(sheet, theme.variables, token, surface, theme.colourScheme)
        if (expected.a < 1) continue
        const [r, g, b] = computed[token]!
        expect(Math.abs(r! - Math.round(expected.r)), `${token} red, ${toHex(expected)}`).toBeLessThanOrEqual(1)
        expect(Math.abs(g! - Math.round(expected.g)), `${token} green`).toBeLessThanOrEqual(1)
        expect(Math.abs(b! - Math.round(expected.b)), `${token} blue`).toBeLessThanOrEqual(1)
      }
    })
  }
}

test('tokens fall back to the VS Code Dark+ values when Orca passes nothing', async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    document.documentElement.removeAttribute('style')
  })
  const read = (token: string) =>
    page.evaluate((name) => {
      const probe = document.createElement('i')
      probe.style.color = `var(${name})`
      document.body.append(probe)
      return getComputedStyle(probe).color
    }, token)
  expect(await read('--ds-color-background')).toBe('rgb(30, 30, 30)')
  expect(await read('--ds-color-foreground')).toBe('rgb(212, 212, 212)')
  expect(await read('--ds-color-raised')).toBe('rgb(37, 37, 38)')
  expect(await read('--ds-color-divider')).toBe('rgb(48, 48, 49)')
})

test('a theme change in place restyles components without a reload', async ({ page }) => {
  await openHarness(page, 'dark')
  await page.evaluate(() => {
    document.body.append(window.ds.createButton({ label: 'Cancel', variant: 'primary' }))
  })
  const button = page.getByRole('button', { name: 'Cancel' })
  await expect(button).toHaveCSS('background-color', 'rgb(64, 64, 64)')
  await page.evaluate(() => window.applyTheme('light'))
  await expect(button).toHaveCSS('background-color', 'rgb(245, 245, 245)')
})
