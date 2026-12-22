import { createButton, createIconButton } from './button'
import { createElementWithClass } from './dom'

export type NoticeHandle = {
  element: HTMLElement
  dismiss(): void
}

export type NoticeOptions = {
  text: string
  variant?: 'default' | 'danger'
  action?: { label: string; onClick: (notice: NoticeHandle) => void }
  /** Adds a close icon button; the text is its label and tooltip. */
  dismissLabel?: string
  /** Dismisses itself after this many milliseconds. */
  timeoutMs?: number
}

export function createNotice(options: NoticeOptions): NoticeHandle {
  const variant = options.variant ?? 'default'
  const element = createElementWithClass('div', 'ds-raised ds-notice', {
    role: variant === 'danger' ? 'alert' : 'status',
    'data-variant': variant
  })
  const text = createElementWithClass('span', 'ds-notice__text')
  text.textContent = options.text
  element.append(text)

  let timer: ReturnType<typeof setTimeout> | undefined
  const handle: NoticeHandle = {
    element,
    dismiss: () => {
      clearTimeout(timer)
      element.remove()
    }
  }
  const { action } = options
  if (action) element.append(createButton({ label: action.label, onClick: () => action.onClick(handle) }))
  if (options.dismissLabel) {
    element.append(createIconButton({ label: options.dismissLabel, icon: 'close', onClick: handle.dismiss }))
  }
  if (options.timeoutMs !== undefined) timer = setTimeout(handle.dismiss, options.timeoutMs)
  return handle
}

/** Mounts one notice floating over the bottom of the frame, replacing any earlier one. */
export function showNotice(options: NoticeOptions, parent: HTMLElement = document.body): NoticeHandle {
  for (const earlier of parent.querySelectorAll(':scope > .ds-notice')) earlier.remove()
  const notice = createNotice(options)
  parent.append(notice.element)
  return notice
}
