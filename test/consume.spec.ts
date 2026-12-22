import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { expect, repositoryRoot, test } from './fixtures.ts'
import { orcaPanelContentSecurityPolicy } from './orca-csp.ts'

test.describe.configure({ mode: 'serial' })

const pluginRoot = resolve(repositoryRoot, 'examples/panel-plugin')
const linkedPackage = resolve(pluginRoot, 'node_modules/orca-plugin-ui')

test.beforeAll(() => {
  rmSync(resolve(pluginRoot, 'panel/dist'), { recursive: true, force: true })
  rmSync(linkedPackage, { force: true })
  mkdirSync(resolve(pluginRoot, 'node_modules'), { recursive: true })
  // npm install of "file:../.." makes the same link.
  symlinkSync(repositoryRoot, linkedPackage, 'dir')
  execFileSync('node', ['build.mjs'], { cwd: pluginRoot, stdio: 'pipe' })
})

test('a plugin bundles the design system into its own panel files with no bare imports left', () => {
  const script = readFileSync(resolve(pluginRoot, 'panel/dist/main.js'), 'utf8')
  const style = readFileSync(resolve(pluginRoot, 'panel/dist/main.css'), 'utf8')
  expect(script).not.toMatch(/\b(?:import|require)\s*\(?\s*["']orca-plugin-ui/)
  expect(script).not.toMatch(/\bfrom\s*["'][^./]/)
  expect(style).toContain('--ds-color-background')
  expect(style).toContain('.ds-list-row')
  expect(existsSync(resolve(pluginRoot, 'panel/dist/main.js'))).toBe(true)
})

test('the built panel runs under Orca\'s policy, served from its own origin', async ({ page }) => {
  const violations: string[] = []
  await page.route('https://plugin.test/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    const file = resolve(pluginRoot, `panel${path === '/' ? '/index.html' : path}`)
    const contentTypes: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }
    await route.fulfill({
      body: readFileSync(file),
      headers: {
        'content-type': contentTypes[extname(file)] ?? 'text/plain',
        'content-security-policy': orcaPanelContentSecurityPolicy
      }
    })
  })
  page.on('console', (message) => {
    if (/Content Security Policy/.test(message.text())) violations.push(message.text())
  })
  await page.goto('https://plugin.test/')
  await page.evaluate(() => {
    const root = document.documentElement
    root.className = 'dark'
    root.style.setProperty('--orca-background', '#1e1e1e')
  })
  await expect(page.getByRole('tab', { name: 'Models' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('status')).toHaveText('Built from orca-plugin-ui.')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(30, 30, 30)')
  await page.getByRole('listitem').hover()
  await expect(page.getByRole('button', { name: 'Unpin' })).toBeVisible()
  expect(violations).toEqual([])
})
