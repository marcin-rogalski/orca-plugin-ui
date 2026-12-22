import type { Page } from '@playwright/test'
import { expect, openHarness, test } from './fixtures.ts'

async function mountSection(page: Page, options: { isExpanded?: boolean } = {}) {
  await page.evaluate((isExpanded) => {
    const { ds } = window
    const toggles: boolean[] = []
    ;(window as unknown as { toggles: boolean[] }).toggles = toggles
    const before = document.createElement('button')
    before.textContent = 'Before'
    const section = ds.createSection({
      title: 'Pinned',
      meta: '2',
      isExpanded,
      actions: [ds.createIconButton({ label: 'Add pinned model', icon: 'plus' })],
      content: [
        ds.createList({
          rows: [
            ds.createListRow({ title: 'Qwen4-35B', info: [ds.createMeta({ text: '51 GB' })], actions: [ds.createIconButton({ label: 'Unpin Qwen4', icon: 'pin-off' })] }),
            ds.createListRow({ title: 'Nemo-95B', info: [ds.createMeta({ text: '61 GB' })] })
          ]
        })
      ],
      onToggle: (next) => toggles.push(next)
    })
    document.body.append(before, section.element)
  }, options.isExpanded)
}

const toggleButton = (page: Page) => page.getByRole('button', { name: /^Pinned/ })

async function listNamesInAccessibilityTree(page: Page): Promise<string[]> {
  const client = await page.context().newCDPSession(page)
  const { nodes } = (await client.send('Accessibility.getFullAXTree')) as {
    nodes: { ignored?: boolean; name?: { value?: string } }[]
  }
  await client.detach()
  return nodes.filter((node) => !node.ignored).map((node) => node.name?.value ?? '')
}

test.beforeEach(async ({ page }) => {
  await openHarness(page)
})

test('the header button names the section and points at its content', async ({ page }) => {
  await mountSection(page)
  const button = toggleButton(page)
  await expect(button).toHaveAttribute('aria-expanded', 'true')
  const controlsId = await button.getAttribute('aria-controls')
  expect(controlsId).toMatch(/^ds-section-content-/)
  await expect(page.locator(`#${controlsId}`).getByText('Qwen4-35B')).toBeVisible()
  await expect(button).toContainText('2')
})

test('a click flips aria-expanded and reports the new state', async ({ page }) => {
  await mountSection(page)
  await toggleButton(page).click()
  await expect(toggleButton(page)).toHaveAttribute('aria-expanded', 'false')
  await toggleButton(page).click()
  await expect(toggleButton(page)).toHaveAttribute('aria-expanded', 'true')
  expect(await page.evaluate(() => (window as unknown as { toggles: boolean[] }).toggles)).toEqual([false, true])
})

for (const key of ['Enter', 'Space']) {
  test(`${key} on the focused header toggles the section`, async ({ page }) => {
    await mountSection(page)
    await page.getByRole('button', { name: 'Before' }).focus()
    await page.keyboard.press('Tab')
    await expect(toggleButton(page)).toBeFocused()
    await page.keyboard.press(key)
    await expect(toggleButton(page)).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press(key)
    await expect(toggleButton(page)).toHaveAttribute('aria-expanded', 'true')
  })
}

test('the initial state is the caller choice and does not call onToggle', async ({ page }) => {
  await mountSection(page, { isExpanded: false })
  await expect(toggleButton(page)).toHaveAttribute('aria-expanded', 'false')
  expect(await page.evaluate(() => (window as unknown as { toggles: boolean[] }).toggles)).toEqual([])
})

test('the action slot is a sibling of the toggle, so it does not toggle the section', async ({ page }) => {
  await mountSection(page)
  await page.getByRole('button', { name: 'Add pinned model' }).click()
  await expect(toggleButton(page)).toHaveAttribute('aria-expanded', 'true')
  expect(await page.locator('.ds-section__toggle button').count()).toBe(0)
})

test('collapsed content is gone from the accessibility tree and the tab order', async ({ page }) => {
  await mountSection(page, { isExpanded: false })
  const names = await listNamesInAccessibilityTree(page)
  expect(names.filter((name) => /Qwen4|Nemo|Unpin/.test(name))).toEqual([])
  await expect(page.getByText('Qwen4-35B')).toBeHidden()
  await page.getByRole('button', { name: 'Add pinned model' }).focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('body')).not.toBeFocused()
  expect(await page.evaluate(() => document.activeElement?.closest('.ds-section__body') !== null)).toBe(false)
})

test('expanded content is in the accessibility tree, and leaves it when collapsed', async ({ page }) => {
  await mountSection(page)
  expect((await listNamesInAccessibilityTree(page)).filter((name) => /Qwen4/.test(name)).length).toBeGreaterThan(0)
  await toggleButton(page).click()
  expect((await listNamesInAccessibilityTree(page)).filter((name) => /Qwen4|Nemo|Unpin/.test(name))).toEqual([])
  await toggleButton(page).click()
  expect((await listNamesInAccessibilityTree(page)).filter((name) => /Qwen4/.test(name)).length).toBeGreaterThan(0)
})

test('the header is separated from the content by the divider, and only while expanded', async ({ page }) => {
  await mountSection(page)
  const read = () =>
    page.evaluate(() => {
      const header = document.querySelector('.ds-section__header')!
      const probe = document.createElement('i')
      probe.style.color = 'var(--ds-color-divider)'
      document.body.append(probe)
      const divider = getComputedStyle(probe).color
      probe.remove()
      return { border: getComputedStyle(header).borderBottomColor, divider }
    })
  const expanded = await read()
  expect(expanded.border).toBe(expanded.divider)
  await toggleButton(page).click()
  await expect.poll(async () => (await read()).border).toBe('rgba(0, 0, 0, 0)')
})

test('settled content does not clip, so a tooltip can rise above the first row', async ({ page }) => {
  await mountSection(page)
  const overflow = () => page.locator('.ds-section__content').evaluate((element) => getComputedStyle(element).overflowY)
  expect(await overflow()).toBe('visible')
  await toggleButton(page).click()
  expect(await overflow()).toBe('hidden')
  await toggleButton(page).click()
  await expect.poll(overflow).toBe('visible')
})

test('the section sits on a subtle fill without a border, and its rows hover on that fill', async ({ page }) => {
  await mountSection(page)
  const colours = await page.evaluate(() => {
    const section = document.querySelector('.ds-section') as HTMLElement
    const row = document.querySelector('.ds-list-row') as HTMLElement
    const probe = (token: string) => {
      const element = document.createElement('i')
      element.style.color = `var(${token})`
      section.append(element)
      const colour = getComputedStyle(element).color
      element.remove()
      return colour
    }
    row.setAttribute('data-force', 'hover')
    return {
      fill: getComputedStyle(section).backgroundColor,
      sectionToken: probe('--ds-color-section'),
      borderWidth: getComputedStyle(section).borderTopWidth,
      rowHover: getComputedStyle(row).backgroundColor,
      hoverToken: probe('--ds-color-hover'),
      page: getComputedStyle(document.body).backgroundColor,
      radius: getComputedStyle(section).borderTopLeftRadius
    }
  })
  expect(colours.fill).toBe(colours.sectionToken)
  expect(colours.fill).not.toBe(colours.page)
  expect(colours.borderWidth).toBe('0px')
  expect(colours.rowHover).toBe(colours.hoverToken)
  expect(colours.radius).toBe('8px')
})

test('a hint is a note with an info icon on a muted fill in the secondary text colour', async ({ page }) => {
  await page.evaluate(() => {
    document.body.append(window.ds.createHint({ text: 'Models come from your providers.' }))
  })
  const hint = page.getByRole('note')
  await expect(hint).toHaveText('Models come from your providers.')
  await expect(hint.locator('svg')).toHaveCount(1)
  const read = await page.evaluate(() => {
    const element = document.querySelector('.ds-hint') as HTMLElement
    const probe = (property: 'color' | 'backgroundColor', token: string) => {
      const target = document.createElement('i')
      target.style[property] = `var(${token})`
      document.body.append(target)
      const colour = getComputedStyle(target)[property]
      target.remove()
      return colour
    }
    const style = getComputedStyle(element)
    return {
      fill: style.backgroundColor,
      mutedToken: probe('backgroundColor', '--ds-color-muted'),
      text: style.color,
      secondaryToken: probe('color', '--ds-color-foreground-muted'),
      icon: getComputedStyle(element.querySelector('svg')!).stroke
    }
  })
  expect(read.fill).toBe(read.mutedToken)
  expect(read.text).toBe(read.secondaryToken)
  expect(read.icon).toBe(read.secondaryToken)
})

test('a long row title truncates inside a narrow section and its info stays whole', async ({ page }) => {
  await page.evaluate(() => {
    const { ds } = window
    const frame = document.createElement('div')
    frame.style.width = '260px'
    const section = ds.createSection({
      title: 'Pinned',
      content: [
        ds.createList({
          rows: [
            ds.createListRow({
              title: 'NemoChonk-Nano-95B-A7B-Preview-oQ4e-mtp-with-a-very-long-name',
              info: [ds.createBadge({ text: 'haiku' }), ds.createMeta({ text: 'in memory' }), ds.createMeta({ text: '51 GB' })]
            })
          ]
        })
      ]
    })
    frame.append(section.element)
    document.body.append(frame)
  })
  const edges = await page.evaluate(() => {
    const right = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().right
    const rowStyle = getComputedStyle(document.querySelector('.ds-list-row')!)
    return {
      infoRight: right('.ds-list-row__info'),
      rowContentRight: right('.ds-list-row') - parseFloat(rowStyle.paddingRight),
      listRight: right('.ds-list'),
      sectionRight: right('.ds-section')
    }
  })
  expect(edges.listRight).toBeLessThanOrEqual(edges.sectionRight)
  expect(edges.infoRight).toBeLessThanOrEqual(edges.rowContentRight + 0.5)
})
