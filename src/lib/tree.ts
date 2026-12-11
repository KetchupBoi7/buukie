import type { Folder, Id, Link, Node, Tree } from './types'

let counter = 0
export const newId = (): Id => `${Date.now().toString(36)}-${(counter++).toString(36)}`

export const nowSeconds = () => Math.floor(Date.now() / 1000)

export const makeFolder = (
  title: string,
  parent: Id | null,
  rest: Partial<Folder> = {},
): Folder => ({
  kind: 'folder',
  id: newId(),
  parent,
  title,
  children: [],
  extra: {},
  ...rest,
})

export const makeLink = (
  title: string,
  url: string,
  parent: Id,
  rest: Partial<Link> = {},
): Link => ({
  kind: 'link',
  id: newId(),
  parent,
  title,
  url,
  tags: [],
  note: '',
  extra: {},
  ...rest,
})

/** Collects nodes while parsing, then hands back a finished Tree. */
export class TreeBuilder {
  private nodes: Record<Id, Node> = {}
  readonly root: Id

  constructor() {
    const root = makeFolder('All bookmarks', null)
    this.root = root.id
    this.nodes[root.id] = root
  }

  private attach<T extends Node>(node: T, parent: Id): T {
    this.nodes[node.id] = node
    ;(this.nodes[parent] as Folder).children.push(node.id)
    return node
  }

  folder(title: string, parent: Id, rest: Partial<Folder> = {}) {
    return this.attach(makeFolder(title, parent, rest), parent)
  }

  link(title: string, url: string, parent: Id, rest: Partial<Link> = {}) {
    return this.attach(makeLink(title, url, parent, rest), parent)
  }

  /** Finds or creates nested folders, e.g. ["Dev", "CSS"]. */
  path(names: string[]): Id {
    let at = this.root
    for (const name of names) {
      const existing = (this.nodes[at] as Folder).children
        .map((id) => this.nodes[id])
        .find((n) => n?.kind === 'folder' && n.title === name)
      at = existing?.id ?? this.folder(name, at).id
    }
    return at
  }

  build(): Tree {
    return { root: this.root, nodes: this.nodes }
  }
}

export const emptyTree = (): Tree => new TreeBuilder().build()

export const getFolder = (tree: Tree, id: Id): Folder | undefined => {
  const node = tree.nodes[id]
  return node?.kind === 'folder' ? node : undefined
}

export const childrenOf = (tree: Tree, id: Id): Node[] =>
  (getFolder(tree, id)?.children ?? []).flatMap((c) => tree.nodes[c] ?? [])

export const subfolders = (tree: Tree, id: Id): Folder[] =>
  childrenOf(tree, id).filter((n) => n.kind === 'folder')

/** Every node under `id`, depth first, in order. Does not include `id` itself. */
export function* walk(tree: Tree, id: Id = tree.root): Generator<Node> {
  for (const child of childrenOf(tree, id)) {
    yield child
    if (child.kind === 'folder') yield* walk(tree, child.id)
  }
}

export const linksUnder = (tree: Tree, id: Id = tree.root): Link[] =>
  [...walk(tree, id)].filter((n) => n.kind === 'link')

export const foldersUnder = (tree: Tree, id: Id = tree.root): Folder[] =>
  [...walk(tree, id)].filter((n) => n.kind === 'folder')

/** Link count for every folder in one pass. */
export const countAll = (tree: Tree): Record<Id, number> => {
  const counts: Record<Id, number> = {}
  const visit = (id: Id): number => {
    let total = 0
    for (const child of childrenOf(tree, id)) {
      total += child.kind === 'link' ? 1 : visit(child.id)
    }
    counts[id] = total
    return total
  }
  visit(tree.root)
  return counts
}

/** Folders from the top down to `id`, root included. */
export const pathTo = (tree: Tree, id: Id): Folder[] => {
  const path: Folder[] = []
  let at: Id | null = id
  while (at) {
    const node: Node | undefined = tree.nodes[at]
    if (!node) break
    if (node.kind === 'folder') path.unshift(node)
    at = node.parent
  }
  return path
}

export const pathLabel = (tree: Tree, id: Id): string => {
  const names = pathTo(tree, id)
    .slice(1)
    .map((f) => f.title || 'Untitled')
  return names.length ? names.join(' / ') : 'All bookmarks'
}

export const isInside = (tree: Tree, id: Id, ancestor: Id): boolean => {
  let at: Id | null = id
  while (at) {
    if (at === ancestor) return true
    at = tree.nodes[at]?.parent ?? null
  }
  return false
}

/** Drops ids whose parent folder is also in the list, so nothing is handled twice. */
export const topmost = (tree: Tree, ids: Iterable<Id>): Id[] => {
  const set = new Set(ids)
  return [...set].filter((id) => {
    let at = tree.nodes[id]?.parent ?? null
    while (at) {
      if (set.has(at)) return false
      at = tree.nodes[at]?.parent ?? null
    }
    return id !== tree.root && id in tree.nodes
  })
}

const withNodes = (tree: Tree, changes: Record<Id, Node>): Tree => ({
  ...tree,
  nodes: { ...tree.nodes, ...changes },
})

export const updateMany = (
  tree: Tree,
  patches: Record<Id, Partial<Link> | Partial<Folder>>,
): Tree => {
  const changes: Record<Id, Node> = {}
  for (const [id, patch] of Object.entries(patches)) {
    const node = tree.nodes[id]
    if (node) changes[id] = { ...node, ...patch } as Node
  }
  return withNodes(tree, changes)
}

export const updateNode = (tree: Tree, id: Id, patch: Partial<Link> | Partial<Folder>): Tree =>
  updateMany(tree, { [id]: patch })

export const insert = (tree: Tree, node: Node, parent: Id): Tree => {
  const folder = getFolder(tree, parent)
  if (!folder) return tree
  return withNodes(tree, {
    [node.id]: { ...node, parent } as Node,
    [parent]: { ...folder, children: [...folder.children, node.id] },
  })
}

export const addFolder = (tree: Tree, title: string, parent: Id): { tree: Tree; id: Id } => {
  const folder = makeFolder(title, parent, { added: nowSeconds() })
  return { tree: insert(tree, folder, parent), id: folder.id }
}

/**
 * Moves nodes into `target`. `before` is the sibling they land in front of;
 * leave it out to append. Folders are never moved into themselves.
 */
export const move = (tree: Tree, ids: Iterable<Id>, target: Id, before?: Id): Tree => {
  if (!getFolder(tree, target)) return tree
  const moving = topmost(tree, ids).filter((id) => !isInside(tree, target, id))
  if (!moving.length) return tree

  const set = new Set(moving)
  const changes: Record<Id, Node> = {}
  const current = (id: Id) => (changes[id] ?? tree.nodes[id]) as Folder

  // Where to land, worked out before anything is taken out of the list.
  let anchor = before
  if (anchor && set.has(anchor)) {
    const siblings = current(target).children
    anchor = siblings.slice(siblings.indexOf(anchor)).find((id) => !set.has(id))
  }

  for (const parent of new Set(moving.map((id) => tree.nodes[id]?.parent as Id))) {
    const folder = current(parent)
    changes[parent] = { ...folder, children: folder.children.filter((c) => !set.has(c)) }
  }
  const dest = current(target)
  const at = anchor ? dest.children.indexOf(anchor) : -1
  const children = [...dest.children]
  children.splice(at < 0 ? children.length : at, 0, ...moving)
  changes[target] = { ...dest, children }
  for (const id of moving) changes[id] = { ...current(id), parent: target } as Node
  return withNodes(tree, changes)
}

export const remove = (tree: Tree, ids: Iterable<Id>): Tree => {
  const top = topmost(tree, ids)
  if (!top.length) return tree
  const gone = new Set(top.flatMap((id) => [id, ...[...walk(tree, id)].map((n) => n.id)]))
  const nodes = Object.fromEntries(Object.entries(tree.nodes).filter(([id]) => !gone.has(id)))
  for (const parent of new Set(top.map((id) => tree.nodes[id]?.parent as Id))) {
    const folder = nodes[parent] as Folder
    nodes[parent] = { ...folder, children: folder.children.filter((c) => !gone.has(c)) }
  }
  return { ...tree, nodes }
}

/** Empties `source` into `target`, then removes `source`. */
export const mergeFolders = (tree: Tree, source: Id, target: Id): Tree => {
  const folder = getFolder(tree, source)
  if (!folder || source === tree.root || isInside(tree, target, source)) return tree
  return remove(move(tree, folder.children, target), [source])
}

/** Adds `other` into `tree`. Folders with the same name in the same place are combined. */
export const mergeTrees = (tree: Tree, other: Tree): Tree => {
  const nodes: Record<Id, Node> = { ...tree.nodes }
  const copy = (from: Id, to: Id) => {
    const dest = nodes[to] as Folder
    const children = [...dest.children]
    const deeper: [Id, Id][] = []
    for (const child of childrenOf(other, from)) {
      if (child.kind === 'link') {
        const link = { ...child, id: newId(), parent: to }
        nodes[link.id] = link
        children.push(link.id)
        continue
      }
      const twin = children
        .map((id) => nodes[id])
        .find(
          (n) =>
            n?.kind === 'folder' &&
            ((n.toolbar && child.toolbar) || n.title.toLowerCase() === child.title.toLowerCase()),
        )
      if (twin) {
        deeper.push([child.id, twin.id])
        continue
      }
      const folder: Folder = { ...child, id: newId(), parent: to, children: [] }
      nodes[folder.id] = folder
      children.push(folder.id)
      deeper.push([child.id, folder.id])
    }
    nodes[to] = { ...dest, children }
    for (const [a, b] of deeper) copy(a, b)
  }
  copy(other.root, tree.root)
  return { ...tree, nodes }
}
