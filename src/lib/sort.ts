import { childrenOf, foldersUnder, getFolder } from './tree'
import type { Id, Node, Tree } from './types'
import { siteLabel } from './url'

export type SortBy = 'name' | 'newest' | 'oldest' | 'site'

export const SORTS: { id: SortBy; label: string }[] = [
  { id: 'name', label: 'Name' },
  { id: 'newest', label: 'Newest first' },
  { id: 'oldest', label: 'Oldest first' },
  { id: 'site', label: 'Site' },
]

const { compare } = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

const comparer =
  (by: SortBy) =>
  (a: Node, b: Node): number => {
    if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1
    if (a.kind === 'folder' && b.kind === 'folder' && !!a.toolbar !== !!b.toolbar) {
      return a.toolbar ? -1 : 1
    }
    if (by === 'site' && a.kind === 'link' && b.kind === 'link') {
      return compare(siteLabel(a.url), siteLabel(b.url)) || compare(a.title, b.title)
    }
    if (by === 'newest' || by === 'oldest') {
      // Undated entries go last either way.
      if (a.added === undefined || b.added === undefined) {
        return Number(a.added === undefined) - Number(b.added === undefined)
      }
      return by === 'newest' ? b.added - a.added : a.added - b.added
    }
    return compare(a.title, b.title)
  }

export const sortNodes = (nodes: Node[], by: SortBy): Node[] => [...nodes].sort(comparer(by))

export function sortFolder(tree: Tree, id: Id, by: SortBy, recursive = false): Tree {
  const targets = [id, ...(recursive ? foldersUnder(tree, id).map((f) => f.id) : [])]
  const nodes = { ...tree.nodes }
  for (const target of targets) {
    const folder = getFolder(tree, target)
    if (!folder) continue
    const children = sortNodes(childrenOf(tree, target), by).map((n) => n.id)
    nodes[target] = { ...folder, children }
  }
  return { ...tree, nodes }
}
