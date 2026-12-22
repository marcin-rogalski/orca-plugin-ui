import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'

const repositoryRoot = resolve(import.meta.dirname, '..')
const outputDirectory = resolve(repositoryRoot, 'docs')
const galleryUrl = pathToFileURL(resolve(repositoryRoot, 'gallery/index.html')).href

mkdirSync(outputDirectory, { recursive: true })
const browser = await chromium.launch()
for (const theme of ['dark', 'light']) {
  for (const view of ['hero', 'gallery']) {
    const page = await browser.newPage({ viewport: { width: view === 'hero' ? 1160 : 1120, height: 200 }, reducedMotion: 'reduce' })
    await page.route(/^https?:/, (route) => route.abort())
    await page.goto(`${galleryUrl}?theme=${theme}&view=${view}`)
    const sectionBorders = await page.evaluate(() =>
      [...document.querySelectorAll('.ds-section')].map((section) => getComputedStyle(section).borderTopWidth)
    )
    if (sectionBorders.some((width) => width !== '0px')) throw new Error(`A Section has a border in ${theme} ${view}`)
    await page.screenshot({ path: resolve(outputDirectory, `${view}-${theme}.png`), fullPage: true })
    await page.close()
  }
}
await browser.close()
