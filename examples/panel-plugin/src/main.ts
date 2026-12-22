import 'orca-plugin-ui/ui.css'
import {
  createBadge,
  createIconButton,
  createList,
  createListHead,
  createListRow,
  createMeta,
  createTabs,
  showNotice
} from 'orca-plugin-ui'

const tabs = createTabs({
  label: 'View',
  value: 'models',
  items: [
    { id: 'models', label: 'Models' },
    { id: 'providers', label: 'Providers' }
  ]
})

const rows = [
  createListRow({
    title: 'Qwen4-35B-A3B-oQ6e-mtp',
    info: [createBadge({ text: 'haiku' }), createMeta({ text: '51 GB' })],
    actions: [
      createIconButton({ label: 'Route haiku here', icon: 'route' }),
      createIconButton({ label: 'Unpin', icon: 'pin-off' })
    ]
  })
]

document.body.append(tabs.element, createListHead({ title: 'Pinned' }), createList({ rows }))
showNotice({ text: 'Built from orca-plugin-ui.' })
