import { expect, openHarness, test } from './fixtures.ts'

test('showing a notice moves nothing else and floats 12px above the bottom edge', async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    const rows = Array.from({ length: 4 }, (_, index) => ds.createListRow({ title: `Row ${index}`, info: [ds.createMeta({ text: '1 GB' })] }))
    document.body.append(ds.createListHead({ title: 'Models' }), ds.createList({ rows }))
  })
  const measure = () =>
    page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      rows: [...document.querySelectorAll('.ds-list-row')].map((row) => JSON.stringify(row.getBoundingClientRect()))
    }))
  const before = await measure()

  await page.evaluate(() => {
    window.ds.showNotice({ text: 'A new router version is waiting for a restart.', action: { label: 'Restart', onClick: () => undefined } })
  })
  const notice = page.getByRole('status')
  await expect(notice).toBeVisible()
  expect(await measure()).toEqual(before)

  const box = (await notice.boundingBox())!
  const viewport = page.viewportSize()!
  expect(viewport.height - (box.y + box.height)).toBeCloseTo(12, 0)
  expect(await notice.evaluate((element) => getComputedStyle(element).position)).toBe('fixed')

  await page.evaluate(() => document.querySelector('.ds-notice')!.remove())
  expect(await measure()).toEqual(before)
})

test('a newer notice replaces the earlier one and a danger notice is an alert', async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    window.ds.showNotice({ text: 'First' })
    window.ds.showNotice({ text: 'Second', variant: 'danger', dismissLabel: 'Dismiss' })
  })
  await expect(page.locator('.ds-notice')).toHaveCount(1)
  await expect(page.getByRole('alert')).toHaveText(/Second/)
  await page.getByRole('button', { name: 'Dismiss' }).click()
  await expect(page.locator('.ds-notice')).toHaveCount(0)
})
