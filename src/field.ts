import type { ControlSize } from './button'
import { createElementWithClass, createUniqueId } from './dom'

export type InputOptions = {
  size?: ControlSize
  value?: string
  placeholder?: string
  name?: string
  type?: 'text' | 'url' | 'password' | 'number'
  isDisabled?: boolean
  isInvalid?: boolean
  onInput?: (value: string) => void
}

export function createInput(options: InputOptions = {}): HTMLInputElement {
  const input = createElementWithClass('input', 'ds-input', { 'data-size': options.size ?? 'md' })
  input.type = options.type ?? 'text'
  input.value = options.value ?? ''
  input.disabled = options.isDisabled ?? false
  if (options.placeholder) input.placeholder = options.placeholder
  if (options.name) input.name = options.name
  if (options.isInvalid) input.setAttribute('aria-invalid', 'true')
  if (options.onInput) input.addEventListener('input', () => options.onInput?.(input.value))
  return input
}

export type FieldOptions = {
  label: string
  control: HTMLElement
  hint?: string
  error?: string
}

export function createField(options: FieldOptions): HTMLDivElement {
  const { control } = options
  const field = createElementWithClass('div', 'ds-field')
  const isLabelable = control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement

  const label = createElementWithClass(isLabelable ? 'label' : 'span', 'ds-field__label')
  label.textContent = options.label
  if (isLabelable) {
    control.id ||= createUniqueId('ds-control')
    ;(label as HTMLLabelElement).htmlFor = control.id
  } else {
    label.id = createUniqueId('ds-label')
    control.setAttribute('aria-labelledby', label.id)
    control.removeAttribute('aria-label')
  }
  field.append(label, control)

  const describedBy: string[] = []
  for (const [text, className] of [
    [options.hint, 'ds-field__hint'],
    [options.error, 'ds-field__error']
  ] as const) {
    if (!text) continue
    const note = createElementWithClass('span', className, { id: createUniqueId('ds-note') })
    note.textContent = text
    describedBy.push(note.id)
    field.append(note)
  }
  if (describedBy.length > 0) control.setAttribute('aria-describedby', describedBy.join(' '))
  if (options.error) control.setAttribute('aria-invalid', 'true')
  return field
}
