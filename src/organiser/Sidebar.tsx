import { useDraggable } from '@dnd-kit/core'
import { useMemo, useState, type KeyboardEvent } from 'react'
import { allTags } from '../lib/search'
import { countAll, subfolders } from '../lib/tree'
import type { Folder, Id } from '../lib/types'
import { openDialog, openFolder, setQuery, toggleExpanded, useStore, useTree } from '../store/store'
import { Book, Glyph } from '../ui/Pixels'
import { Button } from '../ui/ui'
import { titleOf } from './actions'
import { dropProps, useDrop } from './dnd'

interface Row {
  folder: Folder
  level: number
  hasChildren: boolean
  open: boolean
}

function TreeRow({
  row,
  count,
  focusable,
  onFocus,
}: {
  row: Row
  count: number
  focusable: boolean
  onFocus: () => void
}) {
  const { folder, level, hasChildren, open } = row
  const current = useStore((s) => s.folder === folder.id && !s.query)
  const isRoot = folder.parent === null
  const drop = useDrop()
  const target = drop?.id === folder.id && drop.where === 'into' && drop.area === 'tree'
  const { setNodeRef, listeners } = useDraggable({
    id: `tree:${folder.id}`,
    data: { id: folder.id },
    disabled: isRoot || !!folder.toolbar,
  })

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...dropProps('tree', folder.id)}
      id={`tree-${folder.id}`}
      role="treeitem"
      aria-level={level + 1}
      aria-expanded={hasChildren ? open : undefined}
      aria-selected={current}
      tabIndex={focusable ? 0 : -1}
      onFocus={onFocus}
      onClick={() => openFolder(folder.id)}
      style={{ paddingLeft: `${level * 1.1 + 0.5}rem` }}
      className={`flex cursor-pointer select-none items-center gap-2 py-1 pr-3 -outline-offset-2 ${
        target
          ? 'bg-pick text-onpick'
          : current
            ? 'bg-raise text-ink shadow-[inset_4px_0_0_var(--pick)]'
            : 'text-soft hover:bg-raise hover:text-ink'
      }`}
    >
      <span
        aria-hidden="true"
        className="grid h-6 w-4 shrink-0 place-items-center"
        onClick={(e) => {
          if (!hasChildren || isRoot) return
          e.stopPropagation()
          toggleExpanded(folder.id)
        }}
      >
        {hasChildren && <Glyph name="right" className={`h-3 ${open ? 'rotate-90' : ''}`} />}
      </span>
      <Book name={titleOf(folder)} className="size-5 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{titleOf(folder)}</span>
      <span className={target ? '' : 'text-mute'}>{count.toLocaleString()}</span>
    </div>
  )
}

function FolderTree() {
  const tree = useTree()
  const expanded = useStore((s) => s.expanded)
  const current = useStore((s) => s.folder)
  const [focused, setFocused] = useState<Id | null>(null)
  const counts = useMemo(() => countAll(tree), [tree])

  const rows = useMemo(() => {
    const out: Row[] = []
    const visit = (folder: Folder, level: number) => {
      const children = subfolders(tree, folder.id)
      const open = level === 0 || expanded.has(folder.id)
      out.push({ folder, level, hasChildren: children.length > 0, open })
      if (open) for (const child of children) visit(child, level + 1)
    }
    visit(tree.nodes[tree.root] as Folder, 0)
    return out
  }, [tree, expanded])

  const shown = (id: Id | null) => id !== null && rows.some((r) => r.folder.id === id)
  const tabStop = shown(focused) ? focused : shown(current) ? current : tree.root

  const onKeyDown = (e: KeyboardEvent) => {
    const at = rows.findIndex((r) => r.folder.id === tabStop)
    const row = rows[at]
    if (!row || e.ctrlKey || e.metaKey || e.altKey) return
    const go = (i: number) => {
      const id = rows[Math.max(0, Math.min(rows.length - 1, i))]?.folder.id
      if (id) document.getElementById(`tree-${id}`)?.focus()
    }
    const keys: Record<string, () => void> = {
      ArrowDown: () => go(at + 1),
      ArrowUp: () => go(at - 1),
      Home: () => go(0),
      End: () => go(rows.length - 1),
      ArrowRight: () =>
        row.hasChildren && (row.open ? go(at + 1) : toggleExpanded(row.folder.id, true)),
      ArrowLeft: () =>
        row.open && row.hasChildren && row.level > 0
          ? toggleExpanded(row.folder.id, false)
          : go(rows.findIndex((r) => r.folder.id === row.folder.parent)),
      Enter: () => openFolder(row.folder.id),
      ' ': () => openFolder(row.folder.id),
      F2: () => row.level > 0 && openDialog({ kind: 'edit', id: row.folder.id }),
    }
    const run = keys[e.key]
    if (!run) return
    e.preventDefault()
    run()
  }

  return (
    <div role="tree" aria-label="Folders" onKeyDown={onKeyDown}>
      {rows.map((row) => (
        <TreeRow
          key={row.folder.id}
          row={row}
          count={counts[row.folder.id] ?? 0}
          focusable={row.folder.id === tabStop}
          onFocus={() => setFocused(row.folder.id)}
        />
      ))}
    </div>
  )
}

function Tags() {
  const tree = useTree()
  const query = useStore((s) => s.query)
  const tags = useMemo(() => allTags(tree), [tree])
  if (!tags.length) return null
  return (
    <section aria-labelledby="tags-title" className="mt-6 px-3">
      <h2 id="tags-title" className="mb-1 font-display text-2xl leading-none">
        Tags
      </h2>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {tags.slice(0, 40).map(({ tag, count }) => {
          const on = query === `tag:${tag}`
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={on}
              onClick={() => setQuery(on ? '' : `tag:${tag}`)}
              className={`max-w-full truncate px-1 ${on ? 'bg-pick text-onpick' : 'text-soft hover:text-ink hover:underline'}`}
            >
              #{tag} <span className={on ? '' : 'text-mute'}>{count}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function Sidebar() {
  const saved = useStore((s) => s.draftSaved)
  return (
    <nav aria-label="Folders and tools" className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto py-3">
        <FolderTree />
        <Tags />
      </div>
      <div className="flex flex-wrap gap-1 border-t-4 border-night p-3">
        <Button
          look="primary"
          className="w-[calc(100%-6px)]"
          onClick={() => openDialog({ kind: 'organise' })}
        >
          Auto-organise
        </Button>
        <Button className="w-[calc(100%-6px)]" onClick={() => openDialog({ kind: 'add' })}>
          Add bookmarks
        </Button>
        <Button className="flex-1" onClick={() => openDialog({ kind: 'clean' })}>
          Clean up
        </Button>
        <Button className="flex-1" onClick={() => openDialog({ kind: 'start-over' })}>
          Start over
        </Button>
        <p className="mt-1 text-sm text-mute">
          {saved
            ? 'Your work is saved in this browser only.'
            : 'This browser blocked saving. Download before you close the tab.'}
        </p>
      </div>
    </nav>
  )
}
