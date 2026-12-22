import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Page } from '@playwright/test'
import { expect, openHarness, repositoryRoot, test } from './fixtures.ts'

async function mountEverything(page: Page) {
  await page.evaluate(() => {
    const { ds } = window
    const tabs = ds.createTabs({
      label: 'View',
      value: 'a',
      items: [
        { id: 'a', label: 'One' },
        { id: 'b', label: 'Two' },
        { id: 'c', label: 'A much longer third tab' }
      ]
    })
    const section = ds.createSection({
      title: 'Pinned',
      content: [
        ds.createList([
          ds.createListRow({
            title: 'Qwen4-35B',
            info: [ds.createMeta('51 GB')],
            actions: [ds.createIconButton({ label: 'Unpin Qwen4', icon: 'pin-off' })]
          })
        ])
      ]
    })
    const opener = ds.createButton({ label: 'Open' })
    const dialog = ds.createDialog({
      title: 'Dialog',
      content: [ds.createField({ label: 'Name', control: ds.createInput({ value: 'x' }) })],
      secondary: { label: 'Cancel' },
      primary: { label: 'Add', onClick: () => undefined }
    })
    opener.addEventListener('click', () => dialog.open())
    document.body.append(opener, tabs.element, section.element)
  })
}

const readStyle = (page: Page, selector: string, property: string, pseudo?: string) =>
  page.locator(selector).first().evaluate((element, [name, pseudoElement]) => {
    return getComputedStyle(element, pseudoElement || null).getPropertyValue(name as string)
  }, [property, pseudo ?? ''])

test.describe('with motion allowed', () => {
  test.use({ reducedMotion: 'no-preference' })

  test.beforeEach(async ({ page }) => {
    await openHarness(page)
    await mountEverything(page)
  })

  test('the tokens are 120 ms, 180 ms and one ease-out curve', async ({ page }) => {
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement)
      return ['--ds-duration-fast', '--ds-duration-base', '--ds-ease'].map((name) => style.getPropertyValue(name).trim())
    })
    expect(tokens).toEqual(['120ms', '180ms', 'cubic-bezier(0.2, 0, 0, 1)'])
  })

  test('colour and background transitions run on hover for controls, tabs and rows', async ({ page }) => {
    for (const selector of ['.ds-button', '.ds-icon-button', '.ds-tab', '.ds-list-row', '.ds-section__toggle']) {
      expect(await readStyle(page, selector, 'transition-duration'), selector).toContain('0.12s')
      expect(await readStyle(page, selector, 'transition-property'), selector).toMatch(/background-color/)
    }
    await page.locator('.ds-list-row').hover()
    const running = await page.locator('.ds-list-row').evaluate((row) =>
      row.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty)
    )
    expect(running).toContain('background-color')
  })

  test('row actions fade in and slide a few pixels from the right as they cover the info', async ({ page }) => {
    const actions = '.ds-list-row__actions'
    expect(await readStyle(page, actions, 'opacity')).toBe('0')
    expect(await readStyle(page, actions, 'transform')).toBe('matrix(1, 0, 0, 1, 4, 0)')
    await page.locator('.ds-list-row').hover()
    const running = await page.locator(actions).evaluate((element) =>
      element.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty).sort()
    )
    expect(running).toEqual(['opacity', 'transform'])
    await expect(page.locator(actions)).toHaveCSS('opacity', '1')
    await expect(page.locator(actions)).toHaveCSS('transform', 'none')
    const info = await page.locator('.ds-list-row__info').evaluate((element) => getComputedStyle(element).transitionDuration)
    expect(info).toBe('0.12s')
  })

  test('the tooltip fades over the fast duration', async ({ page }) => {
    expect(await readStyle(page, '.ds-tooltip', 'transition-property')).toBe('opacity, visibility')
    expect(await readStyle(page, '.ds-tooltip', 'transition-duration')).toBe('0.12s, 0.12s')
  })

  test('the dialog fades and scales from 0.98 while the scrim fades', async ({ page }) => {
    await page.getByRole('button', { name: 'Open' }).click()
    const animations = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((animation) => (animation as CSSAnimation).animationName?.startsWith('ds-'))
        .map((animation) => {
          const effect = animation.effect as KeyframeEffect
          const first = effect.getKeyframes()[0]!
          return {
            name: (animation as CSSAnimation).animationName,
            pseudo: effect.pseudoElement,
            duration: effect.getTiming().duration,
            opacity: first.opacity,
            transform: first.transform
          }
        })
    )
    expect(animations).toContainEqual({ name: 'ds-dialog-in', pseudo: null, duration: 180, opacity: '0', transform: 'scale(0.98)' })
    expect(animations).toContainEqual({ name: 'ds-scrim-in', pseudo: '::backdrop', duration: 180, opacity: '0', transform: undefined })
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog')).toHaveCount(0)
  })

  test('the notice slides up from the bottom', async ({ page }) => {
    await page.evaluate(() => window.ds.showNotice({ text: 'Saved' }))
    const animation = await page.locator('.ds-notice').evaluate((element) => {
      const effect = element.getAnimations()[0]!.effect as KeyframeEffect
      return { duration: effect.getTiming().duration, from: effect.getKeyframes()[0]! }
    })
    expect(animation.duration).toBe(180)
    expect(animation.from.opacity).toBe('0')
    expect(animation.from.transform).toBe('translateY(16px)')
  })

  test('the selected tab indicator slides between tabs and lands on the chosen tab', async ({ page }) => {
    const indicator = page.locator('.ds-tabs__indicator')
    const boxOf = async (locator: ReturnType<Page['locator']>) => (await locator.boundingBox())!
    const first = await boxOf(page.getByRole('tab', { name: 'One' }))
    const initial = await boxOf(indicator)
    expect(Math.abs(initial.x - first.x)).toBeLessThan(1)
    expect(Math.abs(initial.width - first.width)).toBeLessThan(1)
    expect(await indicator.evaluate((element) => element.getAnimations().length)).toBe(0)

    await page.getByRole('tab', { name: 'A much longer third tab' }).click()
    const running = await indicator.evaluate((element) =>
      element.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty).sort()
    )
    expect(running).toEqual(['transform', 'width'])
    await expect.poll(async () => (await boxOf(indicator)).x).toBeCloseTo((await boxOf(page.getByRole('tab', { name: 'A much longer third tab' }))).x, 0)
    const third = await boxOf(page.getByRole('tab', { name: 'A much longer third tab' }))
    const landed = await boxOf(indicator)
    expect(Math.abs(landed.width - third.width)).toBeLessThan(1)
  })

  test('a resize moves the indicator without sliding', async ({ page }) => {
    await page.getByRole('tab', { name: 'Two' }).click()
    await expect.poll(() => page.locator('.ds-tabs__indicator').evaluate((element) => element.getAnimations().length)).toBe(0)
    const result = await page.evaluate(async () => {
      const tabs = document.querySelector<HTMLElement>('.ds-tabs')!
      tabs.style.width = '300px'
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const indicator = document.querySelector('.ds-tabs__indicator')!
      const tab = document.querySelector('.ds-tab[aria-selected="true"]')!
      return {
        offset: Math.abs(indicator.getBoundingClientRect().x - tab.getBoundingClientRect().x),
        animations: indicator.getAnimations().length
      }
    })
    expect(result.offset).toBeLessThan(1)
    expect(result.animations).toBe(0)
  })

  test('the section height animates on collapse and expand, and the chevron rotates', async ({ page }) => {
    const body = page.locator('.ds-section__body')
    const fullHeight = (await body.boundingBox())!.height
    expect(fullHeight).toBeGreaterThan(20)
    expect(await readStyle(page, '.ds-section__chevron', 'transform')).toBe('matrix(0, 1, -1, 0, 0, 0)')

    await page.getByRole('button', { name: 'Pinned' }).click()
    const running = await body.evaluate((element) =>
      element.getAnimations().map((animation) => (animation as CSSTransition).transitionProperty).sort()
    )
    expect(running).toEqual(['grid-template-rows', 'visibility'])
    await expect.poll(async () => (await body.boundingBox())!.height).toBe(0)
    expect(await readStyle(page, '.ds-section__chevron', 'transform')).toBe('none')
    expect(await readStyle(page, '.ds-section__body', 'visibility')).toBe('hidden')

    await page.getByRole('button', { name: 'Pinned' }).click()
    await expect.poll(async () => (await body.boundingBox())!.height).toBe(fullHeight)
    expect(await readStyle(page, '.ds-section__body', 'visibility')).toBe('visible')
  })

  test('collapsed content leaves the accessibility tree at once, before the height finishes', async ({ page }) => {
    await page.getByRole('button', { name: 'Pinned' }).click()
    const isInert = await page.locator('.ds-section__body').evaluate((element) => ({
      inert: (element as HTMLElement).inert,
      stillAnimating: element.getAnimations().length > 0
    }))
    expect(isInert).toEqual({ inert: true, stillAnimating: true })
    const client = await page.context().newCDPSession(page)
    const { nodes } = (await client.send('Accessibility.getFullAXTree')) as {
      nodes: { ignored?: boolean; name?: { value?: string } }[]
    }
    expect(nodes.filter((node) => !node.ignored && /Qwen4|Unpin/.test(node.name?.value ?? ''))).toEqual([])
  })
})

test.describe('with prefers-reduced-motion: reduce', () => {
  test.use({ reducedMotion: 'reduce' })

  test.beforeEach(async ({ page }) => {
    await openHarness(page)
    await mountEverything(page)
  })

  test('the duration tokens are zero', async ({ page }) => {
    const tokens = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement)
      return ['--ds-duration-fast', '--ds-duration-base'].map((name) => style.getPropertyValue(name).trim())
    })
    expect(tokens).toEqual(['0s', '0s'])
  })

  test('no component has a running or pending duration', async ({ page }) => {
    await page.getByRole('button', { name: 'Open' }).click()
    await page.evaluate(() => window.ds.showNotice({ text: 'Saved' }))
    const durations = await page.evaluate(() => {
      const nonZero: string[] = []
      const dialog = document.querySelector('dialog')
      const targets: [Element, string | null][] = [
        ...[...document.querySelectorAll('.ds-root *')].map((element): [Element, string | null] => [element, null]),
        ...[...document.querySelectorAll('dialog, dialog *')].map((element): [Element, string | null] => [element, null]),
        [dialog!, '::backdrop']
      ]
      for (const [element, pseudo] of targets) {
        const style = getComputedStyle(element, pseudo)
        const label = `${element.tagName.toLowerCase()}.${element.className}${pseudo ?? ''}`
        for (const property of ['transition-duration', 'animation-duration']) {
          for (const part of style.getPropertyValue(property).split(',')) {
            if (part.trim() !== '0s') nonZero.push(`${label} ${property} ${part.trim()}`)
          }
        }
      }
      return nonZero
    })
    expect(durations).toEqual([])
  })

  test('the scrim, dialog and notice start no animation', async ({ page }) => {
    await page.getByRole('button', { name: 'Open' }).click()
    await page.evaluate(() => window.ds.showNotice({ text: 'Saved' }))
    const running = await page.evaluate(() =>
      document.getAnimations().filter((animation) => animation.effect?.getComputedTiming().activeDuration !== 0).length
    )
    expect(running).toBe(0)
    await page.keyboard.press('Escape')
    await expect(page.locator('dialog')).toHaveCount(0)
  })

  test('the tab indicator and the section change state in the same frame', async ({ page }) => {
    await page.getByRole('tab', { name: 'A much longer third tab' }).click()
    const moved = await page.evaluate(() => {
      const indicator = document.querySelector('.ds-tabs__indicator')!.getBoundingClientRect()
      const tab = document.querySelector('.ds-tab[aria-selected="true"]')!.getBoundingClientRect()
      return { dx: Math.abs(indicator.x - tab.x), dw: Math.abs(indicator.width - tab.width), animations: document.getAnimations().length }
    })
    expect(moved.dx).toBeLessThan(1)
    expect(moved.dw).toBeLessThan(1)
    expect(moved.animations).toBe(0)

    await page.getByRole('button', { name: 'Pinned' }).click()
    const collapsed = await page.evaluate(() => ({
      height: document.querySelector('.ds-section__body')!.getBoundingClientRect().height,
      visibility: getComputedStyle(document.querySelector('.ds-section__body')!).visibility,
      chevron: getComputedStyle(document.querySelector('.ds-section__chevron')!).transform,
      animations: document.getAnimations().length
    }))
    expect(collapsed).toEqual({ height: 0, visibility: 'hidden', chevron: 'none', animations: 0 })
  })

  test('the tooltip delay is a delay, not motion, and stays', async ({ page }) => {
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ds-tooltip-delay').trim())).toBe('400ms')
  })
})

test('every duration in the component styles comes from a motion token', () => {
  const css = readFileSync(resolve(repositoryRoot, 'src/components.css'), 'utf8')
  const literals = [...css.matchAll(/^\s*(transition|animation)[\w-]*:([^;]*);/gms)]
    .map((match) => match[0].trim())
    .filter((declaration) => /(?<![\w-])\d*\.?\d+m?s\b/.test(declaration) && !/transition-delay:\s*0s/.test(declaration))
  expect(literals).toEqual([])
})
