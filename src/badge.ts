import { createElementWithClass } from './dom'

export function createBadge(text: string): HTMLSpanElement {
  const badge = createElementWithClass('span', 'ds-badge')
  badge.textContent = text
  return badge
}

export type StatusOptions = {
  state: 'ok' | 'down'
  /** The text carries the meaning; the dot and colour only reinforce it. */
  text: string
}

export function createStatus(options: StatusOptions): HTMLSpanElement {
  const status = createElementWithClass('span', 'ds-status', { 'data-state': options.state })
  status.textContent = options.text
  return status
}
