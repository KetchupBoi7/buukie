import { linksUnder, walk } from './tree'
import type { Id, Link, Node, Tree } from './types'
import { siteLabel } from './url'

const has = (text: string, term: string) => text.toLowerCase().includes(term)

/**
 * Plain words match title, link, tags and note. Also understands
 * tag:name (or #name) and site:name.
 */
export function search(tree: Tree, query: string, from: Id = tree.root): Node[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const matches = (node: Node) =>
    terms.every((term) => {
      if (node.kind === 'folder') return has(node.title, term)
      const tag = /^(?:tag:|#)(.+)/.exec(term)?.[1]
      if (tag) return node.tags.some((t) => has(t, tag))
      const site = /^site:(.+)/.exec(term)?.[1]
      if (site) return has(siteLabel(node.url), site)
      return (
        has(node.title, term) ||
        has(node.url, term) ||
        has(node.note, term) ||
        node.tags.some((t) => has(t, term))
      )
    })
  return [...walk(tree, from)].filter(matches)
}

export const allTags = (tree: Tree): { tag: string; count: number }[] => {
  const counts = new Map<string, number>()
  for (const link of linksUnder(tree)) {
    for (const tag of link.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

export type Filter = 'all' | 'tagged' | 'untagged' | 'noted'

export const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Everything' },
  { id: 'tagged', label: 'With tags' },
  { id: 'untagged', label: 'Without tags' },
  { id: 'noted', label: 'With notes' },
]

export const passes = (link: Link, filter: Filter): boolean =>
  filter === 'all' ||
  (filter === 'tagged' && link.tags.length > 0) ||
  (filter === 'untagged' && link.tags.length === 0) ||
  (filter === 'noted' && link.note !== '')
