let nextIdNumber = 0

export function createUniqueId(prefix: string): string {
  nextIdNumber += 1
  return `${prefix}-${nextIdNumber}`
}

export function createElementWithClass<K extends keyof HTMLElementTagNameMap>(
  tagName: K,
  className: string,
  attributes: Record<string, string> = {}
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tagName)
  element.className = className
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value)
  }
  return element
}
