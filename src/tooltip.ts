import { createElementWithClass } from './dom'

export type TooltipOptions = {
  placement?: 'top' | 'bottom'
  align?: 'start' | 'center' | 'end'
  /** Wraps long text inside a capped width instead of keeping one line. */
  isMultiline?: boolean
}

let isEscapeListenerInstalled = false

function installEscapeDismissal(): void {
  if (isEscapeListenerInstalled) return
  isEscapeListenerInstalled = true
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    for (const host of document.querySelectorAll<HTMLElement>('[data-tooltip-host]')) {
      if (host.matches(':hover, :focus-visible')) host.setAttribute('data-tooltip-dismissed', '')
    }
  })
}

/**
 * Adds a visual tooltip to a control. The control must carry its own accessible name:
 * the tooltip is hidden from assistive technology so the name is not read twice.
 */
export function attachTooltip(host: HTMLElement, text: string, options: TooltipOptions = {}): HTMLElement {
  installEscapeDismissal()
  const tooltip = createElementWithClass('span', 'ds-tooltip', {
    role: 'tooltip',
    'aria-hidden': 'true',
    'data-placement': options.placement ?? 'top',
    'data-align': options.align ?? 'end'
  })
  if (options.isMultiline) tooltip.setAttribute('data-multiline', '')
  tooltip.textContent = text
  host.setAttribute('data-tooltip-host', '')
  host.append(tooltip)
  const clearDismissal = () => host.removeAttribute('data-tooltip-dismissed')
  host.addEventListener('pointerleave', clearDismissal)
  host.addEventListener('blur', clearDismissal)
  return tooltip
}
