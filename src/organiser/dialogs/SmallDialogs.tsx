import { useState } from 'react'
import { splitTags } from '../../lib/html'
import { SORTS, sortFolder, type SortBy } from '../../lib/sort'
import {
  addFolder,
  foldersUnder,
  getFolder,
  isInside,
  linksUnder,
  mergeFolders,
  move,
  pathLabel,
  topmost,
  updateMany,
} from '../../lib/tree'
import type { Id, Link, Tree } from '../../lib/types'
import {
  closeDialog,
  commit,
  openFolder,
  paste,
  select,
  startOver,
  upload,
  useStore,
  useTree,
} from '../../store/store'
import { Picker, type PickerItem } from '../../ui/Picker'
import { Button, Checkbox, Dialog, Field, Input, plural, TextArea } from '../../ui/ui'
import { moveItems, titleOf } from '../actions'

/** Every folder as a pick list, best matches first. */
const findFolders = (tree: Tree, query: string, allowed: (id: Id) => boolean): PickerItem[] => {
  const q = query.toLowerCase()
  return [tree.root, ...foldersUnder(tree).map((f) => f.id)]
    .filter(allowed)
    .map((id) => ({ id, label: pathLabel(tree, id) }))
    .filter((f) => f.label.toLowerCase().includes(q))
}

export function MoveDialog({ ids }: { ids: Id[] }) {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const moving = topmost(tree, ids)
  const allowed = (id: Id) =>
    !moving.some((m) => isInside(tree, id, m)) && !moving.every((m) => tree.nodes[m]?.parent === id)

  return (
    <Dialog title={`Move ${plural(moving.length, 'item')} to`}>
      <Picker<PickerItem & { make?: string }>
        label="Folder"
        placeholder="Type a folder name"
        empty="No folder has that name."
        find={(query) => {
          const found = findFolders(tree, query, allowed)
          const exists = foldersUnder(tree).some(
            (f) => f.title.toLowerCase() === query.toLowerCase(),
          )
          return query && !exists
            ? [
                ...found,
                {
                  id: 'make',
                  label: `Make a new folder called "${query}"`,
                  detail: `in ${pathLabel(tree, folder)}`,
                  make: query,
                },
              ]
            : found
        }}
        onPick={({ id, make }) => {
          closeDialog()
          if (!make) {
            moveItems(moving, id)
            return
          }
          const made = addFolder(tree, make, folder)
          commit(
            `Moved ${plural(moving.length, 'item')} to "${make}"`,
            move(made.tree, moving, made.id),
          )
          select([])
        }}
      />
    </Dialog>
  )
}

export function MergeDialog({ id }: { id: Id }) {
  const tree = useTree()
  const name = titleOf(tree.nodes[id])
  return (
    <Dialog title={`Merge "${name}" into`}>
      <p className="mb-3 text-mute">
        Everything inside moves to the folder you pick, and &quot;{name}&quot; goes away.
      </p>
      <Picker
        label="Folder to merge into"
        placeholder="Type a folder name"
        empty="No folder has that name."
        find={(q) => findFolders(tree, q, (f) => !isInside(tree, f, id))}
        onPick={(target) => {
          closeDialog()
          commit(`Merged "${name}" into ${target.label}`, mergeFolders(tree, id, target.id))
          openFolder(target.id)
        }}
      />
    </Dialog>
  )
}

export function NewFolderDialog() {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const [name, setName] = useState('')
  const clean = name.trim()
  return (
    <Dialog
      title="New folder"
      onSubmit={() => {
        if (!clean) return
        closeDialog()
        commit(`Made folder "${clean}"`, addFolder(tree, clean, folder).tree)
      }}
      actions={
        <Button type="submit" look="primary" disabled={!clean}>
          Make folder
        </Button>
      }
    >
      <Field label="Name" hint={`It goes in ${pathLabel(tree, folder)}.`}>
        {(props) => (
          <Input {...props} data-autofocus value={name} onChange={(e) => setName(e.target.value)} />
        )}
      </Field>
    </Dialog>
  )
}

export function TagDialog({ ids }: { ids: Id[] }) {
  const tree = useTree()
  const [adding, setAdding] = useState('')
  const [dropping, setDropping] = useState<string[]>([])

  // Tagging a folder tags what is inside it.
  const links = [
    ...new Set(
      topmost(tree, ids).flatMap((id): Link[] => {
        const node = tree.nodes[id]
        return node?.kind === 'link' ? [node] : linksUnder(tree, id)
      }),
    ),
  ]
  const present = [...new Set(links.flatMap((l) => l.tags))].sort()
  const added = splitTags(adding)

  const save = () => {
    closeDialog()
    if (!added.length && !dropping.length) return
    const patches = Object.fromEntries(
      links.map((l) => [
        l.id,
        { tags: [...new Set([...l.tags.filter((t) => !dropping.includes(t)), ...added])] },
      ]),
    )
    commit(`Tagged ${plural(links.length, 'bookmark')}`, updateMany(tree, patches))
  }

  return (
    <Dialog
      title={`Tag ${plural(links.length, 'bookmark')}`}
      onSubmit={save}
      actions={
        <Button type="submit" look="primary">
          Save tags
        </Button>
      }
    >
      <Field label="Add tags" hint="Separate tags with commas.">
        {(props) => (
          <Input
            {...props}
            data-autofocus
            value={adding}
            onChange={(e) => setAdding(e.target.value)}
          />
        )}
      </Field>
      {present.length > 0 && (
        <fieldset>
          <legend className="mb-1 text-soft">Keep these tags</legend>
          {present.map((tag) => (
            <Checkbox
              key={tag}
              checked={!dropping.includes(tag)}
              onChange={(keep) =>
                setDropping(keep ? dropping.filter((t) => t !== tag) : [...dropping, tag])
              }
            >
              #{tag}
            </Checkbox>
          ))}
        </fieldset>
      )}
    </Dialog>
  )
}

export function SortDialog() {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const [by, setBy] = useState<SortBy>('name')
  const [deep, setDeep] = useState(false)
  const name = titleOf(getFolder(tree, folder))
  const label = SORTS.find((s) => s.id === by)?.label.toLowerCase()
  return (
    <Dialog
      title={`Sort ${name}`}
      onSubmit={() => {
        closeDialog()
        commit(`Sorted ${name} by ${label}`, sortFolder(tree, folder, by, deep))
      }}
      actions={
        <Button type="submit" look="primary">
          Sort
        </Button>
      }
    >
      <fieldset className="mb-4">
        <legend className="mb-1 text-soft">Sort by</legend>
        {SORTS.map((s) => (
          <Checkbox key={s.id} radio name="sort" checked={by === s.id} onChange={() => setBy(s.id)}>
            {s.label}
          </Checkbox>
        ))}
      </fieldset>
      <Checkbox checked={deep} onChange={setDeep}>
        Sort every folder inside it too
      </Checkbox>
      <p className="mt-4 text-mute">Folders stay above bookmarks.</p>
    </Dialog>
  )
}

export function AddDialog() {
  const [text, setText] = useState('')
  const [error, setError] = useState<string>()
  return (
    <Dialog
      title="Add bookmarks"
      onSubmit={() => {
        const problem = paste(text, true)
        if (problem) setError(problem)
      }}
      actions={
        <Button type="submit" look="primary" disabled={!text.trim()}>
          Add pasted links
        </Button>
      }
    >
      <Field label="From files" hint="Bookmark files from any browser, CSV or JSON.">
        {(props) => (
          <input
            {...props}
            type="file"
            multiple
            accept=".html,.htm,.json,.csv,.tsv,.txt,.md"
            className="w-full border border-line p-2 file:mr-4 file:border-0 file:bg-pick file:px-3 file:py-1 file:text-onpick"
            onChange={(e) => {
              const files = [...(e.target.files ?? [])]
              closeDialog()
              void upload(files, true)
            }}
          />
        )}
      </Field>
      <Field label="Or paste links" hint="One per line." {...(error ? { error } : {})}>
        {(props) => (
          <TextArea
            {...props}
            rows={5}
            value={text}
            placeholder="https://example.com"
            onChange={(e) => {
              setText(e.target.value)
              setError(undefined)
            }}
          />
        )}
      </Field>
    </Dialog>
  )
}

export function StartOverDialog() {
  return (
    <Dialog
      title="Start over"
      actions={
        <>
          <Button onClick={closeDialog}>Keep working</Button>
          <Button look="danger" onClick={startOver}>
            Clear everything
          </Button>
        </>
      }
    >
      <p>This clears your bookmarks from buukie. It cannot be undone.</p>
      <p className="mt-3 text-mute">
        The bookmarks in your browser are not affected. Download your work first if you want to keep
        it.
      </p>
    </Dialog>
  )
}

const SHORTCUTS: [string, string][] = [
  ['Ctrl K', 'Find a command, folder or bookmark'],
  ['/', 'Search'],
  ['Ctrl Z, Ctrl Y', 'Undo, redo'],
  ['Ctrl S', 'Download'],
  ['Up, Down', 'Move through the list'],
  ['Enter', 'Open a folder or edit a bookmark'],
  ['Backspace', 'Go up one folder'],
  ['Space', 'Select or unselect'],
  ['Shift Up, Shift Down', 'Select several'],
  ['Ctrl A', 'Select everything in the list'],
  ['Alt Up, Alt Down', 'Move an item up or down'],
  ['M', 'Move to a folder'],
  ['T', 'Tag'],
  ['E', 'Edit'],
  ['O', 'Open the link in a new tab'],
  ['Delete', 'Delete'],
]

export function ShortcutsDialog() {
  return (
    <Dialog title="Keyboard shortcuts">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
        {SHORTCUTS.map(([keys, what]) => (
          <div key={keys} className="contents">
            <dt className="font-display">{keys}</dt>
            <dd className="text-soft">{what}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-mute">On a Mac, use Cmd in place of Ctrl.</p>
    </Dialog>
  )
}
