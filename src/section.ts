import { createElementWithClass, createUniqueId } from './dom'
import { createIcon } from './icons'

export type SectionOptions = {
  title: string
  /** Quiet text after the title, such as a count. */
  meta?: string
  /** Icon buttons at the right edge of the header. */
  actions?: HTMLElement[]
  content: HTMLElement[]
  /** The state on first render; defaults to expanded. */
  isExpanded?: boolean
  /** Called after every change, so a plugin can persist the state. */
  onToggle?: (isExpanded: boolean) => void
}

export type SectionHandle = {
  element: HTMLElement
  toggleButton: HTMLButtonElement
  isExpanded(): boolean
  setExpanded(isExpanded: boolean): void
}

export function createSection(options: SectionOptions): SectionHandle {
  const element = createElementWithClass('section', 'ds-section')
  const contentId = createUniqueId('ds-section-content')

  const header = createElementWithClass('div', 'ds-section__header')
  const heading = createElementWithClass('h2', 'ds-section__heading')
  const toggleButton = createElementWithClass('button', 'ds-section__toggle', { 'aria-controls': contentId })
  toggleButton.type = 'button'
  const chevron = createElementWithClass('span', 'ds-section__chevron')
  chevron.append(createIcon('chevron-right'))
  const title = createElementWithClass('span', 'ds-section__title')
  title.textContent = options.title
  toggleButton.append(chevron, title)
  if (options.meta) {
    const meta = createElementWithClass('span', 'ds-meta')
    meta.textContent = options.meta
    toggleButton.append(meta)
  }
  heading.append(toggleButton)
  header.append(heading)
  if (options.actions && options.actions.length > 0) {
    const actions = createElementWithClass('div', 'ds-section__actions')
    actions.append(...options.actions)
    header.append(actions)
  }

  const body = createElementWithClass('div', 'ds-section__body', { id: contentId })
  const content = createElementWithClass('div', 'ds-section__content')
  content.append(...options.content)
  body.append(content)
  element.append(header, body)

  let isExpanded = options.isExpanded ?? true
  let settleCount = 0

  // Clipping is needed only while the height animates; settled content must not clip tooltips.
  const settleAfterAnimation = () => {
    settleCount += 1
    const current = settleCount
    const settle = () => {
      if (current === settleCount) element.removeAttribute('data-animating')
    }
    const running = body.getAnimations()
    if (running.length === 0) settle()
    else void Promise.allSettled(running.map((animation) => animation.finished)).then(settle)
  }

  const render = () => {
    toggleButton.setAttribute('aria-expanded', String(isExpanded))
    element.toggleAttribute('data-expanded', isExpanded)
    body.inert = !isExpanded
  }

  const setExpanded = (next: boolean) => {
    if (next === isExpanded) return
    isExpanded = next
    element.setAttribute('data-animating', '')
    render()
    settleAfterAnimation()
    options.onToggle?.(isExpanded)
  }

  toggleButton.addEventListener('click', () => setExpanded(!isExpanded))
  render()
  return { element, toggleButton, isExpanded: () => isExpanded, setExpanded }
}
