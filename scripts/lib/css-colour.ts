export type Rgba = { r: number; g: number; b: number; a: number }

export type TokenSheet = {
  base: Record<string, string>
  light: Record<string, string>
  raised: Record<string, string>
  section: Record<string, string>
}

export type Surface = 'base' | 'raised' | 'section'

function parseBlocks(css: string): { selector: string; body: string }[] {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '')
  return [...withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
    selector: match[1]!.trim(),
    body: match[2]!
  }))
}

function parseDeclarations(body: string): Record<string, string> {
  const declarations: Record<string, string> = {}
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    declarations[match[1]!] = match[2]!.trim()
  }
  return declarations
}

/** Reads the custom properties of tokens.css: `:root` blocks are the base, `:root.light` overrides it in the light theme, `.ds-raised` and `.ds-section` override it. */
export function parseTokenSheet(css: string): TokenSheet {
  const sheet: TokenSheet = { base: {}, light: {}, raised: {}, section: {} }
  for (const { selector, body } of parseBlocks(css)) {
    const selectors = selector.split(',').map((part) => part.trim())
    if (selectors.includes(':root')) Object.assign(sheet.base, parseDeclarations(body))
    if (selectors.includes(':root.light')) Object.assign(sheet.light, parseDeclarations(body))
    if (selectors.includes('.ds-raised')) Object.assign(sheet.raised, parseDeclarations(body))
    if (selectors.includes('.ds-section')) Object.assign(sheet.section, parseDeclarations(body))
  }
  return sheet
}

function findClosingParenthesis(text: string, openIndex: number): number {
  let depth = 0
  for (let index = openIndex; index < text.length; index += 1) {
    if (text[index] === '(') depth += 1
    if (text[index] === ')') {
      depth -= 1
      if (depth === 0) return index
    }
  }
  throw new Error(`Unbalanced parenthesis in: ${text}`)
}

function splitTopLevel(text: string, separator: string): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === '(') depth += 1
    if (text[index] === ')') depth -= 1
    if (text[index] === separator && depth === 0) {
      parts.push(text.slice(start, index).trim())
      start = index + 1
    }
  }
  parts.push(text.slice(start).trim())
  return parts
}

function substituteVariables(value: string, variables: Record<string, string>): string {
  const start = value.indexOf('var(')
  if (start === -1) return value
  const end = findClosingParenthesis(value, start + 3)
  const [name, ...fallbackParts] = splitTopLevel(value.slice(start + 4, end), ',')
  const fallback = fallbackParts.join(',')
  const resolved = variables[name!] ?? (fallbackParts.length > 0 ? fallback : undefined)
  if (resolved === undefined) throw new Error(`Undefined variable ${name}`)
  return substituteVariables(value.slice(0, start) + resolved + value.slice(end + 1), variables)
}

function parseHex(hex: string): Rgba {
  const digits = hex.slice(1)
  const expanded = digits.length <= 4 ? [...digits].map((digit) => digit + digit).join('') : digits
  const channel = (offset: number) => parseInt(expanded.slice(offset, offset + 2), 16)
  return { r: channel(0), g: channel(2), b: channel(4), a: expanded.length === 8 ? channel(6) / 255 : 1 }
}

function parseFunctionalRgb(expression: string): Rgba {
  const inner = expression.slice(expression.indexOf('(') + 1, expression.lastIndexOf(')'))
  const [channels = '', alpha] = inner.split('/')
  const [r, g, b] = channels.trim().split(/[\s,]+/).map(Number)
  return { r: r!, g: g!, b: b!, a: alpha === undefined ? 1 : Number(alpha.trim()) }
}

function mixInSrgb(first: Rgba, firstWeight: number, second: Rgba, secondWeight: number): Rgba {
  const total = firstWeight + secondWeight
  const firstShare = firstWeight / total
  const secondShare = secondWeight / total
  const alpha = first.a * firstShare + second.a * secondShare
  if (alpha === 0) return { r: 0, g: 0, b: 0, a: 0 }
  const channel = (a: number, b: number) => (a * first.a * firstShare + b * second.a * secondShare) / alpha
  return { r: channel(first.r, second.r), g: channel(first.g, second.g), b: channel(first.b, second.b), a: alpha * Math.min(1, total) }
}

function parseWeightedColour(part: string, variables: Record<string, string>): { colour: Rgba; weight?: number } {
  const match = /^(.*?)\s+(\d+(?:\.\d+)?)%$/.exec(part)
  return match
    ? { colour: parseColour(match[1]!, variables), weight: Number(match[2]) }
    : { colour: parseColour(part, variables) }
}

/** Understands hex, rgb(), `black`, `transparent`, var() and `color-mix(in srgb, ...)`: what the tokens use. */
export function parseColour(expression: string, variables: Record<string, string> = {}): Rgba {
  const value = substituteVariables(expression.trim(), variables)
  if (value.startsWith('#')) return parseHex(value)
  if (value === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
  if (value === 'black') return { r: 0, g: 0, b: 0, a: 1 }
  if (/^rgba?\(/.test(value)) return parseFunctionalRgb(value)
  if (value.startsWith('color-mix(')) {
    const [space, first, second] = splitTopLevel(value.slice(value.indexOf('(') + 1, value.lastIndexOf(')')), ',')
    if (space !== 'in srgb' || !first || !second) throw new Error(`Unsupported color-mix: ${value}`)
    const one = parseWeightedColour(first, variables)
    const two = parseWeightedColour(second, variables)
    const firstWeight = one.weight ?? (two.weight === undefined ? 50 : 100 - two.weight)
    const secondWeight = two.weight ?? 100 - firstWeight
    return mixInSrgb(one.colour, firstWeight, two.colour, secondWeight)
  }
  throw new Error(`Unsupported colour: ${value}`)
}

export function compositeOver(top: Rgba, bottom: Rgba): Rgba {
  const alpha = top.a + bottom.a * (1 - top.a)
  const channel = (a: number, b: number) => (a * top.a + b * bottom.a * (1 - top.a)) / alpha
  return { r: channel(top.r, bottom.r), g: channel(top.g, bottom.g), b: channel(top.b, bottom.b), a: alpha }
}

function calculateLinearChannel(channel: number): number {
  const scaled = channel / 255
  return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
}

export function calculateLuminance(colour: Rgba): number {
  return (
    0.2126 * calculateLinearChannel(colour.r) +
    0.7152 * calculateLinearChannel(colour.g) +
    0.0722 * calculateLinearChannel(colour.b)
  )
}

export function calculateContrastRatio(foreground: Rgba, background: Rgba): number {
  const solidBackground = background.a < 1 ? compositeOver(background, { r: 0, g: 0, b: 0, a: 1 }) : background
  const solidForeground = foreground.a < 1 ? compositeOver(foreground, solidBackground) : foreground
  const [lighter, darker] = [calculateLuminance(solidForeground), calculateLuminance(solidBackground)].sort((a, b) => b - a)
  return (lighter! + 0.05) / (darker! + 0.05)
}

export function toHex(colour: Rgba): string {
  const part = (value: number) => Math.round(value).toString(16).padStart(2, '0')
  return `#${part(colour.r)}${part(colour.g)}${part(colour.b)}`
}

export function resolveToken(
  sheet: TokenSheet,
  themeVariables: Record<string, string>,
  tokenName: string,
  surface: Surface = 'base',
  colourScheme: 'dark' | 'light' = 'dark'
): Rgba {
  const variables = { ...sheet.base, ...(colourScheme === 'light' ? sheet.light : {}), ...(surface === 'base' ? {} : sheet[surface]), ...themeVariables }
  return parseColour(`var(${tokenName})`, variables)
}
