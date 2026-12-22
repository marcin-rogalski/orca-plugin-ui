import { createButton } from './button'
import { createElementWithClass, createUniqueId } from './dom'

export type DialogOptions = {
  title: string
  description?: string
  content: HTMLElement[]
  /** The outer-corner action; also what Enter in a field submits. */
  primary: { label: string; onClick: () => void }
  /** Left of the primary action; closes the dialog after its handler. */
  secondary: { label: string; onClick?: () => void }
  /** Extra controls at the left edge, such as a check button. */
  start?: HTMLElement[]
  /** Receives focus on open; defaults to the first field in the content. */
  initialFocus?: HTMLElement
  onClose?: () => void
  /** Where the dialog mounts while open; defaults to `document.body`. */
  container?: HTMLElement
}

export type DialogHandle = {
  element: HTMLDialogElement
  primaryButton: HTMLButtonElement
  secondaryButton: HTMLButtonElement
  open(): void
  close(): void
}

const FOCUSABLE_SELECTOR = [
  'button:not(:disabled)',
  'input:not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

function listFocusableElements(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (element) => element.getClientRects().length > 0
  )
}

export function createDialog(options: DialogOptions): DialogHandle {
  const element = createElementWithClass('dialog', 'ds-raised ds-dialog')
  const titleId = createUniqueId('ds-dialog-title')
  element.setAttribute('aria-labelledby', titleId)

  const form = createElementWithClass('form', 'ds-dialog__form')
  form.noValidate = true
  const title = createElementWithClass('h2', 'ds-title', { id: titleId })
  title.textContent = options.title
  form.append(title)
  if (options.description) {
    const description = createElementWithClass('p', 'ds-meta ds-dialog__description', {
      id: createUniqueId('ds-dialog-description')
    })
    description.textContent = options.description
    element.setAttribute('aria-describedby', description.id)
    form.append(description)
  }
  form.append(...options.content)

  const secondaryButton = createButton({
    label: options.secondary.label,
    onClick: () => {
      options.secondary.onClick?.()
      handle.close()
    }
  })
  const primaryButton = createButton({ label: options.primary.label, variant: 'primary', type: 'submit' })
  const footer = createElementWithClass('div', 'ds-dialog__footer')
  if (options.start && options.start.length > 0) {
    const start = createElementWithClass('div', 'ds-dialog__footer-start')
    start.append(...options.start)
    footer.append(start)
  }
  footer.append(secondaryButton, primaryButton)
  form.append(footer)
  element.append(form)

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    options.primary.onClick()
  })

  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return
    const focusable = listFocusableElements(element)
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (!first || !last) return
    const active = document.activeElement
    if (event.shiftKey && (active === first || active === element)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && active === last) {
      event.preventDefault()
      first.focus()
    }
  })

  let opener: Element | null = null
  element.addEventListener('close', () => {
    element.remove()
    if (opener instanceof HTMLElement) opener.focus()
    opener = null
    options.onClose?.()
  })

  const handle: DialogHandle = {
    element,
    primaryButton,
    secondaryButton,
    open: () => {
      if (element.open) return
      opener = document.activeElement
      const container = options.container ?? document.body
      container.append(element)
      element.showModal()
      const target =
        options.initialFocus ??
        element.querySelector<HTMLElement>('[autofocus]') ??
        element.querySelector<HTMLElement>('input:not(:disabled), textarea:not(:disabled), select:not(:disabled)')
      target?.focus()
    },
    close: () => {
      if (element.open) element.close()
    }
  }
  return handle
}
