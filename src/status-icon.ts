import { createElementWithClass } from './dom'
import { createIcon, type IconName } from './icons'
import { attachTooltip } from './tooltip'

export type StatusIconOptions = {
  state: 'ok' | 'down' | 'pending' | 'pinned'
  /** The accessible name and the tooltip: what the state is and, when it failed, what to do. */
  text: string
  /** Which edge of the icon the tooltip lines up with; `end` for an icon at the right edge. Defaults to `start`. */
  tooltipAlign?: 'start' | 'end'
}

const iconByState: Record<StatusIconOptions['state'], IconName> = {
  ok: 'circle-check',
  down: 'circle-alert',
  pending: 'circle-ellipsis',
  pinned: 'circle-pin'
}

/** A state shown as an icon alone. It is focusable so the tooltip also opens from the keyboard. */
export function createStatusIcon(options: StatusIconOptions): HTMLSpanElement {
  const icon = createElementWithClass('span', 'ds-status-icon', {
    role: 'img',
    tabindex: '0',
    'aria-label': options.text,
    'data-state': options.state
  })
  icon.append(createIcon(iconByState[options.state]))
  attachTooltip(icon, options.text, { placement: 'bottom', align: options.tooltipAlign ?? 'start', isMultiline: true })
  return icon
}
