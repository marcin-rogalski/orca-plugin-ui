import '../src/ui.css'
import './gallery.css'
import {
  createBadge,
  createButton,
  createDialog,
  createField,
  createHint,
  createIconButton,
  createInput,
  createList,
  createListGroupLabel,
  createListHead,
  createListRow,
  createMeta,
  createNotice,
  createSection,
  createStatus,
  createStatusIcon,
  createTabs,
  showNotice,
  attachTooltip,
  type ControlVariant,
  type DialogHandle
} from '../src/index.ts'
import { createElementWithClass } from '../src/dom.ts'
import { themes, type OrcaTheme } from '../themes/orca-themes.ts'

const themeLabels: Record<OrcaTheme['name'], string> = {
  dark: 'Dark: Orca dark base with VS Code Dark+',
  light: 'Light: Orca light base'
}

function createTextElement<K extends keyof HTMLElementTagNameMap>(tagName: K, className: string, text: string) {
  const element = createElementWithClass(tagName, className)
  element.textContent = text
  return element
}

function createCell(caption: string, content: HTMLElement | HTMLElement[], modifier = ''): HTMLElement {
  const cell = createElementWithClass('div', `g-cell ${modifier}`.trim())
  cell.append(...(Array.isArray(content) ? content : [content]), createTextElement('span', 'g-caption', caption))
  return cell
}

function withForce<T extends HTMLElement>(element: T, state: string): T {
  element.setAttribute('data-force', state)
  return element
}

function createCells(...cells: HTMLElement[]): HTMLElement {
  const wrapper = createElementWithClass('div', 'g-cells')
  wrapper.append(...cells)
  return wrapper
}

function createFrame(...children: HTMLElement[]): HTMLElement {
  const frame = createElementWithClass('div', 'g-frame')
  frame.append(...children)
  return frame
}

function createFrameRow(...children: HTMLElement[]): HTMLElement {
  const row = createElementWithClass('div', 'g-frame-row')
  row.append(...children)
  return row
}

function createPanelHeader(): HTMLElement {
  return createFrameRow(
    createTextElement('h1', 'ds-title', 'Claude router'),
    createIconButton({ label: 'Refresh', icon: 'refresh', tooltip: { placement: 'bottom' } })
  )
}

function createMainTabs(activeId: string): HTMLElement {
  const tabs = createTabs({
    label: 'View',
    items: [
      { id: 'models', label: 'Models' },
      { id: 'providers', label: 'Providers' }
    ],
    value: activeId,
    onChange: () => undefined
  })
  const row = createFrameRow(tabs.element)
  tabs.element.style.flex = '1'
  return row
}

function createModelsFrame(): HTMLElement {
  const routeButton = withForce(
    createIconButton({ label: 'Route haiku here', icon: 'route' }),
    'hover tooltip'
  )
  const rows = [
    createListRow({
      title: 'Qwen4-35B-A3B-oQ6e-mtp',
      info: [createBadge({ text: 'haiku' }), createMeta({ text: '51 GB' })]
    }),
    withForce(
      createListRow({
        title: 'NemoChonk-Nano-95B-A7B-Preview-oQ4e-mtp',
        info: [createMeta({ text: '61 GB' })],
        actions: [routeButton, createIconButton({ label: 'Unpin', icon: 'pin-off' })]
      }),
      'hover'
    )
  ]
  const frame = createFrame(
    createPanelHeader(),
    createMainTabs('models'),
    createListHead({ title: 'Pinned', meta: 'visible in /model' }),
    createList({ rows }),
    createListHead({ title: 'Available' }),
    createListGroupLabel({ text: 'oMLX' }),
    createList({ rows: [createListRow({ title: 'Muse-Glimmer-1.5-30B-INT4-Q4_K', info: [createMeta({ text: '17 GB' })] })] }),
    createListGroupLabel({ text: 'Without chat' }),
    createList({
      rows: [
        createListRow({ title: 'whisper-large-v3', info: [createMeta({ text: 'speech to text' })] }),
        createListRow({ title: 'Qwen3-TTS-12Hz-1.7B-Base-8bit', info: [createMeta({ text: 'text to speech' })] })
      ]
    })
  )
  frame.append(
    createNotice({
      text: 'A new router version is waiting for a restart.',
      action: { label: 'Restart', onClick: () => undefined }
    }).element
  )
  return frame
}

function createProvidersFrame(): HTMLElement {
  const deleteButton = withForce(
    createIconButton({ label: 'Delete LM Studio', icon: 'trash', variant: 'danger' }),
    'hover tooltip'
  )
  return createFrame(
    createPanelHeader(),
    createMainTabs('providers'),
    createListHead({
      title: 'Providers',
      actions: [createIconButton({ label: 'Add provider', icon: 'plus', tooltip: { align: 'end' } })]
    }),
    createList({
      rows: [
        createListRow({
          title: 'oMLX',
          subtitle: '127.0.0.1:8099',
          info: [createBadge({ text: 'default' }), createStatus({ state: 'ok', text: '7 models' })]
        }),
        withForce(
          createListRow({
            title: 'LM Studio',
            subtitle: '127.0.0.1:1234',
            info: [createStatus({ state: 'down', text: 'not responding' })],
            actions: [createIconButton({ label: 'Make LM Studio the default', icon: 'star' }), deleteButton]
          }),
          'hover'
        )
      ]
    })
  )
}

function createProviderDialog(container?: HTMLElement): DialogHandle {
  const kind = createTabs({
    label: 'Kind',
    semantics: 'radiogroup',
    items: [
      { id: 'omlx', label: 'oMLX' },
      { id: 'lmstudio', label: 'LM Studio' },
      { id: 'ollama', label: 'Ollama' },
      { id: 'other', label: 'Other' }
    ],
    value: 'ollama'
  })
  const address = createInput({ value: 'http://127.0.0.1:11434' })
  return createDialog({
    title: 'Add provider',
    description: 'A server with an Anthropic-compatible API.',
    content: [
      createField({ label: 'Kind', control: kind.element }),
      createField({ label: 'Name', control: createInput({ value: 'Ollama' }) }),
      createField({ label: 'Address', control: address }),
      Object.assign(createStatus({ state: 'ok', text: 'reachable, 4 models' }), { className: 'ds-status ds-dialog__status' })
    ],
    start: [createButton({ label: 'Check' })],
    secondary: { label: 'Cancel' },
    primary: { label: 'Add', onClick: () => undefined },
    initialFocus: address,
    container
  })
}

function createDialogFrame(): HTMLElement {
  const frame = createFrame(createPanelHeader(), createMainTabs('providers'))
  const dialog = createProviderDialog()
  frame.append(createElementWithClass('div', 'g-scrim'), dialog.element)
  dialog.element.show()
  withForce(dialog.element.querySelectorAll<HTMLElement>('.ds-input')[1]!, 'focus')
  return frame
}

function createLiveDialogButton(): HTMLElement {
  const button = createButton({ label: 'Open the add provider dialog' })
  button.addEventListener('click', () => {
    createProviderDialog(button.closest<HTMLElement>('[data-theme]') ?? undefined).open()
  })
  return button
}

function buildTokens(): HTMLElement {
  const wrapper = createElementWithClass('div', 'g-scale')
  const swatches = createElementWithClass('div', 'g-swatches')
  const tokens = [
    '--ds-color-background',
    '--ds-color-foreground',
    '--ds-color-foreground-muted',
    '--ds-color-raised',
    '--ds-color-section',
    '--ds-color-track',
    '--ds-color-success',
    '--ds-color-muted',
    '--ds-color-selected',
    '--ds-color-hover',
    '--ds-color-pressed',
    '--ds-color-divider',
    '--ds-color-control-border',
    '--ds-color-danger',
    '--ds-color-danger-text',
    '--ds-color-focus-ring'
  ]
  for (const token of tokens) {
    const chip = createElementWithClass('i', '')
    chip.style.background = `var(${token})`
    const label = createElementWithClass('span', '')
    label.append(token.replace('--ds-color-', ''), createTextElement('small', '', 'resolving'))
    label.querySelector('small')!.setAttribute('data-token', token)
    const swatch = createElementWithClass('div', 'g-swatch')
    swatch.append(chip, label)
    swatches.append(swatch)
  }
  const type = createElementWithClass('div', 'g-scale')
  type.append(
    Object.assign(createTextElement('div', '', 'Title, 14 px, weight 600'), {
      style: 'font-size:var(--ds-font-size-title);font-weight:var(--ds-font-weight-strong)'
    }),
    Object.assign(createTextElement('div', '', 'Body, 13 px, weight 500 for emphasis, 400 otherwise'), {
      style: 'font-size:var(--ds-font-size-body);font-weight:var(--ds-font-weight-medium)'
    }),
    Object.assign(createTextElement('div', '', 'Meta, 12 px, weight 400, muted'), {
      style: 'font-size:var(--ds-font-size-meta);color:var(--ds-color-foreground-muted)'
    })
  )
  const spacing = createElementWithClass('div', 'g-spacing')
  for (const [name, size] of [['space-1', 4], ['space-2', 8], ['space-3', 12], ['space-4', 16], ['space-6', 24]] as const) {
    const item = createElementWithClass('div', '')
    const bar = createElementWithClass('i', '')
    bar.style.width = `${size}px`
    bar.style.height = `${size}px`
    item.append(bar, `${name} ${size}`)
    spacing.append(item)
  }
  wrapper.append(swatches, type, spacing)
  return wrapper
}

function buildButtons(): HTMLElement {
  const states = ['rest', 'hover', 'focus', 'pressed', 'disabled'] as const
  const labels = { default: 'Cancel', primary: 'Add', danger: 'Remove' } as const
  const create = (variant: ControlVariant, state: (typeof states)[number]) => {
    const button = createButton({ label: labels[variant], variant, isDisabled: state === 'disabled' })
    if (state !== 'rest' && state !== 'disabled') withForce(button, state)
    return createCell(`${variant}, ${state}`, button)
  }
  const unavailable = createButton({ label: 'Restart', unavailableReason: 'Wait for the running requests to finish.' })
  return createCells(
    ...(['default', 'primary', 'danger'] as const).flatMap((variant) => states.map((state) => create(variant, state))),
    createCell('size sm', createButton({ label: 'Check', size: 'sm' })),
    createCell('toggle, aria-pressed', createButton({ label: 'Filter', isPressed: true })),
    createCell('unavailable, with the reason as its tooltip', unavailable, 'g-cell--tooltip')
  )
}

function buildIconButtons(): HTMLElement {
  const states = ['rest', 'hover', 'focus', 'pressed', 'disabled'] as const
  const cells = (['default', 'danger'] as const).flatMap((variant) =>
    states.map((state) => {
      const button = createIconButton({
        label: variant === 'danger' ? 'Delete' : 'Pin',
        icon: variant === 'danger' ? 'trash' : 'pin',
        variant,
        isDisabled: state === 'disabled'
      })
      if (state !== 'rest' && state !== 'disabled') withForce(button, state)
      return createCell(`${variant}, ${state}`, button)
    })
  )
  const toggle = createIconButton({ label: 'Pinned', icon: 'pin', isPressed: true })
  const small = createIconButton({ label: 'Edit', icon: 'edit', size: 'sm' })
  const unavailable = createIconButton({
    label: 'Delete',
    icon: 'trash',
    variant: 'danger',
    unavailableReason: 'The default provider cannot be deleted.'
  })
  const live = createIconButton({ label: 'Hover or tab to me', icon: 'edit' })
  return createCells(
    ...cells,
    createCell('toggle, aria-pressed', toggle),
    createCell('size sm', small),
    createCell('unavailable, with the reason as its tooltip', unavailable, 'g-cell--tooltip'),
    createCell('live, with tooltip', live, 'g-cell--tooltip')
  )
}

function buildTooltips(): HTMLElement {
  const make = (label: string, placement: 'top' | 'bottom', align: 'start' | 'center' | 'end') => {
    const host = withForce(createButton({ label: 'Anchor' }), 'tooltip')
    attachTooltip(host, label, { placement, align })
    const modifier = placement === 'top' ? 'g-cell--tooltip' : 'g-cell--tooltip-below'
    return createCell(`${placement}, ${align}`, host, align === 'end' ? `${modifier} g-cell--end` : modifier)
  }
  return createCells(make('Route haiku here', 'top', 'end'), make('Route haiku here', 'top', 'center'), make('Route haiku here', 'bottom', 'start'))
}

function buildBadgesAndStatus(): HTMLElement {
  return createCells(
    createCell('badge', createBadge({ text: 'haiku' })),
    createCell('status ok', createStatus({ state: 'ok', text: 'reachable, 4 models' })),
    createCell('status down', createStatus({ state: 'down', text: 'not responding' })),
    createCell('status icon ok', createStatusIcon({ state: 'ok', text: 'oMLX works, 4 models' })),
    createCell('status icon down', createStatusIcon({ state: 'down', text: 'LM Studio is not responding at http://127.0.0.1:1234 (ECONNREFUSED). Start LM Studio or fix its address.' })),
    createCell('status icon pending', createStatusIcon({ state: 'pending', text: 'Checking…' })),
    createCell('status icon pinned', createStatusIcon({ state: 'pinned', text: 'Pinned: it appears in the model picker.' }))
  )
}

function buildTabs(): HTMLElement {
  const items = [
    { id: 'a', label: 'oMLX' },
    { id: 'b', label: 'LM Studio' },
    { id: 'c', label: 'Ollama' },
    { id: 'd', label: 'Other', isDisabled: true }
  ]
  const live = createTabs({ label: 'Live tabs', items, value: 'b' })
  const hover = createTabs({ label: 'Hover tab', items, value: 'b' })
  withForce(hover.element.children[0] as HTMLElement, 'hover')
  const focus = createTabs({ label: 'Focus tab', items, value: 'b' })
  withForce(focus.element.children[2] as HTMLElement, 'focus')
  return createCells(
    createCell('selected, hover on first, last disabled', hover.element, 'g-cell--wide'),
    createCell('focus-visible on third', focus.element, 'g-cell--wide'),
    createCell('live: Tab into it, then arrows, Home and End', live.element, 'g-cell--wide')
  )
}

function buildFields(): HTMLElement {
  const stack = (...fields: HTMLElement[]) => {
    const wrapper = createElementWithClass('div', 'g-stack')
    wrapper.append(...fields)
    return wrapper
  }
  return createCells(
    createCell(
      'rest, hover, focus',
      stack(
        createField({ label: 'Name', control: createInput({ placeholder: 'Ollama' }) }),
        createField({ label: 'Name, hover', control: withForce(createInput({ value: 'Ollama' }), 'hover') }),
        createField({ label: 'Address, focus', control: withForce(createInput({ value: 'http://127.0.0.1:11434' }), 'focus') })
      )
    ),
    createCell(
      'hint, error, disabled',
      stack(
        createField({ label: 'Address', control: createInput({ value: '127.0.0.1' }), hint: 'Include the port.' }),
        createField({ label: 'Address', control: createInput({ value: 'localhost' }), error: 'The address needs a scheme.' }),
        createField({ label: 'Name', control: createInput({ value: 'Ollama', isDisabled: true }) })
      )
    )
  )
}

function buildLists(): HTMLElement {
  const frames = createElementWithClass('div', 'g-frames')
  const liveRows = createFrame(
    createPanelHeader(),
    createListHead({ title: 'Live rows', meta: 'hover, or tab to a row' }),
    createList({
      rows: [
        createListRow({
          title: 'First model with a long name that truncates before the information',
          info: [createBadge({ text: 'haiku' }), createMeta({ text: '51 GB' })],
          actions: [createIconButton({ label: 'Route haiku here', icon: 'route' }), createIconButton({ label: 'Unpin', icon: 'pin-off' })]
        }),
        createListRow({
          title: 'Second model',
          info: [createMeta({ text: '17 GB' })],
          actions: [createIconButton({ label: 'Pin', icon: 'pin' })]
        }),
        createListRow({ title: 'A row without actions', info: [createMeta({ text: 'speech to text' })] })
      ]
    })
  )
  frames.append(createModelsFrame(), createProvidersFrame(), liveRows)
  return frames
}

function buildNotices(): HTMLElement {
  const frame = (text: string, variant: 'default' | 'danger', withDismiss: boolean) => {
    const container = createFrame(createPanelHeader(), createListHead({ title: 'Content stays put' }))
    container.append(
      createNotice({
        text,
        variant,
        action: variant === 'default' ? { label: 'Restart', onClick: () => undefined } : undefined,
        dismissLabel: withDismiss ? 'Dismiss' : undefined
      }).element
    )
    return container
  }
  return createCells(
    createCell('default with an action', frame('A new router version is waiting for a restart.', 'default', false)),
    createCell('danger with dismiss', frame('The router did not answer.', 'danger', true))
  )
}

function buildDialogs(): HTMLElement {
  const host = createElementWithClass('div', '')
  host.append(createCells(createCell('static, as the panel shows it', createDialogFrame())))
  host.append(createCells(createCell('live modal: Esc closes, Tab stays inside', createLiveDialogButton())))
  return host
}

function createSectionRows(): HTMLElement {
  return createList({
    rows: [
      createListRow({ title: 'Qwen4-35B-A3B-oQ6e-mtp', info: [createBadge({ text: 'haiku' }), createMeta({ text: '51 GB' })] }),
      createListRow({
        title: 'NemoChonk-Nano-95B-A7B-Preview-oQ4e-mtp',
        info: [createMeta({ text: '61 GB' })],
        actions: [createIconButton({ label: 'Unpin', icon: 'pin-off' })]
      })
    ]
  })
}

function createDemoSection(title: string, isExpanded: boolean) {
  return createSection({
    title,
    meta: '2',
    isExpanded,
    actions: [createIconButton({ label: `Add to ${title}`, icon: 'plus', tooltip: { align: 'end' } })],
    content: [createSectionRows()]
  })
}

function buildSections(): HTMLElement {
  const hovered = createDemoSection('Pinned', true)
  withForce(hovered.toggleButton, 'hover')
  const focused = createDemoSection('Pinned', true)
  withForce(focused.toggleButton, 'focus')
  const withHint = createSection({
    title: 'Available',
    content: [createHint({ text: 'Models are listed from the providers you added.' }), createSectionRows()]
  })
  return createCells(
    createCell('expanded, with a count and an action', createDemoSection('Pinned', true).element, 'g-cell--wide'),
    createCell('collapsed', createDemoSection('Archived', false).element, 'g-cell--wide'),
    createCell('hover on the header', hovered.element, 'g-cell--wide'),
    createCell('focus-visible on the header', focused.element, 'g-cell--wide'),
    createCell('with a hint inside', withHint.element, 'g-cell--wide'),
    createCell('live: click, Enter or Space; the height and chevron animate', createDemoSection('Live', true).element, 'g-cell--wide')
  )
}

function buildHints(): HTMLElement {
  return createCells(
    createCell('one line', createHint({ text: 'Pinned models appear in /model.' }), 'g-cell--wide'),
    createCell(
      'wrapping, the icon stays on the first line',
      createHint({ text: 'The router restarts when a provider changes. Requests already running finish first, new ones wait a moment.' }),
      'g-cell--wide'
    )
  )
}

function createMotionToken(name: string, value: string): HTMLElement {
  const item = createElementWithClass('div', 'g-motion-token')
  item.append(createTextElement('code', '', name), createTextElement('span', 'ds-meta', value))
  return item
}

function buildMotion(): HTMLElement {
  const tokens = createElementWithClass('div', 'g-motion-tokens')
  tokens.append(
    createMotionToken('--ds-duration-fast', 'colour and background on hover and focus, row actions, tooltip: 120 ms'),
    createMotionToken('--ds-duration-base', 'section, tab fill, dialog, scrim, notice: 180 ms'),
    createMotionToken('--ds-ease', 'cubic-bezier(0.2, 0, 0, 1), no spring and no bounce')
  )
  const noticeButton = createButton({ label: 'Show a notice' })
  const noticeFrame = createFrame(createFrameRow(noticeButton))
  noticeFrame.classList.add('g-frame--short')
  noticeButton.addEventListener('click', () => {
    showNotice({ text: 'The notice slides up from the bottom.', dismissLabel: 'Dismiss', timeoutMs: 4000 }, noticeFrame)
  })
  const tabs = createTabs({
    label: 'Selected fill',
    items: [
      { id: 'a', label: 'oMLX' },
      { id: 'b', label: 'LM Studio' },
      { id: 'c', label: 'Ollama' }
    ],
    value: 'a'
  })
  const rows = createSectionRows()
  return createCells(
    createCell('tokens, all zero under prefers-reduced-motion', tokens, 'g-cell--wide'),
    createCell('tab fill changes colour: click a tab', tabs.element, 'g-cell--wide'),
    createCell('row actions fade in and slide 4 px: hover a row', rows, 'g-cell--wide'),
    createCell('notice slides up', noticeFrame),
    createCell('dialog and scrim fade, dialog scales from 0.98', createLiveDialogButton())
  )
}

type Section = { title: string; note: string; build: () => HTMLElement }

const sections: Section[] = [
  { title: 'Tokens', note: 'Semantic colours resolved from the --orca-* variables Orca passes in, the type scale and the spacing scale.', build: buildTokens },
  { title: 'Button', note: 'Every button has the calm control border. Primary is the accent fill, never a white fill.', build: buildButtons },
  { title: 'IconButton', note: 'Always carries an aria-label that doubles as the tooltip. Danger turns red on hover and focus only.', build: buildIconButtons },
  { title: 'Tooltip', note: 'Shows after 400 ms of hover, at once on keyboard focus, and Esc hides it. Placement and alignment are options.', build: buildTooltips },
  { title: 'Badge and Status', note: 'Status always carries text; the dot and colour only reinforce it. A StatusIcon carries its text as the accessible name and the tooltip.', build: buildBadgesAndStatus },
  { title: 'Tabs', note: 'Segmented control with a roving tabindex. Arrow keys move and select, Home and End jump, disabled tabs are skipped.', build: buildTabs },
  { title: 'Field and Input', note: 'The label is bound to the input; hint and error are announced through aria-describedby.', build: buildFields },
  { title: 'ListHead, ListGroupLabel and ListRow', note: 'The row shows information on the right. Hover or keyboard focus covers it with the action buttons through a gradient.', build: buildLists },
  { title: 'Section', note: 'A collapsible container with a subtle fill and no border. The header button carries aria-expanded and aria-controls; collapsed content leaves the accessibility tree.', build: buildSections },
  { title: 'Hint', note: 'A muted note with an info icon. It explains and never acts.', build: buildHints },
  { title: 'Motion', note: 'Two durations and one ease-out. Under prefers-reduced-motion every transition and animation is instant.', build: buildMotion },
  { title: 'Notice', note: 'Floats over the bottom of the panel. The content behind it does not move.', build: buildNotices },
  { title: 'Dialog', note: 'A native modal dialog with a scrim. Esc closes it, Tab and Shift+Tab stay inside, focus returns to the opener.', build: buildDialogs }
]

function applyTheme(scope: HTMLElement, theme: OrcaTheme): void {
  scope.className = `ds-scope ds-root g-theme ${theme.colourScheme}`
  for (const [name, value] of Object.entries(theme.variables)) scope.style.setProperty(name, value)
}

function toHexFromCss(colour: string): string {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.fillStyle = '#000'
  context.clearRect(0, 0, 1, 1)
  context.fillStyle = colour
  context.fillRect(0, 0, 1, 1)
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data
  return `#${[r, g, b].map((channel) => channel!.toString(16).padStart(2, '0')).join('')}`
}

function fillResolvedColours(scope: HTMLElement): void {
  const styles = getComputedStyle(scope)
  for (const small of scope.querySelectorAll<HTMLElement>('[data-token]')) {
    small.textContent = toHexFromCss(styles.getPropertyValue(small.dataset.token!).trim())
  }
}

const themeFilter = new URLSearchParams(location.search).get('theme')
const visibleThemes = themes.filter((theme) => themeFilter === null || theme.name === themeFilter)

function renderGallery(): void {
  const [singleTheme] = visibleThemes
  if (visibleThemes.length === 1 && singleTheme) {
    document.documentElement.className = singleTheme.colourScheme
    for (const [name, value] of Object.entries(singleTheme.variables)) document.documentElement.style.setProperty(name, value)
  }
  const root = document.getElementById('gallery')!
  const page = createElementWithClass('div', 'g-page')
  const header = createElementWithClass('header', '')
  header.append(
    createTextElement('h1', 'ds-title', 'Orca plugin UI'),
    createTextElement('p', '', 'Every component and state, in both themes. Forced states use data-force; the live examples answer the real pointer and keyboard.')
  )
  page.append(header)
  for (const section of sections) {
    const element = createElementWithClass('section', 'g-section', { id: section.title.toLowerCase().replace(/[^a-z]+/g, '-') })
    element.append(createTextElement('h2', '', section.title), createTextElement('p', '', section.note))
    const columns = createElementWithClass('div', visibleThemes.length > 1 ? 'g-columns' : 'g-columns g-columns--single')
    for (const theme of visibleThemes) {
      const scope = createElementWithClass('div', '', { 'data-theme': theme.name })
      applyTheme(scope, theme)
      scope.append(createTextElement('p', 'g-theme-name', themeLabels[theme.name]), section.build())
      columns.append(scope)
    }
    element.append(columns)
    page.append(element)
  }
  root.append(page)
  for (const scope of root.querySelectorAll<HTMLElement>('[data-theme]')) fillResolvedColours(scope)
}

renderGallery()
