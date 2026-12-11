import { childrenOf, foldersUnder, linksUnder, remove, updateMany } from './tree'
import type { Folder, Id, Link, Tree } from './types'
import { stripTracking, urlKey } from './url'

export interface DuplicateGroup {
  key: string
  links: Link[]
  /** The one to keep unless the person picks another. */
  keep: Id
}

const score = (l: Link) =>
  l.tags.length * 2 + (l.note ? 2 : 0) + (l.url.startsWith('https:') ? 1 : 0)

export function findDuplicates(tree: Tree): DuplicateGroup[] {
  const groups = new Map<string, Link[]>()
  for (const link of linksUnder(tree)) {
    const key = urlKey(link.url)
    const group = groups.get(key)
    if (group) group.push(link)
    else groups.set(key, [link])
  }
  return [...groups]
    .filter(([, links]) => links.length > 1)
    .map(([key, links]) => {
      // Keep the one with the most work put into it, then the oldest.
      const age = (l: Link) => l.added ?? Number.MAX_SAFE_INTEGER
      const best = [...links].sort((a, b) => score(b) - score(a) || age(a) - age(b))[0] as Link
      return { key, links, keep: best.id }
    })
}

/** Keeps one link per group and gives it the tags and note of the ones removed. */
export function removeDuplicates(tree: Tree, groups: DuplicateGroup[]): Tree {
  const patches: Record<Id, Partial<Link>> = {}
  const gone: Id[] = []
  for (const { links, keep } of groups) {
    const kept = links.find((l) => l.id === keep)
    if (!kept) continue
    const others = links.filter((l) => l.id !== keep)
    patches[keep] = {
      tags: [...new Set([...kept.tags, ...others.flatMap((l) => l.tags)])],
      note: kept.note || others.find((l) => l.note)?.note || '',
    }
    gone.push(...others.map((l) => l.id))
  }
  return remove(updateMany(tree, patches), gone)
}

/** Folders with no links anywhere inside. The bookmarks bar always stays. */
export function findEmptyFolders(tree: Tree): Folder[] {
  const hasLink = (id: Id): boolean =>
    childrenOf(tree, id).some((n) => n.kind === 'link' || hasLink(n.id))
  return foldersUnder(tree).filter((f) => !f.toolbar && !hasLink(f.id))
}

export interface TrackedLink {
  link: Link
  cleaned: string
}

export const findTracked = (tree: Tree): TrackedLink[] =>
  linksUnder(tree)
    .map((link) => ({ link, cleaned: stripTracking(link.url) }))
    .filter(({ link, cleaned }) => cleaned !== link.url)

export const cleanTracked = (tree: Tree, found = findTracked(tree)): Tree =>
  updateMany(
    tree,
    Object.fromEntries(found.map(({ link, cleaned }) => [link.id, { url: cleaned }])),
  )
