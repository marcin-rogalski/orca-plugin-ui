import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'

const repositoryRoot = resolve(import.meta.dirname, '..')
const outputDirectory = resolve(repositoryRoot, 'docs')
const galleryUrl = pathToFileURL(resolve(repositoryRoot, 'gallery/index.html')).href
const sectionIds = ['button', 'iconbutton', 'tabs', 'badge-and-status', 'listhead-listgrouplabel-and-listrow', 'section']

mkdirSync(outputDirectory, { recursive: true })
const browser = await chromium.launch()
for (const theme of ['dark', 'light']) {
  const page = await browser.newPage({ viewport: { width: 1120, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  await page.route(/^https?:/, (route) => route.abort())
  await page.goto(`${galleryUrl}?theme=${theme}`)
  await page.evaluate((ids) => {
    for (const section of document.querySelectorAll('section.g-section')) {
      if (!ids.includes(section.id)) section.remove()
    }
  }, sectionIds)
  await page.screenshot({ path: resolve(outputDirectory, `gallery-${theme}.png`), fullPage: true })
  await page.close()
}
await browser.close()
