import { test as base, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

export const repositoryRoot = resolve(import.meta.dirname, '..')

export function fileUrl(relativePath: string, search = ''): string {
  return pathToFileURL(resolve(repositoryRoot, relativePath)).href + search
}

/** Fails any test that tries to reach a host other than the local files, and records console errors. */
export const test = base.extend<{ page: import('@playwright/test').Page }>({
  page: async ({ page }, use) => {
    const blockedRequests: string[] = []
    const consoleErrors: string[] = []
    await page.route(/^https?:/, (route) => {
      blockedRequests.push(route.request().url())
      return route.abort()
    })
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => consoleErrors.push(String(error)))
    await use(page)
    expect(blockedRequests, 'requests that would have reached the network').toEqual([])
    expect(consoleErrors, 'console errors and warnings').toEqual([])
  }
})

export { expect }

export async function openHarness(page: import('@playwright/test').Page, theme: 'dark' | 'light' = 'dark') {
  await page.goto(fileUrl('test/harness.html', `?theme=${theme}`))
  await page.waitForFunction(() => 'ds' in window)
}
