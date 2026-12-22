import { expect, openHarness, test } from './fixtures.ts'

const failureText = 'LM Studio nie odpowiada pod http://127.0.0.1:1234 (ECONNREFUSED). Uruchom LM Studio albo popraw jego adres.'

for (const theme of ['dark', 'light'] as const) {
  test(`a status icon is an image named by its text, with the same text as its tooltip: ${theme}`, async ({ page }) => {
    await openHarness(page, theme)
    await page.evaluate((text) => {
      const { ds } = window
      document.body.style.padding = '12px'
      document.body.append(
        ds.createStatusIcon({ state: 'ok', text: 'Staging works, 4 items' }),
        ds.createStatusIcon({ state: 'down', text }),
        ds.createStatusIcon({ state: 'pending', text: 'Checking…' })
      )
    }, failureText)
    const failed = page.getByRole('img', { name: failureText })
    await expect(failed).toHaveCount(1)
    await expect(failed.locator('.ds-tooltip')).toHaveText(failureText)
    await expect(failed.locator('.ds-tooltip')).toHaveAttribute('aria-hidden', 'true')
    await expect(page.getByRole('img', { name: 'Staging works, 4 items' }).locator('.ds-tooltip')).toHaveText('Staging works, 4 items')
  })
}

test('the icons are green when it works and red when it fails, from tokens', async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    document.body.append(ds.createStatusIcon({ state: 'ok', text: 'works' }), ds.createStatusIcon({ state: 'down', text: 'fails' }))
  })
  const colourOf = (name: string) => page.getByRole('img', { name }).evaluate((element) => getComputedStyle(element).color)
  const tokenColour = (token: string) =>
    page.evaluate((name) => {
      const probe = document.createElement('i')
      probe.style.color = `var(${name})`
      document.body.append(probe)
      return getComputedStyle(probe).color
    }, token)
  expect(await colourOf('works')).toBe(await tokenColour('--ds-color-success'))
  expect(await colourOf('fails')).toBe(await tokenColour('--ds-color-danger'))
  expect(await colourOf('works')).not.toBe(await colourOf('fails'))
})

test('a long text wraps inside the tooltip, and the keyboard opens it', async ({ page }) => {
  await openHarness(page)
  await page.evaluate((text) => {
    const { ds } = window
    document.body.style.padding = '12px'
    document.body.append(ds.createStatusIcon({ state: 'down', text }))
  }, failureText.repeat(2))
  const tooltip = page.locator('.ds-tooltip')
  await expect(tooltip).toBeHidden()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('img')).toBeFocused()
  await expect(tooltip).toBeVisible()
  const box = (await tooltip.boundingBox())!
  expect(box.width).toBeLessThanOrEqual(262)
  expect(box.height).toBeGreaterThan(40)
})

test('a list row puts its leading icon before the title', async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    document.body.append(ds.createList({ rows: [ds.createListRow({ title: 'Staging', leading: ds.createStatusIcon({ state: 'ok', text: 'works' }) })] }))
  })
  const icon = await page.getByRole('img', { name: 'works' }).boundingBox()
  const title = await page.locator('.ds-list-row__title').boundingBox()
  expect(icon!.x + icon!.width).toBeLessThanOrEqual(title!.x)
})

test('a pinned icon is a circle with a pin, named and explained by its text', async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    const { ds } = window
    document.body.append(ds.createStatusIcon({ state: 'pinned', text: 'Pinned' }))
  })
  const pinned = page.getByRole('img', { name: 'Pinned' })
  await expect(pinned.locator('.ds-tooltip')).toHaveText('Pinned')
  expect(await pinned.locator('svg path').count()).toBe(4)
})

for (const theme of ['dark', 'light'] as const) {
  test(`a pinned icon is blue from the info token, apart from the other states: ${theme}`, async ({ page }) => {
    await openHarness(page, theme)
    await page.evaluate(() => {
      const { ds } = window
      document.body.append(
        ds.createStatusIcon({ state: 'pinned', text: 'Pinned' }),
        ds.createStatusIcon({ state: 'pending', text: 'Checking' }),
        ds.createStatusIcon({ state: 'ok', text: 'works' }),
        ds.createStatusIcon({ state: 'down', text: 'fails' })
      )
    })
    const colourOf = (name: string) => page.getByRole('img', { name }).evaluate((element) => getComputedStyle(element).color)
    const infoColour = await page.evaluate(() => {
      const probe = document.createElement('i')
      probe.style.color = 'var(--ds-color-info)'
      document.body.append(probe)
      return getComputedStyle(probe).color
    })
    expect(await colourOf('Pinned')).toBe(infoColour)
    expect(infoColour).toBe(theme === 'dark' ? 'rgb(89, 164, 249)' : 'rgb(0, 99, 211)')
    for (const other of ['Checking', 'works', 'fails']) expect(await colourOf(other)).not.toBe(infoColour)
  })
}

test('the info token follows --orca-info when the host passes it', async ({ page }) => {
  await openHarness(page)
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--orca-info', 'rgb(1, 2, 3)')
    document.body.append(window.ds.createStatusIcon({ state: 'pinned', text: 'Pinned' }))
  })
  expect(await page.getByRole('img', { name: 'Pinned' }).evaluate((element) => getComputedStyle(element).color)).toBe('rgb(1, 2, 3)')
})
