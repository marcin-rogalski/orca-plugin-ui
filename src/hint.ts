import { createElementWithClass } from './dom'
import { createIcon } from './icons'

export type HintOptions = {
  text: string
}

/** A muted note that explains something nearby. It carries no action. */
export function createHint(options: HintOptions): HTMLElement {
  const element = createElementWithClass('div', 'ds-hint', { role: 'note' })
  const icon = createElementWithClass('span', 'ds-hint__icon')
  icon.append(createIcon('info'))
  const text = createElementWithClass('span', 'ds-hint__text')
  text.textContent = options.text
  element.append(icon, text)
  return element
}
