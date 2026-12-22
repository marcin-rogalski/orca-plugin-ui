import { createButton, createIconButton } from './button'
import { createElementWithClass } from './dom'

export type NoticeHandle = {
  element: HTMLElement
  dismiss(): void
}

export type NoticeOptions = {
  text: string
  tone?: 'info' | 'danger'
  action?: { label: string; onClick: (notice: NoticeHandle) => void }
  /** Adds a close icon button; the text is its label and tooltip. */
  dismissLabel?: string
  /** Dismisses itself after this many milliseconds. */
  timeoutMs?: number
}

export function createNotice(options: NoticeOptions): NoticeHandle {
  const tone = options.tone ?? 'info'
  const element = createElementWithClass(
    'div',
    tone === 'danger' ? 'ds-raised ds-notice ds-notice--danger' : 'ds-raised ds-notice',
    { role: tone === 'danger' ? 'alert' : 'status' }
  )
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
    element.append(
      createIconButton({ label: options.dismissLabel, icon: 'close', onClick: handle.dismiss, tooltip: { align: 'end' } })
    )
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
