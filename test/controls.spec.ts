import { expect, openHarness, test } from './fixtures.ts'

const readToken = (page: import('@playwright/test').Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('i')
    probe.style.color = `var(${name})`
    document.body.append(probe)
    const colour = getComputedStyle(probe).color
    probe.remove()
    return colour
  }, token)

test.beforeEach(async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    const row = document.createElement('div')
    row.style.cssText = 'display: flex; gap: 8px; padding: 12px'
    row.append(
      ds.createButton({ label: 'Cancel' }),
      ds.createButton({ label: 'Add', variant: 'primary' }),
      ds.createButton({ label: 'Off', isDisabled: true }),
      ds.createIconButton({ label: 'Delete', icon: 'trash', variant: 'danger' }),
      ds.createIconButton({ label: 'Pinned', icon: 'pin', isPressed: true })
    )
    document.body.append(row)
  })
})

test('buttons and icon buttons share the calm control border', async ({ page }) => {
  const border = await readToken(page, '--ds-color-control-border')
  for (const name of ['Cancel', 'Add', 'Delete', 'Pinned']) {
    await expect(page.getByRole('button', { name })).toHaveCSS('border-top-color', border)
    await expect(page.getByRole('button', { name })).toHaveCSS('border-top-width', '1px')
  }
})

test('primary is the accent fill and never a white fill', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Add' })).toHaveCSS('background-color', await readToken(page, '--ds-color-selected'))
})

test('hover and pressed change the fill', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Cancel' })
  await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await button.hover()
  await expect(button).toHaveCSS('background-color', await readToken(page, '--ds-color-hover'))
  await page.mouse.down()
  await expect(button).toHaveCSS('background-color', await readToken(page, '--ds-color-pressed'))
  await page.mouse.up()
})

test('focus-visible shows a ring for the keyboard and not for the mouse', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Cancel' })
  await button.click()
  await expect(button).toHaveCSS('outline-style', 'none')
  await page.getByRole('button', { name: 'Add' }).focus()
  await page.keyboard.press('Shift+Tab')
  await expect(button).toBeFocused()
  await expect(button).toHaveCSS('outline-style', 'solid')
  await expect(button).toHaveCSS('outline-color', await readToken(page, '--ds-color-focus-ring'))
})

test('a disabled button ignores clicks and shows reduced opacity', async ({ page }) => {
  const button = page.getByRole('button', { name: 'Off' })
  await expect(button).toBeDisabled()
  await expect(button).toHaveCSS('opacity', '0.5')
})

test('a danger icon button turns red on hover and a pressed toggle takes the accent fill', async ({ page }) => {
  const danger = page.getByRole('button', { name: 'Delete' })
  await expect(danger).toHaveCSS('color', await readToken(page, '--ds-color-foreground-muted'))
  await danger.hover()
  await expect(danger).toHaveCSS('color', await readToken(page, '--ds-color-danger'))
  const pinned = page.getByRole('button', { name: 'Pinned' })
  await expect(pinned).toHaveAttribute('aria-pressed', 'true')
  await expect(pinned).toHaveCSS('background-color', await readToken(page, '--ds-color-selected'))
})

test('fields bind the label to the input and describe hints and errors', async ({ page }) => {
  await page.evaluate(() => {
    const { ds } = window
    document.body.append(
      ds.createField({ label: 'Address', control: ds.createInput(), hint: 'Include the port.', error: 'Needs a scheme.' })
    )
  })
  const input = page.getByLabel('Address')
  await expect(input).toHaveAttribute('aria-invalid', 'true')
  await expect(input).toHaveAccessibleDescription('Include the port. Needs a scheme.')
})

test('only the three sizes and three weights are used by the components', async ({ page }) => {
  await page.evaluate(() => {
    const { ds } = window
    document.body.append(
      ds.createListHead({ title: 'Head', meta: 'meta' }),
      ds.createListGroupLabel('Group'),
      ds.createList([ds.createListRow({ title: 'Row', subtitle: 'sub', info: [ds.createBadge('b'), ds.createStatus({ state: 'ok', text: 'ok' })] })]),
      ds.createField({ label: 'Name', control: ds.createInput({ value: 'x' }) })
    )
  })
  const used = await page.evaluate(() => {
    const sizes = new Set<string>()
    const weights = new Set<string>()
    for (const element of document.querySelectorAll('body *')) {
      if (!element.textContent?.trim() && !(element instanceof HTMLInputElement)) continue
      const style = getComputedStyle(element)
      sizes.add(style.fontSize)
      weights.add(style.fontWeight)
    }
    return { sizes: [...sizes].sort(), weights: [...weights].sort() }
  })
  expect(used.sizes.every((size) => ['12px', '13px', '14px'].includes(size))).toBe(true)
  expect(used.weights.every((weight) => ['400', '500', '600'].includes(weight))).toBe(true)
})
