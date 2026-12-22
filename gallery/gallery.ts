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
    createTextElement('h1', 'ds-title', 'Plugin panel'),
    createIconButton({ label: 'Refresh', icon: 'refresh', tooltip: { placement: 'bottom' } })
  )
}

function createMainTabs(activeId: string): HTMLElement {
  const tabs = createTabs({
    label: 'View',
    items: [
      { id: 'items', label: 'Items' },
      { id: 'sources', label: 'Sources' }
    ],
    value: activeId,
    onChange: () => undefined
  })
  const row = createFrameRow(tabs.element)
  tabs.element.style.flex = '1'
  return row
}

function createPinnedRows(): HTMLElement[] {
  const sendButton = withForce(createIconButton({ label: 'Send here', icon: 'route' }), 'hover tooltip')
  return [
    createListRow({
      title: 'build-pipeline',
      info: [createBadge({ text: 'new' }), createMeta({ text: '51 MB' })]
    }),
    withForce(
      createListRow({
        title: 'integration-test-environment-eu-west-preview',
        info: [createMeta({ text: '61 MB' })],
        actions: [sendButton, createIconButton({ label: 'Unpin', icon: 'pin-off' })]
      }),
      'hover'
    )
  ]
}

function createItemsFrame(): HTMLElement {
  const rows = createPinnedRows()
  const frame = createFrame(
    createPanelHeader(),
    createMainTabs('items'),
    createListHead({ title: 'Pinned' }),
    createList({ rows }),
    createListHead({ title: 'Available' }),
    createListGroupLabel({ text: 'Staging' }),
    createList({ rows: [createListRow({ title: 'search-index', info: [createMeta({ text: '17 MB' })] })] }),
    createListGroupLabel({ text: 'Archived' }),
    createList({
      rows: [
        createListRow({ title: 'nightly-backup', info: [createMeta({ text: 'every night' })] }),
        createListRow({ title: 'weekly-report', info: [createMeta({ text: 'every Monday' })] })
      ]
    })
  )
  frame.append(
    createNotice({
      text: 'A new version is waiting for a restart.',
      action: { label: 'Restart', onClick: () => undefined }
    }).element
  )
  return frame
}

function createSourcesFrame(): HTMLElement {
  const deleteButton = withForce(
    createIconButton({ label: 'Delete Local build', icon: 'trash', variant: 'danger' }),
    'hover tooltip'
  )
  return createFrame(
    createPanelHeader(),
    createMainTabs('sources'),
    createListHead({
      title: 'Sources',
      actions: [createIconButton({ label: 'Add source', icon: 'plus', tooltip: { align: 'end' } })]
    }),
    createList({
      rows: [
        createListRow({
          title: 'Staging',
          subtitle: 'staging.example.com:8080',
          info: [createBadge({ text: 'default' }), createStatus({ state: 'ok', text: '7 items' })]
        }),
        withForce(
          createListRow({
            title: 'Local build',
            subtitle: 'localhost:3000',
            info: [createStatus({ state: 'down', text: 'not responding' })],
            actions: [createIconButton({ label: 'Make Local build the default', icon: 'star' }), deleteButton]
          }),
          'hover'
        )
      ]
    })
  )
}

function createSourceDialog(container?: HTMLElement): DialogHandle {
  const kind = createTabs({
    label: 'Kind',
    semantics: 'radiogroup',
    items: [
      { id: 'http', label: 'HTTP' },
      { id: 'socket', label: 'Socket' },
      { id: 'file', label: 'File' },
      { id: 'other', label: 'Other' }
    ],
    value: 'http'
  })
  const address = createInput({ value: 'https://docs.example.com' })
  return createDialog({
    title: 'Add source',
    description: 'A server this plugin can read from.',
    content: [
      createField({ label: 'Kind', control: kind.element }),
      createField({ label: 'Name', control: createInput({ value: 'Docs' }) }),
      createField({ label: 'Address', control: address }),
      Object.assign(createStatus({ state: 'ok', text: 'reachable, 4 items' }), { className: 'ds-status ds-dialog__status' })
    ],
    start: [createButton({ label: 'Check' })],
    secondary: { label: 'Cancel' },
    primary: { label: 'Add', onClick: () => undefined },
    initialFocus: address,
    container
  })
}

function createDialogFrame(): HTMLElement {
  const frame = createFrame(createPanelHeader(), createMainTabs('sources'))
  const dialog = createSourceDialog()
  frame.append(createElementWithClass('div', 'g-scrim'), dialog.element)
  dialog.element.show()
  withForce(dialog.element.querySelectorAll<HTMLElement>('.ds-input')[1]!, 'focus')
  return frame
}

function createLiveDialogButton(): HTMLElement {
  const button = createButton({ label: 'Open the add source dialog' })
  button.addEventListener('click', () => {
    createSourceDialog(button.closest<HTMLElement>('[data-theme]') ?? undefined).open()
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
    createCell('unavailable, with the reason as its tooltip', unavailable)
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
    unavailableReason: 'The default source cannot be deleted.'
  })
  const live = createIconButton({ label: 'Hover or tab to me', icon: 'edit' })
  return createCells(
    ...cells,
    createCell('toggle, aria-pressed', toggle),
    createCell('size sm', small),
    createCell('unavailable, with the reason as its tooltip', unavailable),
    createCell('live, with tooltip', live)
  )
}

function buildTooltips(): HTMLElement {
  const make = (label: string, placement: 'top' | 'bottom', align: 'start' | 'center' | 'end') => {
    const host = withForce(createButton({ label: 'Anchor' }), 'tooltip')
    attachTooltip(host, label, { placement, align })
    const room = createElementWithClass('div', 'g-tooltip-room')
    room.append(host)
    return createCell(`${placement}, ${align}`, room, align === 'end' ? 'g-cell--tooltip-end' : '')
  }
  return createCells(make('Send here', 'top', 'end'), make('Send here', 'top', 'center'), make('Send here', 'bottom', 'start'))
}

function buildBadgesAndStatus(): HTMLElement {
  return createCells(
    createCell('badge', createBadge({ text: 'new' })),
    createCell('status ok', createStatus({ state: 'ok', text: 'reachable, 4 items' })),
    createCell('status down', createStatus({ state: 'down', text: 'not responding' })),
    createCell('status icon ok', createStatusIcon({ state: 'ok', text: 'Staging works, 4 items' })),
    createCell('status icon down', createStatusIcon({ state: 'down', text: 'Local build is not responding at http://localhost:3000 (ECONNREFUSED). Start it or fix its address.' })),
    createCell('status icon pending', createStatusIcon({ state: 'pending', text: 'Checking…' })),
    createCell('status icon pinned', createStatusIcon({ state: 'pinned', text: 'Pinned: it appears at the top of the list.' }))
  )
}

function buildTabs(): HTMLElement {
  const items = [
    { id: 'a', label: 'Overview' },
    { id: 'b', label: 'Activity' },
    { id: 'c', label: 'Settings' },
    { id: 'd', label: 'Archive', isDisabled: true }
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
        createField({ label: 'Name', control: createInput({ placeholder: 'Docs' }) }),
        createField({ label: 'Name, hover', control: withForce(createInput({ value: 'Docs' }), 'hover') }),
        createField({ label: 'Address, focus', control: withForce(createInput({ value: 'https://docs.example.com' }), 'focus') })
      )
    ),
    createCell(
      'hint, error, disabled',
      stack(
        createField({ label: 'Address', control: createInput({ value: 'docs.example.com' }), hint: 'Include the port.' }),
        createField({ label: 'Address', control: createInput({ value: 'docs.example' }), error: 'The address needs a scheme.' }),
        createField({ label: 'Name', control: createInput({ value: 'Docs', isDisabled: true }) })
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
          title: 'First item with a long name that truncates before the information',
          info: [createBadge({ text: 'new' }), createMeta({ text: '51 MB' })],
          actions: [createIconButton({ label: 'Send here', icon: 'route' }), createIconButton({ label: 'Unpin', icon: 'pin-off' })]
        }),
        createListRow({
          title: 'Second item',
          info: [createMeta({ text: '17 MB' })],
          actions: [createIconButton({ label: 'Pin', icon: 'pin' })]
        }),
        createListRow({ title: 'A row without actions', info: [createMeta({ text: 'every night' })] })
      ]
    })
  )
  frames.append(createItemsFrame(), createSourcesFrame(), liveRows)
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
    createCell('default with an action', frame('A new version is waiting for a restart.', 'default', false)),
    createCell('danger with dismiss', frame('The server did not answer.', 'danger', true))
  )
}

function buildDialogs(): HTMLElement {
  const host = createElementWithClass('div', '')
  host.append(
    createCells(
      createCell('static, as the panel shows it', createDialogFrame()),
      createCell('live modal: Esc closes, Tab stays inside', createLiveDialogButton())
    )
  )
  return host
}

function createSectionRows(): HTMLElement {
  return createList({
    rows: [
      createListRow({ title: 'build-pipeline', info: [createBadge({ text: 'new' }), createMeta({ text: '51 MB' })] }),
      createListRow({
        title: 'integration-test-environment-eu-west-preview',
        info: [createMeta({ text: '61 MB' })],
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
    content: [createHint({ text: 'Items are listed from the sources you added.' }), createSectionRows()]
  })
  return createCells(
    createCell('expanded, with a count and an action', createDemoSection('Pinned', true).element, 'g-cell--panel'),
    createCell('collapsed', createDemoSection('Archived', false).element, 'g-cell--panel'),
    createCell('hover on the header', hovered.element, 'g-cell--panel'),
    createCell('focus-visible on the header', focused.element, 'g-cell--panel'),
    createCell('with a hint inside', withHint.element, 'g-cell--panel'),
    createCell('live: click, Enter or Space; the height and chevron animate', createDemoSection('Live', true).element, 'g-cell--panel')
  )
}

function buildHints(): HTMLElement {
  return createCells(
    createCell('one line', createHint({ text: 'Pinned items appear at the top of the list.' }), 'g-cell--wide'),
    createCell(
      'wrapping, the icon stays on the first line',
      createHint({ text: 'The panel reloads when a source changes. Work already running finishes first, new work waits a moment.' }),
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
      { id: 'a', label: 'Overview' },
      { id: 'b', label: 'Activity' },
      { id: 'c', label: 'Settings' }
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

function buildHero(): HTMLElement {
  const hero = createElementWithClass('div', 'g-frames g-frames--centred')
  const sectionFrame = createFrame(
    createPanelHeader(),
    createMainTabs('items'),
    createSection({
      title: 'Pinned',
      meta: '2',
      actions: [createIconButton({ label: 'Add to Pinned', icon: 'plus' })],
      content: [createList({ rows: createPinnedRows() })]
    }).element,
    createSection({
      title: 'Available',
      meta: '3',
      content: [
        createHint({ text: 'Items are listed from the sources you added.' }),
        createList({
          rows: [
            createListRow({ title: 'search-index', info: [createMeta({ text: '17 MB' })] }),
            createListRow({ title: 'nightly-backup', info: [createMeta({ text: 'every night' })] })
          ]
        })
      ]
    }).element
  )
  hero.append(sectionFrame, createSourcesFrame(), createDialogFrame())
  return hero
}

function renderHero(): void {
  const [theme] = visibleThemes
  if (!theme) return
  document.documentElement.className = theme.colourScheme
  for (const [name, value] of Object.entries(theme.variables)) document.documentElement.style.setProperty(name, value)
  const page = createElementWithClass('div', 'g-page')
  page.append(buildHero())
  document.getElementById('gallery')!.append(page)
}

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

if (new URLSearchParams(location.search).get('view') === 'hero') renderHero()
else renderGallery()
