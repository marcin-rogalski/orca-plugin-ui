import { expect, openHarness, test } from './fixtures.ts'

type TestWindow = Window & { closeCount: number; primaryCount: number; secondaryCount: number }

test.beforeEach(async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    const testWindow = window as unknown as TestWindow
    testWindow.closeCount = 0
    testWindow.primaryCount = 0
    testWindow.secondaryCount = 0
    const opener = ds.createButton({ label: 'Add provider' })
    const dialog = ds.createDialog({
      title: 'Add provider',
      description: 'A server with an Anthropic-compatible API.',
      content: [
        ds.createField({ label: 'Name', control: ds.createInput({ value: 'Ollama' }) }),
        ds.createField({ label: 'Address', control: ds.createInput({ value: 'http://127.0.0.1:11434' }) })
      ],
      start: [ds.createButton({ label: 'Check' })],
      secondary: { label: 'Cancel', onClick: () => (testWindow.secondaryCount += 1) },
      primary: { label: 'Add', onClick: () => (testWindow.primaryCount += 1) },
      onClose: () => (testWindow.closeCount += 1)
    })
    opener.addEventListener('click', () => dialog.open())
    const outside = ds.createButton({ label: 'Outside' })
    document.body.append(opener, outside)
  })
  await page.getByRole('button', { name: 'Add provider' }).click()
})

const dialogLocator = (page: import('@playwright/test').Page) => page.getByRole('dialog', { name: 'Add provider' })

test('opens as a modal with a scrim and puts focus on the first field', async ({ page }) => {
  const dialog = dialogLocator(page)
  await expect(dialog).toBeVisible()
  expect(await dialog.evaluate((element) => element.matches(':modal'))).toBe(true)
  await expect(page.getByLabel('Name')).toBeFocused()
  const scrim = await dialog.evaluate((element) => getComputedStyle(element, '::backdrop').backgroundColor)
  expect(scrim).toBe('rgba(0, 0, 0, 0.4)')
})

test('Tab and Shift+Tab keep focus inside the dialog', async ({ page }) => {
  const dialog = dialogLocator(page)
  const isInside = () => dialog.evaluate((element) => element.contains(document.activeElement))
  const visited = new Set<string>()
  for (let press = 0; press < 12; press += 1) {
    await page.keyboard.press('Tab')
    expect(await isInside()).toBe(true)
    visited.add(await page.evaluate(() => document.activeElement?.textContent || document.activeElement?.id || ''))
  }
  expect(visited.size).toBeGreaterThan(3)
  for (let press = 0; press < 12; press += 1) {
    await page.keyboard.press('Shift+Tab')
    expect(await isInside()).toBe(true)
  }
})

test('Tab from the last control wraps to the first, and Shift+Tab from the first wraps to the last', async ({ page }) => {
  await page.getByRole('button', { name: 'Add', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Name')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeFocused()
})

test('Esc closes the dialog, calls onClose once and returns focus to the opener', async ({ page }) => {
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Add provider' })).toBeFocused()
  expect(await page.evaluate(() => (window as unknown as TestWindow).closeCount)).toBe(1)
})

test('Enter in a field runs the primary action and leaves the dialog open', async ({ page }) => {
  await page.keyboard.press('Enter')
  expect(await page.evaluate(() => (window as unknown as TestWindow).primaryCount)).toBe(1)
  await expect(dialogLocator(page)).toBeVisible()
})

test('the secondary action runs its handler and closes', async ({ page }) => {
  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.locator('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => (window as unknown as TestWindow).secondaryCount)).toBe(1)
})

test('actions sit at the bottom right with the primary at the outer corner', async ({ page }) => {
  const box = async (name: string) => (await page.getByRole('button', { name, exact: true }).boundingBox())!
  const [check, cancel, add] = [await box('Check'), await box('Cancel'), await box('Add')]
  const dialog = (await dialogLocator(page).boundingBox())!
  expect(check.x).toBeLessThan(cancel.x)
  expect(cancel.x + cancel.width).toBeLessThan(add.x)
  expect(add.x + add.width).toBeCloseTo(dialog.x + dialog.width - 16 - 1, 0)
  expect(add.y).toBeCloseTo(cancel.y, 0)
})

test('the page behind the dialog takes no clicks and no focus', async ({ page }) => {
  await page.evaluate(() => {
    const outside = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Outside')!
    ;(window as unknown as { outsideClicks: number }).outsideClicks = 0
    outside.addEventListener('click', () => ((window as unknown as { outsideClicks: number }).outsideClicks += 1))
  })
  const box = (await page.locator('button', { hasText: 'Outside' }).boundingBox())!
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  expect(await page.evaluate(() => (window as unknown as { outsideClicks: number }).outsideClicks)).toBe(0)
  expect(await dialogLocator(page).evaluate((element) => element.contains(document.activeElement))).toBe(true)
})
