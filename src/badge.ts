import { createElementWithClass } from './dom'

export type BadgeOptions = {
  text: string
}

export function createBadge(options: BadgeOptions): HTMLSpanElement {
  const badge = createElementWithClass('span', 'ds-badge')
  badge.textContent = options.text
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
