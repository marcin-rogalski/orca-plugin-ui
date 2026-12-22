import { createElementWithClass } from './dom'
import { createIcon, type IconName } from './icons'
import { attachTooltip, type TooltipOptions } from './tooltip'

export type ControlSize = 'sm' | 'md'
export type ControlVariant = 'default' | 'primary' | 'danger'

type ControlOptions = {
  size?: ControlSize
  variant?: ControlVariant
  isDisabled?: boolean
  /** Set for a toggle; leave out for a plain action. */
  isPressed?: boolean
  /** Why the action cannot run now. The button looks disabled and ignores clicks, but still shows this as its tooltip. */
  unavailableReason?: string
  tooltip?: TooltipOptions
  onClick?: (event: MouseEvent) => void
}

function configureControl(
  button: HTMLButtonElement,
  options: ControlOptions,
  tooltipText: string | undefined
): HTMLButtonElement {
  button.type = 'button'
  button.setAttribute('data-size', options.size ?? 'md')
  button.setAttribute('data-variant', options.variant ?? 'default')
  button.disabled = options.isDisabled ?? false
  if (options.isPressed !== undefined) button.setAttribute('aria-pressed', String(options.isPressed))
  const { unavailableReason, onClick } = options
  if (unavailableReason) {
    button.setAttribute('aria-disabled', 'true')
    button.setAttribute('aria-description', unavailableReason)
  }
  const text = unavailableReason ?? tooltipText
  if (text) attachTooltip(button, text, unavailableReason ? { isMultiline: true, ...options.tooltip } : options.tooltip)
  if (onClick) button.addEventListener('click', (event) => (unavailableReason ? undefined : onClick(event)))
  return button
}

export type ButtonOptions = ControlOptions & {
  label: string
  type?: 'button' | 'submit'
}

export function createButton(options: ButtonOptions): HTMLButtonElement {
  const button = createElementWithClass('button', 'ds-button')
  button.textContent = options.label
  configureControl(button, options, undefined)
  if (options.type) button.type = options.type
  return button
}

export type IconButtonOptions = ControlOptions & {
  /** Accessible name and tooltip text. */
  label: string
  icon: IconName | SVGElement
}

export function createIconButton(options: IconButtonOptions): HTMLButtonElement {
  const button = createElementWithClass('button', 'ds-button ds-button--icon', { 'aria-label': options.label })
  button.append(typeof options.icon === 'string' ? createIcon(options.icon) : options.icon)
  return configureControl(button, options, options.label)
}
