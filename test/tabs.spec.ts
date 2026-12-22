import { expect, openHarness, test } from './fixtures.ts'

test.beforeEach(async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    const changes: string[] = []
    ;(window as unknown as { changes: string[] }).changes = changes
    const tabs = ds.createTabs({
      label: 'Kind',
      value: 'b',
      items: [
        { id: 'a', label: 'Models' },
        { id: 'b', label: 'LM Studio' },
        { id: 'c', label: 'Providers', isDisabled: true },
        { id: 'd', label: 'Other' }
      ],
      onChange: (id) => changes.push(id)
    })
    const before = document.createElement('button')
    before.textContent = 'Before'
    const after = document.createElement('button')
    after.textContent = 'After'
    document.body.append(before, tabs.element, after)
  })
})

const selectedName = (page: import('@playwright/test').Page) =>
  page.getByRole('tab', { selected: true }).textContent()

test('only the selected tab is in the tab order', async ({ page }) => {
  await expect(page.getByRole('tab', { name: 'LM Studio' })).toHaveAttribute('tabindex', '0')
  for (const name of ['Models', 'Providers', 'Other']) {
    await expect(page.getByRole('tab', { name })).toHaveAttribute('tabindex', '-1')
  }
  await page.getByRole('button', { name: 'Before' }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('tab', { name: 'LM Studio' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'After' })).toBeFocused()
})

test('arrow keys move focus and selection, skip a disabled tab and wrap', async ({ page }) => {
  await page.getByRole('tab', { name: 'LM Studio' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Other' })).toBeFocused()
  expect(await selectedName(page)).toBe('Other')

  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Models' })).toBeFocused()

  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('tab', { name: 'Other' })).toBeFocused()
  expect(await page.evaluate(() => (window as unknown as { changes: string[] }).changes)).toEqual(['d', 'a', 'd'])
})

test('Home and End select the first and last enabled tab', async ({ page }) => {
  await page.getByRole('tab', { name: 'LM Studio' }).focus()
  await page.keyboard.press('End')
  expect(await selectedName(page)).toBe('Other')
  await page.keyboard.press('Home')
  expect(await selectedName(page)).toBe('Models')
})

test('a click selects, and a disabled tab cannot be selected', async ({ page }) => {
  await page.getByRole('tab', { name: 'Models' }).click()
  expect(await selectedName(page)).toBe('Models')
  await page.getByRole('tab', { name: 'Providers' }).click({ force: true })
  expect(await selectedName(page)).toBe('Models')
})

test('the radiogroup form uses radio roles and aria-checked', async ({ page }) => {
  await page.evaluate(() => {
    const { ds } = window
    const group = ds.createTabs({
      label: 'Choice',
      semantics: 'radiogroup',
      value: 'x',
      items: [
        { id: 'x', label: 'First' },
        { id: 'y', label: 'Second' }
      ]
    })
    document.body.append(group.element)
  })
  await expect(page.getByRole('radiogroup', { name: 'Choice' })).toBeVisible()
  await expect(page.getByRole('radio', { name: 'First' })).toBeChecked()
  await page.getByRole('radio', { name: 'First' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Second' })).toBeChecked()
})

for (const theme of ['dark', 'light'] as const) {
  test(`the tabs sit in a borderless inset track, with the selected segment lighter than the track: ${theme}`, async ({ page }) => {
    await openHarness(page, theme)
    await page.evaluate(() => {
      const { ds } = window
      document.body.append(ds.createTabs({ label: 'View', value: 'a', items: [{ id: 'a', label: 'One' }, { id: 'b', label: 'Two' }] }).element)
    })
    const measured = await page.evaluate(() => {
      const luminance = (colour: string) => {
        const [r, g, b] = colour.match(/\d+(\.\d+)?/g)!.map(Number)
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
      }
      const tabs = getComputedStyle(document.querySelector('.ds-tabs')!)
      const selected = getComputedStyle(document.querySelector('.ds-tab[aria-selected="true"]')!)
      return {
        borderWidth: tabs.borderTopWidth,
        shadow: tabs.boxShadow,
        track: luminance(tabs.backgroundColor),
        page: luminance(getComputedStyle(document.body).backgroundColor),
        segment: luminance(selected.backgroundColor)
      }
    })
    expect(measured.borderWidth).toBe('0px')
    expect(measured.shadow).toContain('inset')
    expect(measured.track).toBeLessThan(measured.page)
    expect(measured.segment).toBeGreaterThan(measured.track)
  })
}
