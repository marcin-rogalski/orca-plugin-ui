import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, repositoryRoot, test } from './fixtures.ts'

const readSource = (name: string) => readFileSync(resolve(repositoryRoot, 'src', name), 'utf8')
const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

const tokens = withoutComments(readSource('tokens.css'))
const components = withoutComments(readSource('components.css'))

test('every token is read somewhere', () => {
  const defined = new Set([...tokens.matchAll(/^\s*(--ds-[\w-]+):/gm)].map((match) => match[1]!))
  const sources = [
    tokens,
    components,
    ...readdirSync(resolve(repositoryRoot, 'src'))
      .filter((name) => name.endsWith('.ts'))
      .map(readSource)
  ].join('\n')
  const unused = [...defined].filter((name) => !sources.includes(`var(${name}`))
  expect(unused).toEqual([])
})

test('components read only --ds-* custom properties and token-backed values', () => {
  const declarations = [...components.matchAll(/^\s*([a-z-]+):\s*([^;{}]+);/gm)].map((match) => ({
    property: match[1]!,
    value: match[2]!.trim()
  }))
  const stray = declarations
    .filter(({ property, value }) => {
      if (property.startsWith('--')) return false
      const withoutTokens = value.replace(/var\(--[\w-]+\)/g, '')
      if (/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab)\(/i.test(withoutTokens)) return true
      if (/(?<![\w.-])\d*\.?\d+(?:px|rem|em|ms)\b/.test(withoutTokens)) return true
      if (/(?<![\w.-])\d*\.?\d+s\b/.test(withoutTokens) && !/^transition-delay$/.test(property)) return true
      if (['z-index', 'font-weight', 'opacity', 'border-radius', 'font-size'].includes(property)) {
        return !/^(?:var\(--[\w-]+\)|inherit|0|1)$/.test(value)
      }
      return false
    })
    .map(({ property, value }) => `${property}: ${value}`)
  expect(stray).toEqual([])
})
