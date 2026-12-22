import { readFileSync } from 'node:fs'
import { expect, fileUrl, openHarness, repositoryRoot, test } from './fixtures.ts'
import { orcaPanelContentSecurityPolicy } from './orca-csp.ts'
import { resolve } from 'node:path'

function readMetaPolicy(htmlPath: string): string | undefined {
  const html = readFileSync(resolve(repositoryRoot, htmlPath), 'utf8')
  return /http-equiv="Content-Security-Policy"\s+content="([^"]+)"/.exec(html)?.[1]
}

test('the gallery and the harness carry the exact policy Orca applies to html panels', () => {
  expect(readMetaPolicy('gallery/index.html')).toBe(orcaPanelContentSecurityPolicy)
  expect(readMetaPolicy('test/harness.html')).toBe(orcaPanelContentSecurityPolicy)
})

test('every component works under the policy with no violations', async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    const opener = ds.createButton({ label: 'Open' })
    const dialog = ds.createDialog({
      title: 'Dialog',
      content: [ds.createField({ label: 'Name', control: ds.createInput({ value: 'x' }) })],
      secondary: { label: 'Cancel' },
      primary: { label: 'Add', onClick: () => undefined }
    })
    opener.addEventListener('click', () => dialog.open())
    document.body.append(
      opener,
      ds.createIconButton({ label: 'Route', icon: 'route' }),
      ds.createTabs({ label: 'View', value: 'a', items: [{ id: 'a', label: 'One' }, { id: 'b', label: 'Two' }] }).element,
      ds.createListHead({ title: 'Head' }),
      ds.createList({ rows: [ds.createListRow({ title: 'Row', info: [ds.createBadge({ text: 'b' }), ds.createStatus({ state: 'down', text: 'down' })] })] }),
      ds.createSection({ title: 'Section', content: [ds.createHint({ text: 'Hint' })] }).element
    )
    ds.showNotice({ text: 'Notice', dismissLabel: 'Dismiss' })
  })
  await page.getByRole('button', { name: 'Open' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Route' }).hover()
  await page.getByRole('button', { name: 'Section' }).click()
  await page.getByRole('tab', { name: 'Two' }).click()
  expect(await page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations)).toEqual([])
})

test('the gallery page loads and draws every section under the policy', async ({ page }) => {
  await page.goto(fileUrl('gallery/index.html'))
  await expect(page.locator('section.g-section')).toHaveCount(13)
  expect(await page.evaluate(() => (window as unknown as { cspViolations?: string[] }).cspViolations ?? [])).toEqual([])
  await expect(page.locator('[data-theme="dark"] .g-swatch small').first()).toHaveText('#1e1e1e')
  await expect(page.locator('[data-theme="light"] .g-swatch small').first()).toHaveText('#ffffff')
})
