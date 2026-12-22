import { createElementWithClass } from './dom'
import { createIcon, type IconName } from './icons'
import { attachTooltip, type TooltipOptions } from './tooltip'

export type ButtonOptions = {
  label: string
  variant?: 'default' | 'primary'
  type?: 'button' | 'submit'
  isDisabled?: boolean
  onClick?: (event: MouseEvent) => void
}

export function createButton(options: ButtonOptions): HTMLButtonElement {
  const variant = options.variant ?? 'default'
  const button = createElementWithClass('button', variant === 'primary' ? 'ds-button ds-button--primary' : 'ds-button')
  button.type = options.type ?? 'button'
  button.textContent = options.label
  button.disabled = options.isDisabled ?? false
  if (options.onClick) button.addEventListener('click', options.onClick)
  return button
}

export type IconButtonOptions = {
  /** Accessible name and tooltip text. */
  label: string
  icon: IconName | SVGElement
  variant?: 'default' | 'danger'
  /** Set for a toggle; leave out for a plain action. */
  isPressed?: boolean
  isDisabled?: boolean
  /** Why the action cannot run now. The button looks disabled and ignores clicks, but still shows this as its tooltip. */
  unavailableReason?: string
  tooltip?: TooltipOptions
  onClick?: (event: MouseEvent) => void
}

export function createIconButton(options: IconButtonOptions): HTMLButtonElement {
  const variant = options.variant ?? 'default'
  const button = createElementWithClass(
    'button',
    variant === 'danger' ? 'ds-icon-button ds-icon-button--danger' : 'ds-icon-button',
    { 'aria-label': options.label }
  )
  button.type = 'button'
  button.disabled = options.isDisabled ?? false
  if (options.isPressed !== undefined) button.setAttribute('aria-pressed', String(options.isPressed))
  button.append(typeof options.icon === 'string' ? createIcon(options.icon) : options.icon)
  const unavailableReason = options.unavailableReason
  if (unavailableReason) {
    button.setAttribute('aria-disabled', 'true')
    button.setAttribute('aria-description', unavailableReason)
  }
  attachTooltip(button, unavailableReason ?? options.label, unavailableReason ? { isMultiline: true, ...options.tooltip } : options.tooltip)
  const onClick = options.onClick
  if (onClick) button.addEventListener('click', (event) => (unavailableReason ? undefined : onClick(event)))
  return button
}
