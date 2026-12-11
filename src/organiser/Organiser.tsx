import { useEffect, useRef, useState } from 'react'
import { FILTERS, type Filter } from '../lib/search'
import { pathTo } from '../lib/tree'
import {
  goHome,
  openDialog,
  openFolder,
  redo,
  select,
  setFilter,
  setQuery,
  undo,
  useStore,
  useTree,
} from '../store/store'
import { Glyph } from '../ui/Pixels'
import { Button, plural } from '../ui/ui'
import { deleteItems, titleOf, useVisible } from './actions'
import { Dialogs } from './dialogs/Dialogs'
import { DragArea } from './dnd'
import { List } from './List'
import { Sidebar } from './Sidebar'

const typing = (el: EventTarget | null) =>
  el instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)

function useShortcuts(focusSearch: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      const key = e.key.toLowerCase()
      const open = useStore.getState().dialog
      if (mod && key === 'k') {
        e.preventDefault()
        if (!open) openDialog({ kind: 'palette' })
        return
      }
      if (open || typing(e.target)) return
      const run =
        mod && key === 'z'
          ? e.shiftKey
            ? redo
            : undo
          : mod && key === 'y'
            ? redo
            : mod && key === 's'
              ? () => openDialog({ kind: 'download' })
              : !mod && key === '/'
                ? focusSearch
                : !mod && key === '?'
                  ? () => openDialog({ kind: 'shortcuts' })
                  : null
      if (!run) return
      e.preventDefault()
      run()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [focusSearch])
}

function Header({ searchRef }: { searchRef: React.RefObject<HTMLInputElement | null> }) {
  const query = useStore((s) => s.query)
  const canUndo = useStore((s) => s.past.length > 0)
  const canRedo = useStore((s) => s.future.length > 0)
  return (
    <header className="wood plank flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
      <button
        type="button"
        onClick={goHome}
        className="font-display text-4xl leading-none text-candle hover:underline"
      >
        buukie
      </button>
      <div className="paper pixel-edge order-last mx-1 flex w-full min-w-0 items-center has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-candle md:order-none md:w-auto md:flex-1">
        <Glyph name="search" className="ml-3 size-4 shrink-0 text-mute" />
        <input
          ref={searchRef}
          type="search"
          aria-label="Search bookmarks"
          placeholder="Search everything, or try tag:name or site:name"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full min-w-0 bg-transparent px-3 py-1 placeholder:text-mute focus-visible:outline-none"
        />
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button onClick={undo} disabled={!canUndo}>
          Undo
        </Button>
        <Button className="max-sm:hidden" onClick={redo} disabled={!canRedo}>
          Redo
        </Button>
        <Button look="primary" onClick={() => openDialog({ kind: 'download' })}>
          Download
        </Button>
      </div>
    </header>
  )
}

function FolderBar({ shown, flat }: { shown: number; flat: boolean }) {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const filter = useStore((s) => s.filter)
  const query = useStore((s) => s.query)
  const path = pathTo(tree, folder)
  const isRoot = folder === tree.root
  const isBar = tree.nodes[folder]?.kind === 'folder' && path.at(-1)?.toolbar

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-4 border-faint px-4 py-2">
      <nav aria-label="Where you are" className="min-w-64 flex-1">
        {query.trim() ? (
          <h1 className="font-display text-3xl leading-none">{plural(shown, 'result')}</h1>
        ) : (
          <h1 className="flex min-w-0 flex-wrap items-baseline gap-x-2">
            {path.map((f, i) =>
              i === path.length - 1 ? (
                <span key={f.id} className="truncate font-display text-3xl leading-none">
                  {titleOf(f)}
                </span>
              ) : (
                <span key={f.id} className="flex gap-2">
                  <button
                    type="button"
                    className="text-mute hover:text-ink hover:underline"
                    onClick={() => openFolder(f.id)}
                  >
                    {titleOf(f)}
                  </button>
                  <span aria-hidden="true" className="text-line">
                    /
                  </span>
                </span>
              ),
            )}
          </h1>
        )}
      </nav>
      <div className="flex flex-wrap items-center gap-1">
        <select
          aria-label="Show"
          value={filter}
          onChange={(e) => setFilter(e.target.value as Filter)}
          className="border-2 border-line bg-ground px-2 py-1"
        >
          {FILTERS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
        {!flat && (
          <>
            <Button onClick={() => openDialog({ kind: 'sort' })}>Sort</Button>
            <Button onClick={() => openDialog({ kind: 'new-folder' })}>New folder</Button>
            <Button onClick={() => openDialog({ kind: 'new-link' })}>New bookmark</Button>
            {!isRoot && (
              <Button onClick={() => openDialog({ kind: 'edit', id: folder })}>Rename</Button>
            )}
            {!isRoot && !isBar && (
              <>
                <Button onClick={() => openDialog({ kind: 'merge', id: folder })}>Merge</Button>
                <Button look="danger" onClick={() => deleteItems([folder])}>
                  Delete folder
                </Button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function SelectionBar() {
  const selection = useStore((s) => s.selection)
  if (!selection.size) return null
  const ids = [...selection]
  return (
    <div
      role="toolbar"
      aria-label="Selected items"
      className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t-4 border-pick bg-raise px-4 py-2"
    >
      <span className="mr-auto">{selection.size.toLocaleString()} selected</span>
      <Button onClick={() => openDialog({ kind: 'move', ids })}>Move</Button>
      <Button onClick={() => openDialog({ kind: 'tag', ids })}>Tag</Button>
      <Button look="danger" onClick={() => deleteItems(ids)}>
        Delete
      </Button>
      <Button look="quiet" onClick={() => select([])}>
        Clear
      </Button>
    </div>
  )
}

function StatusBar({ count }: { count: number }) {
  return (
    <div className="wood hidden items-center gap-4 px-4 py-1 text-sm text-mute md:flex">
      <span>{plural(count, 'item')}</span>
      <button
        type="button"
        className="ml-auto hover:text-ink"
        onClick={() => openDialog({ kind: 'palette' })}
      >
        Ctrl K for commands
      </button>
      <button
        type="button"
        className="hover:text-ink"
        onClick={() => openDialog({ kind: 'shortcuts' })}
      >
        ? for shortcuts
      </button>
    </div>
  )
}

export default function Organiser() {
  const searchRef = useRef<HTMLInputElement>(null)
  const [focusSearch] = useState(() => () => searchRef.current?.focus())
  const [showFolders, setShowFolders] = useState(false)
  const folder = useStore((s) => s.folder)
  const { nodes, flat } = useVisible()
  useShortcuts(focusSearch)

  // On a phone, choosing a folder goes straight to what is inside it.
  const [lastFolder, setLastFolder] = useState(folder)
  if (folder !== lastFolder) {
    setLastFolder(folder)
    setShowFolders(false)
  }

  return (
    <div className="wood flex h-dvh flex-col">
      <Header searchRef={searchRef} />
      <DragArea flat={flat}>
        <div className="flex min-h-0 flex-1">
          <aside
            className={`w-full shrink-0 flex-col border-r-4 border-night md:flex md:w-72 ${showFolders ? 'flex' : 'hidden'}`}
          >
            <Sidebar />
          </aside>
          <main
            className={`paper min-w-0 flex-1 flex-col md:flex ${showFolders ? 'hidden' : 'flex'}`}
            aria-label="Bookmarks in this folder"
          >
            <FolderBar shown={nodes.length} flat={flat} />
            <List key={flat ? 'flat' : folder} nodes={nodes} flat={flat} />
            <SelectionBar />
            <StatusBar count={nodes.length} />
          </main>
        </div>
      </DragArea>
      <div className="border-t-4 border-night p-2 text-center md:hidden">
        <Button onClick={() => setShowFolders(!showFolders)}>
          {showFolders ? 'Show bookmarks' : 'Show folders and tools'}
        </Button>
      </div>
      <Dialogs />
    </div>
  )
}
