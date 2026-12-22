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

  const select = (id: string, shouldFocus: boolean) => {
    const tab = tabs.find((candidate) => candidate.dataset.id === id)
    if (!tab || tab.disabled) return
    const hasChanged = id !== value
    value = id
    render()
    if (shouldFocus) tab.focus()
    if (hasChanged) options.onChange?.(id)
  }

  const listEnabledTabs = () => tabs.filter((tab) => !tab.disabled)

  const selectTab = (tab: HTMLButtonElement | undefined) => {
    if (tab) select(tab.dataset.id as string, true)
  }

  const moveSelection = (step: 1 | -1) => {
    const enabled = listEnabledTabs()
    const currentIndex = enabled.findIndex((tab) => tab.dataset.id === value)
    selectTab(enabled[(currentIndex + step + enabled.length) % enabled.length])
  }

  element.addEventListener('keydown', (event) => {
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
        selectTab(listEnabledTabs()[0])
        break
      case 'End':
        selectTab(listEnabledTabs().at(-1))
        break
      default:
        return
    }
    event.preventDefault()
  })
  for (const tab of tabs) tab.addEventListener('click', () => select(tab.dataset.id as string, false))

  render()
  element.append(...tabs)
  return {
    element,
    getValue: () => value,
    setValue: (id) => select(id, false)
  }
}
