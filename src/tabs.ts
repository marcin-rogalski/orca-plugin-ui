import { createElementWithClass } from './dom'

export type TabItem = {
  id: string
  label: string
  isDisabled?: boolean
}

export type TabsOptions = {
  items: TabItem[]
  value: string
  /** Names the group for assistive technology. */
  label: string
  /** `radiogroup` for a choice inside a form, `tabs` when the selection switches a view. */
  semantics?: 'tabs' | 'radiogroup'
  onChange?: (id: string) => void
}

export type TabsHandle = {
  element: HTMLDivElement
  getValue(): string
  setValue(id: string): void
}

export function createTabs(options: TabsOptions): TabsHandle {
  const isRadio = options.semantics === 'radiogroup'
  const selectedAttribute = isRadio ? 'aria-checked' : 'aria-selected'
  const element = createElementWithClass('div', 'ds-tabs', {
    role: isRadio ? 'radiogroup' : 'tablist',
    'aria-label': options.label
  })
  const indicator = createElementWithClass('span', 'ds-tabs__indicator', { 'aria-hidden': 'true' })
  let value = options.value

  const tabs = options.items.map((item) => {
    const tab = createElementWithClass('button', 'ds-tab', { role: isRadio ? 'radio' : 'tab', 'data-id': item.id })
    tab.type = 'button'
    tab.textContent = item.label
    tab.disabled = item.isDisabled ?? false
    return tab
  })

  const render = () => {
    for (const tab of tabs) {
      const isSelected = tab.dataset.id === value
      tab.setAttribute(selectedAttribute, String(isSelected))
      tab.tabIndex = isSelected ? 0 : -1
    }
  }

  const placeIndicator = () => {
    const selected = tabs.find((tab) => tab.dataset.id === value)
    element.style.setProperty('--ds-tab-x', `${selected?.offsetLeft ?? 0}px`)
    element.style.setProperty('--ds-tab-width', `${selected?.offsetWidth ?? 0}px`)
  }

  const select = (id: string, shouldFocus: boolean) => {
    const tab = tabs.find((candidate) => candidate.dataset.id === id)
    if (!tab || tab.disabled) return
    const hasChanged = id !== value
    value = id
    render()
    if (hasChanged) element.setAttribute('data-animate', '')
    placeIndicator()
    if (shouldFocus) tab.focus()
    if (hasChanged) options.onChange?.(id)
  }

  const moveSelection = (step: 1 | -1) => {
    const enabled = tabs.filter((tab) => !tab.disabled)
    const currentIndex = enabled.findIndex((tab) => tab.dataset.id === value)
    const next = enabled[(currentIndex + step + enabled.length) % enabled.length]
    if (next) select(next.dataset.id as string, true)
  }

  element.addEventListener('keydown', (event) => {
    const enabled = tabs.filter((tab) => !tab.disabled)
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        moveSelection(1)
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        moveSelection(-1)
        break
      case 'Home':
        if (enabled[0]) select(enabled[0].dataset.id as string, true)
        break
      case 'End':
        if (enabled.length > 0) select(enabled[enabled.length - 1]!.dataset.id as string, true)
        break
      default:
        return
    }
    event.preventDefault()
  })
  for (const tab of tabs) tab.addEventListener('click', () => select(tab.dataset.id as string, false))

  // A resize or first layout moves the indicator without a slide; only a selection change slides.
  new ResizeObserver(() => {
    element.removeAttribute('data-animate')
    placeIndicator()
  }).observe(element)

  render()
  placeIndicator()
  element.append(indicator, ...tabs)
  return {
    element,
    getValue: () => value,
    setValue: (id) => select(id, false)
  }
}
