import { expect, openHarness, test } from './fixtures.ts'

test.beforeEach(async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    const withActions = ds.createListRow({
      title: 'NemoChonk-Nano-95B-A7B-Preview-oQ4e-mtp',
      info: [ds.createMeta({ text: '61 GB' })],
      actions: [
        ds.createIconButton({ label: 'Route haiku here', icon: 'route' }),
        ds.createIconButton({ label: 'Unpin', icon: 'pin-off' })
      ]
    })
    const withoutActions = ds.createListRow({ title: 'whisper-large-v3', info: [ds.createMeta({ text: 'speech to text' })] })
    document.body.append(ds.createListHead({ title: 'Pinned' }), ds.createList({ rows: [withActions, withoutActions] }))
  })
})

const withActionsRow = (page: import('@playwright/test').Page) => page.getByRole('listitem').first()
const withoutActionsRow = (page: import('@playwright/test').Page) => page.getByRole('listitem').nth(1)

test('actions are invisible and the information is shown until the row is hovered', async ({ page }) => {
  const row = withActionsRow(page)
  await expect(row.locator('.ds-list-row__actions')).toHaveCSS('opacity', '0')
  await expect(row.locator('.ds-list-row__actions')).toHaveCSS('pointer-events', 'none')
  await expect(row.locator('.ds-list-row__info')).toHaveCSS('opacity', '1')
})

test('hover covers the information from the right with the actions and a gradient', async ({ page }) => {
  const row = withActionsRow(page)
  await row.hover()
  const actions = row.locator('.ds-list-row__actions')
  await expect(actions).toHaveCSS('opacity', '1')
  await expect(row.locator('.ds-list-row__info')).toHaveCSS('opacity', '0')
  expect(await actions.evaluate((element) => getComputedStyle(element).backgroundImage)).toContain('linear-gradient')

  const actionsBox = (await actions.boundingBox())!
  const infoBox = (await row.locator('.ds-list-row__info').boundingBox())!
  const rowBox = (await row.boundingBox())!
  expect(actionsBox.x).toBeLessThanOrEqual(infoBox.x)
  expect(actionsBox.x + actionsBox.width).toBeCloseTo(rowBox.x + rowBox.width, 0)
})

test('moving the pointer away hides the actions again', async ({ page }) => {
  const row = withActionsRow(page)
  await row.hover()
  await expect(row.locator('.ds-list-row__actions')).toHaveCSS('opacity', '1')
  await page.mouse.move(2, 600)
  await expect(row.locator('.ds-list-row__actions')).toHaveCSS('opacity', '0')
})

test('a row without actions keeps its information on hover', async ({ page }) => {
  const row = withoutActionsRow(page)
  await row.hover()
  await expect(row.locator('.ds-list-row__info')).toHaveCSS('opacity', '1')
})

test('keyboard focus reveals the actions and the focus ring, and leaving hides them', async ({ page }) => {
  const row = withActionsRow(page)
  const actions = row.locator('.ds-list-row__actions')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Route haiku here' })).toBeFocused()
  await expect(actions).toHaveCSS('opacity', '1')
  await expect(row.locator('.ds-list-row__info')).toHaveCSS('opacity', '0')
  await expect(page.getByRole('button', { name: 'Route haiku here' })).toHaveCSS('outline-style', 'solid')

  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Unpin' })).toBeFocused()
  await expect(actions).toHaveCSS('opacity', '1')

  await page.keyboard.press('Tab')
  await expect(actions).toHaveCSS('opacity', '0')
})

test('clicking an action with the mouse does not leave the actions pinned open', async ({ page }) => {
  const row = withActionsRow(page)
  await row.hover()
  await page.getByRole('button', { name: 'Unpin' }).click()
  await page.mouse.move(2, 600)
  await expect(row.locator('.ds-list-row__actions')).toHaveCSS('opacity', '0')
})

test('the list head is separated from its items by a divider', async ({ page }) => {
  const head = page.locator('.ds-list-head')
  expect(await head.evaluate((element) => getComputedStyle(element).borderBottomWidth)).toBe('1px')
  const divider = await page.evaluate(() => {
    const probe = document.createElement('i')
    probe.style.color = 'var(--ds-color-divider)'
    document.body.append(probe)
    return getComputedStyle(probe).color
  })
  await expect(head).toHaveCSS('border-bottom-color', divider)
})
