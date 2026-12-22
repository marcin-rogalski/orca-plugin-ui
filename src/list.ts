import { createElementWithClass } from './dom'

export type ListHeadOptions = {
  title: string
  /** Quiet text to the right of the title. */
  meta?: string
  actions?: HTMLElement[]
}

export function createListHead(options: ListHeadOptions): HTMLDivElement {
  const head = createElementWithClass('div', 'ds-list-head')
  const title = createElementWithClass('h2', 'ds-list-head__title')
  title.textContent = options.title
  head.append(title)
  if (options.meta) head.append(createMeta({ text: options.meta }))
  if (options.actions) head.append(...options.actions)
  return head
}

export type ListGroupLabelOptions = {
  text: string
}

export function createListGroupLabel(options: ListGroupLabelOptions): HTMLHeadingElement {
  const label = createElementWithClass('h3', 'ds-list-group-label')
  label.textContent = options.text
  return label
}

export type ListOptions = {
  rows: HTMLElement[]
}

export function createList(options: ListOptions): HTMLDivElement {
  const list = createElementWithClass('div', 'ds-list', { role: 'list' })
  list.append(...options.rows)
  return list
}

export type ListRowOptions = {
  title: string
  /** A second line, which makes the row two lines tall. */
  subtitle?: string
  /** Sits before the title, such as a StatusIcon. */
  leading?: Node
  /** Shown on the right; covered by the actions while the row is hovered or focused. */
  info?: Node[]
  /** Icon buttons, invisible until the row is hovered or holds keyboard focus. */
  actions?: HTMLElement[]
}

export function createListRow(options: ListRowOptions): HTMLDivElement {
  const row = createElementWithClass(
    'div',
    options.subtitle ? 'ds-list-row ds-list-row--two-line' : 'ds-list-row',
    { role: 'listitem' }
  )
  const text = createElementWithClass('div', 'ds-list-row__text')
  const title = createElementWithClass('span', 'ds-list-row__title ds-ellipsis')
  title.textContent = options.title
  text.append(title)
  if (options.subtitle) {
    const subtitle = createElementWithClass('span', 'ds-meta ds-ellipsis')
    subtitle.textContent = options.subtitle
    text.append(subtitle)
  }
  if (options.leading) row.append(options.leading)
  row.append(text)
  if (options.info && options.info.length > 0) {
    const info = createElementWithClass('div', 'ds-list-row__info')
    info.append(...options.info)
    row.append(info)
  }
  if (options.actions && options.actions.length > 0) {
    const actions = createElementWithClass('div', 'ds-list-row__actions', { role: 'group', 'aria-label': options.title })
    actions.append(...options.actions)
    row.append(actions)
  }
  return row
}

export type MetaOptions = {
  text: string
}

export function createMeta(options: MetaOptions): HTMLSpanElement {
  const meta = createElementWithClass('span', 'ds-meta')
  meta.textContent = options.text
  return meta
}
