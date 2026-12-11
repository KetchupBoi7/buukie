import { useDraggable } from '@dnd-kit/core'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { countAll, pathLabel } from '../lib/tree'
import type { Id, Node } from '../lib/types'
import { isOpenable, siteLabel } from '../lib/url'
import {
  openDialog,
  openFolder,
  select,
  setFilter,
  setQuery,
  toggleSelected,
  useStore,
  useTree,
} from '../store/store'
import { Book, Tick } from '../ui/Pixels'
import { Button } from '../ui/ui'
import { COVERS, coverFor } from '../pixel/art'
import { deleteItems, nudge, titleOf } from './actions'
import { dropProps, useDrop } from './dnd'

const ROW = 46
const ROW_WITH_PATH = 68

function SiteIcon({ node }: { node: Node }) {
  if (node.kind === 'folder') {
    return <Book name={titleOf(node)} className="size-6 shrink-0" />
  }
  if (node.icon?.startsWith('data:image/')) {
    return <img src={node.icon} alt="" width={16} height={16} className="mx-1 size-4 shrink-0" />
  }
  const letter = siteLabel(node.url).charAt(0).toUpperCase() || '?'
  return (
    <span
      aria-hidden="true"
      style={{ background: COVERS[coverFor(letter)][1] }}
      className="grid size-6 shrink-0 place-items-center text-sm leading-none text-[#fff3d6]"
    >
      {letter}
    </span>
  )
}

function ListRow({
  node,
  index,
  top,
  height,
  cursor,
  selected,
  flat,
  count,
  onPress,
}: {
  node: Node
  index: number
  top: number
  height: number
  cursor: boolean
  selected: boolean
  flat: boolean
  count: number
  onPress: (e: MouseEvent) => void
}) {
  const tree = useTree()
  const drop = useDrop()
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: `list:${node.id}`,
    data: { id: node.id },
    disabled: node.kind === 'folder' && !!node.toolbar,
  })
  const title = titleOf(node)
  const target = drop?.area === 'list' && drop.id === node.id ? drop.where : null

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...dropProps('list', node.id)}
      id={`row-${node.id}`}
      role="row"
      aria-rowindex={index + 1}
      aria-selected={selected}
      onClick={onPress}
      onDoubleClick={() =>
        node.kind === 'folder' ? openFolder(node.id) : openDialog({ kind: 'edit', id: node.id })
      }
      style={{ height, transform: `translateY(${top}px)` }}
      className={`group absolute inset-x-0 top-0 flex cursor-default select-none items-center border-b-2 border-faint pr-2 ${
        target === 'into' ? 'bg-pick text-onpick' : selected ? 'bg-raise' : 'hover:bg-raise'
      } ${isDragging ? 'opacity-40' : ''} ${
        cursor
          ? 'group-focus-visible/grid:outline-3 group-focus-visible/grid:-outline-offset-3 group-focus-visible/grid:outline-focus'
          : ''
      }`}
    >
      {(target === 'before' || target === 'after') && (
        <span
          aria-hidden="true"
          className={`absolute inset-x-0 z-10 h-1 bg-pick ${target === 'before' ? '-top-px' : '-bottom-px'}`}
        />
      )}
      <div role="gridcell" className="shrink-0">
        <button
          type="button"
          tabIndex={-1}
          role="checkbox"
          aria-checked={selected}
          aria-label={`Select ${title}`}
          className={`group grid h-11 w-14 place-items-center ${selected || target === 'into' ? '' : 'text-mute hover:text-ink'}`}
          onClick={(e) => {
            e.stopPropagation()
            toggleSelected(node.id)
          }}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <Tick on={selected} />
        </button>
      </div>
      <div role="gridcell" className="flex min-w-0 flex-1 items-center gap-3">
        <SiteIcon node={node} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-3">
            {node.kind === 'folder' ? (
              <button
                type="button"
                tabIndex={-1}
                className="truncate hover:underline"
                onClick={(e) => {
                  e.stopPropagation()
                  openFolder(node.id)
                }}
              >
                {title}
              </button>
            ) : (
              <span className="truncate" title={node.note || undefined}>
                {title}
              </span>
            )}
            {node.kind === 'link' && node.note && (
              <span className="shrink-0 text-sm text-mute">note</span>
            )}
            {node.kind === 'link' &&
              node.tags.slice(0, 3).map((t) => (
                <span
                  key={t}
                  className="hidden max-w-32 shrink-0 truncate text-sm text-mute lg:inline"
                >
                  #{t}
                </span>
              ))}
          </div>
          {flat && (
            <div className="truncate text-sm text-mute">
              in {pathLabel(tree, node.parent ?? '')}
            </div>
          )}
        </div>
      </div>
      <div
        role="gridcell"
        className={`hidden w-52 shrink-0 truncate pl-4 text-right sm:block ${target === 'into' ? '' : 'text-mute'} group-hover:hidden group-focus-within:hidden`}
      >
        {node.kind === 'folder' ? count.toLocaleString() : siteLabel(node.url)}
      </div>
      <div
        role="gridcell"
        className="flex shrink-0 justify-end sm:hidden sm:w-52 sm:group-focus-within:flex sm:group-hover:flex"
      >
        {node.kind === 'link' && isOpenable(node.url) && (
          <a
            href={node.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            aria-label={`Open ${title} in a new tab`}
            className="mr-1 hidden px-2 pb-1.5 pt-1 text-pick underline underline-offset-4 sm:block"
            onClick={(e) => e.stopPropagation()}
          >
            Open
          </a>
        )}
        <Button
          look="quiet"
          className="!text-pick"
          tabIndex={-1}
          aria-label={`Edit ${title}`}
          onClick={(e) => {
            e.stopPropagation()
            openDialog({ kind: 'edit', id: node.id })
          }}
        >
          Edit
        </Button>
      </div>
    </div>
  )
}

function Empty({ flat }: { flat: boolean }) {
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div>
        <Book name="empty" className="mx-auto mb-4 size-16" />
        {flat ? (
          <>
            <p className="mb-2">Nothing matches.</p>
            <Button
              onClick={() => {
                setQuery('')
                setFilter('all')
              }}
            >
              Clear search
            </Button>
          </>
        ) : (
          <>
            <p className="mb-2">This folder is empty.</p>
            <p className="text-mute">Drag bookmarks onto its name on the left to fill it.</p>
          </>
        )}
      </div>
    </div>
  )
}

export function List({ nodes, flat }: { nodes: Node[]; flat: boolean }) {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const selection = useStore((s) => s.selection)
  const counts = useMemo(() => countAll(tree), [tree])
  const scroller = useRef<HTMLDivElement>(null)
  const [cursorId, setCursorId] = useState<Id | null>(null)
  /** Where a shift-selection started. */
  const anchor = useRef<Id | null>(null)
  const height = flat ? ROW_WITH_PATH : ROW

  const virtual = useVirtualizer({
    count: nodes.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => height,
    getItemKey: (i) => nodes[i]?.id ?? i,
    overscan: 8,
  })

  const indexOf = (id: Id | null) => nodes.findIndex((n) => n.id === id)
  const cursorAt = Math.max(0, indexOf(cursorId))
  const cursor = nodes[cursorAt]

  const range = (from: number, to: number) =>
    nodes.slice(Math.min(from, to), Math.max(from, to) + 1).map((n) => n.id)

  const press = (e: MouseEvent, index: number) => {
    const id = nodes[index]?.id
    if (!id) return
    setCursorId(id)
    if (e.shiftKey) {
      select(range(Math.max(0, indexOf(anchor.current)), index))
      return
    }
    anchor.current = id
    if (e.ctrlKey || e.metaKey) toggleSelected(id)
    else select(selection.size === 1 && selection.has(id) ? [] : [id])
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (!cursor || e.target !== e.currentTarget) return
    const acting = selection.size ? [...selection] : [cursor.id]
    const go = (to: number) => {
      const index = Math.max(0, Math.min(nodes.length - 1, to))
      const id = nodes[index]?.id
      if (!id) return
      if (e.shiftKey) {
        anchor.current ??= cursor.id
        select(range(Math.max(0, indexOf(anchor.current)), index))
      } else anchor.current = id
      setCursorId(id)
      virtual.scrollToIndex(index)
    }
    const page = Math.max(1, Math.floor((scroller.current?.clientHeight ?? 400) / height) - 1)
    const first = indexOf(cursorId) < 0

    const keys: Record<string, () => void> = {
      ArrowDown: () => (e.altKey ? !flat && nudge(cursor.id, 1) : go(first ? 0 : cursorAt + 1)),
      ArrowUp: () => (e.altKey ? !flat && nudge(cursor.id, -1) : go(cursorAt - 1)),
      PageDown: () => go(cursorAt + page),
      PageUp: () => go(cursorAt - page),
      Home: () => go(0),
      End: () => go(nodes.length - 1),
      ' ': () => {
        setCursorId(cursor.id)
        toggleSelected(cursor.id)
      },
      Enter: () =>
        cursor.kind === 'folder'
          ? openFolder(cursor.id)
          : openDialog({ kind: 'edit', id: cursor.id }),
      Escape: () => select([]),
      Delete: () => deleteItems(acting),
      Backspace: () => {
        const parent = tree.nodes[folder]?.parent
        if (parent) openFolder(parent)
      },
      F2: () => openDialog({ kind: 'edit', id: cursor.id }),
      e: () => openDialog({ kind: 'edit', id: cursor.id }),
      m: () => openDialog({ kind: 'move', ids: acting }),
      t: () => openDialog({ kind: 'tag', ids: acting }),
      o: () => {
        if (cursor.kind === 'link' && isOpenable(cursor.url)) {
          window.open(cursor.url, '_blank', 'noopener,noreferrer')
        }
      },
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault()
      select(nodes.map((n) => n.id))
      return
    }
    const run = keys[e.key]
    if (!run || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    run()
  }

  if (!nodes.length) {
    return (
      <div className="min-h-0 flex-1 overflow-y-auto" {...dropProps('tree', folder)}>
        <Empty flat={flat} />
      </div>
    )
  }

  return (
    <div
      ref={scroller}
      role="grid"
      aria-label="Bookmarks"
      aria-multiselectable="true"
      aria-rowcount={nodes.length}
      aria-activedescendant={cursor ? `row-${cursor.id}` : undefined}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="group/grid min-h-0 flex-1 overflow-y-auto overflow-x-hidden outline-none"
      {...dropProps('tree', folder)}
    >
      <div role="presentation" className="relative" style={{ height: virtual.getTotalSize() }}>
        {virtual.getVirtualItems().map((item) => {
          const node = nodes[item.index]
          if (!node) return null
          return (
            <ListRow
              key={node.id}
              node={node}
              index={item.index}
              top={item.start}
              height={item.size}
              cursor={node.id === cursor?.id}
              selected={selection.has(node.id)}
              flat={flat}
              count={counts[node.id] ?? 0}
              onPress={(e) => {
                press(e, item.index)
                scroller.current?.focus({ preventScroll: true })
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
