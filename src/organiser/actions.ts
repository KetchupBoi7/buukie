import { useMemo } from 'react'
import { passes, search } from '../lib/search'
import { childrenOf, getFolder, linksUnder, move, pathLabel, remove, topmost } from '../lib/tree'
import type { Id, Node, Tree } from '../lib/types'
import { commit, select, toast, useStore, useTree } from '../store/store'
import { plural } from '../ui/ui'

export const titleOf = (node: Node | undefined) => node?.title || 'Untitled'

/** "GitHub" for one thing, "3 items" for several. */
const describe = (tree: Tree, ids: Id[]) => {
  const only = ids.length === 1 ? tree.nodes[ids[0] as Id] : undefined
  return only ? `"${titleOf(only)}"` : plural(ids.length, 'item')
}

export function moveItems(ids: Iterable<Id>, target: Id, before?: Id) {
  const { tree } = useStore.getState()
  if (!tree) return
  const moving = topmost(tree, ids)
  const next = move(tree, moving, target, before)
  const sameFolder = moving.every((id) => tree.nodes[id]?.parent === target)
  const label = sameFolder
    ? `Reordered ${describe(tree, moving)}`
    : `Moved ${describe(tree, moving)} to ${pathLabel(tree, target)}`
  commit(label, next, { quiet: sameFolder })
  if (!sameFolder) select([])
}

export function deleteItems(ids: Iterable<Id>) {
  const { tree } = useStore.getState()
  if (!tree) return
  const all = topmost(tree, ids)
  const deletable = all.filter((id) => !getFolder(tree, id)?.toolbar)
  if (deletable.length < all.length) {
    toast('The bookmarks bar stays, because browsers expect one.', { error: true })
  }
  if (!deletable.length) return
  const inside = deletable.reduce((n, id) => n + linksUnder(tree, id).length, 0)
  const extra = inside ? ` and ${plural(inside, 'bookmark')} inside` : ''
  commit(`Deleted ${describe(tree, deletable)}${extra}`, remove(tree, deletable))
}

/** Moves one thing up or down among its siblings. */
export function nudge(id: Id, by: 1 | -1) {
  const { tree } = useStore.getState()
  const parent = tree?.nodes[id]?.parent
  if (!tree || !parent) return
  const siblings = childrenOf(tree, parent)
  const at = siblings.findIndex((n) => n.id === id)
  const to = at + by
  if (to < 0 || to >= siblings.length) return
  moveItems([id], parent, siblings[by === 1 ? at + 2 : to]?.id)
}

/** What the list shows: a folder's contents, search results, or a filtered set. */
export function useVisible(): { nodes: Node[]; flat: boolean } {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const query = useStore((s) => s.query.trim())
  const filter = useStore((s) => s.filter)
  return useMemo(() => {
    const flat = query !== '' || filter !== 'all'
    if (!flat) return { nodes: childrenOf(tree, folder), flat }
    const found = query ? search(tree, query) : linksUnder(tree, folder)
    const nodes =
      filter === 'all' ? found : found.filter((n) => n.kind === 'link' && passes(n, filter))
    return { nodes, flat }
  }, [tree, folder, query, filter])
}
