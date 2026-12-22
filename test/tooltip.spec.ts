import { expect, openHarness, test } from './fixtures.ts'

test.beforeEach(async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    const wrapper = document.createElement('div')
    wrapper.style.cssText = 'padding: 80px 12px 12px; display: flex; justify-content: flex-end'
    wrapper.append(ds.createIconButton({ label: 'Delete LM Studio', icon: 'trash', variant: 'danger' }))
    document.body.append(wrapper)
  })
})

test('an icon button names itself and its tooltip with the same text', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Delete LM Studio' })
  await expect(button.locator('.ds-tooltip')).toHaveText('Delete LM Studio')
  await expect(button.locator('.ds-tooltip')).toHaveAttribute('role', 'tooltip')
  await expect(button.locator('.ds-tooltip')).toHaveAttribute('aria-hidden', 'true')
})

test('hover shows the tooltip after the delay', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Delete LM Studio' })
  await expect(button.locator('.ds-tooltip')).toBeHidden()
  await button.hover()
  await expect(button.locator('.ds-tooltip')).toBeVisible()
})

test('keyboard focus shows the tooltip and Esc hides it until the next focus', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Delete LM Studio' })
  const tooltip = button.locator('.ds-tooltip')
  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()
  await expect(tooltip).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(tooltip).toBeHidden()

  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()
  await expect(tooltip).toBeVisible()
})

test('the tooltip stays open while the pointer moves from the button onto it', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Delete LM Studio' })
  const tooltip = button.locator('.ds-tooltip')
  await button.hover()
  await expect(tooltip).toBeVisible()
  const box = (await tooltip.boundingBox())!
  const buttonBox = (await button.boundingBox())!
  const x = buttonBox.x + buttonBox.width / 2
  await page.mouse.move(x, box.y + box.height / 2, { steps: 8 })
  await expect(tooltip).toBeVisible()
  expect(await button.evaluate((element) => element.matches(':hover'))).toBe(true)
})

test('a disabled button shows no tooltip on hover', async ({ page }) => {
  await page.evaluate(() => {
    const { ds } = window
    document.body.append(ds.createIconButton({ label: 'Unavailable', icon: 'star', isDisabled: true }))
  })
  const button = page.getByRole('button', { name: 'Unavailable' })
  await button.hover({ force: true })
  await page.waitForTimeout(600)
  await expect(button.locator('.ds-tooltip')).toBeHidden()
})

test('an unavailable button looks disabled, ignores clicks and explains why in its tooltip', async ({ page }) => {
  await page.evaluate(() => {
    const { ds } = window
    ;(window as unknown as { clicks: number }).clicks = 0
    document.body.append(
      ds.createIconButton({
        label: 'Delete',
        icon: 'trash',
        variant: 'danger',
        unavailableReason: 'The default provider cannot be deleted.',
        onClick: () => (window as unknown as { clicks: number }).clicks++
      })
    )
  })
  const button = page.getByRole('button', { name: 'Delete', exact: true })
  await expect(button).toHaveAttribute('aria-description', 'The default provider cannot be deleted.')
  await button.hover()
  await expect(button.locator('.ds-tooltip')).toBeVisible()
  await expect(button.locator('.ds-tooltip')).toHaveText('The default provider cannot be deleted.')
  await expect.poll(() => button.locator('.ds-tooltip').evaluate((element) => getComputedStyle(element).opacity)).toBe('1')
  await button.click({ force: true })
  expect(await page.evaluate(() => (window as unknown as { clicks: number }).clicks)).toBe(0)
  expect(await button.evaluate((element) => getComputedStyle(element).color), 'the icon is dimmed through its colour').toMatch(/ 0\.5\)$/)
  expect(await button.evaluate((element) => getComputedStyle(element).opacity), 'the tooltip must not be dimmed with the button').toBe('1')
  await button.focus()
  await expect(button.locator('.ds-tooltip')).toBeVisible()
})

test('a text button takes the same unavailable reason and ignores clicks', async ({ page }) => {
  await page.evaluate(() => {
    ;(window as unknown as { clicks: number }).clicks = 0
    document.body.append(
      window.ds.createButton({
        label: 'Restart',
        unavailableReason: 'Wait for the running requests.',
        onClick: () => (window as unknown as { clicks: number }).clicks++
      })
    )
  })
  const button = page.getByRole('button', { name: 'Restart', exact: true })
  await expect(button).toHaveAttribute('aria-disabled', 'true')
  await button.hover()
  await expect(button.locator('.ds-tooltip')).toHaveText('Wait for the running requests.')
  await button.click({ force: true })
  expect(await page.evaluate(() => (window as unknown as { clicks: number }).clicks)).toBe(0)
})
