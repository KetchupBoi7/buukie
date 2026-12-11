import { search } from '../../lib/search'
import { foldersUnder, pathLabel } from '../../lib/tree'
import { siteLabel } from '../../lib/url'
import {
  closeDialog,
  goHome,
  openDialog,
  openFolder,
  redo,
  select,
  undo,
  useStore,
  useTree,
  type Dialog as DialogState,
} from '../../store/store'
import { Picker, type PickerItem } from '../../ui/Picker'
import { Dialog } from '../../ui/ui'
import { deleteItems, titleOf } from '../actions'

interface Command extends PickerItem {
  run: () => void
}

export function PaletteDialog() {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const selection = useStore((s) => s.selection)
  const ids = [...selection]

  const dialog = (label: string, state: DialogState, detail?: string): Command => ({
    id: label,
    label,
    ...(detail ? { detail } : {}),
    run: () => openDialog(state),
  })
  const command = (label: string, run: () => void, detail?: string): Command => ({
    id: label,
    label,
    ...(detail ? { detail } : {}),
    run: () => {
      closeDialog()
      run()
    },
  })

  const commands: Command[] = [
    ...(ids.length
      ? [
          dialog(`Move ${ids.length} selected`, { kind: 'move', ids }, 'M'),
          dialog(`Tag ${ids.length} selected`, { kind: 'tag', ids }, 'T'),
          command(`Delete ${ids.length} selected`, () => deleteItems(ids), 'Delete'),
        ]
      : []),
    dialog('Download', { kind: 'download' }, 'Ctrl S'),
    dialog('Auto-organise', { kind: 'organise' }),
    dialog('Clean up', { kind: 'clean' }),
    dialog('Sort this folder', { kind: 'sort' }),
    dialog('New folder', { kind: 'new-folder' }),
    dialog('New bookmark', { kind: 'new-link' }),
    ...(folder === tree.root
      ? []
      : [
          dialog('Rename this folder', { kind: 'edit', id: folder }),
          ...(tree.nodes[folder]?.kind === 'folder' && !tree.nodes[folder].toolbar
            ? [dialog('Merge this folder', { kind: 'merge', id: folder })]
            : []),
        ]),
    dialog('Add bookmarks', { kind: 'add' }),
    command('Undo', undo, 'Ctrl Z'),
    command('Redo', redo, 'Ctrl Y'),
    dialog('Keyboard shortcuts', { kind: 'shortcuts' }, '?'),
    command('Go to the home page', goHome),
    dialog('Start over', { kind: 'start-over' }),
  ]

  const find = (query: string): Command[] => {
    const q = query.toLowerCase()
    const matching = commands.filter((c) => c.label.toLowerCase().includes(q))
    if (!q) return matching
    const folders = foldersUnder(tree)
      .filter((f) => f.title.toLowerCase().includes(q))
      .map((f) => ({
        id: f.id,
        label: titleOf(f),
        detail: `folder in ${pathLabel(tree, f.parent ?? tree.root)}`,
        run: () => {
          closeDialog()
          openFolder(f.id)
        },
      }))
    const links = search(tree, q).flatMap((n) =>
      n.kind === 'link'
        ? [
            {
              id: n.id,
              label: titleOf(n),
              detail: siteLabel(n.url),
              run: () => {
                closeDialog()
                openFolder(n.parent)
                select([n.id])
              },
            },
          ]
        : [],
    )
    return [...matching, ...folders, ...links]
  }

  return (
    <Dialog title="Find anything">
      <Picker
        label="Command, folder or bookmark"
        placeholder="Type a command, folder or bookmark"
        empty="Nothing matches."
        find={find}
        onPick={(c) => c.run()}
      />
    </Dialog>
  )
}
