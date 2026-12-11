import { splitTags } from './html'
import { TreeBuilder, childrenOf } from './tree'
import type { Id, Tree } from './types'

type Raw = Record<string, unknown>

const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown): string => (typeof v === 'string' ? v : '')
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isRaw) : [])
const positive = (n: number) => (Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined)

/** Chrome counts microseconds from 1601. */
const chromeTime = (v: unknown) => positive(Number(v) / 1e6 - 11644473600)
const firefoxTime = (v: unknown) => positive(Number(v) / 1e6)
const isoTime = (v: unknown) => positive(Date.parse(str(v)) / 1000)
const imageOnly = (v: unknown) => (str(v).startsWith('data:image/') ? { icon: str(v) } : {})

function fromChrome(roots: Raw): Tree {
  const b = new TreeBuilder()
  const fill = (node: Raw, parent: Id) => {
    for (const child of list(node.children)) {
      const added = chromeTime(child.date_added)
      if (child.type === 'folder') {
        fill(child, b.folder(str(child.name), parent, { added }).id)
      } else if (str(child.url)) {
        b.link(str(child.name), str(child.url), parent, { added })
      }
    }
  }
  for (const [key, root] of Object.entries(roots)) {
    if (!isRaw(root) || !Array.isArray(root.children)) continue
    const bar = key === 'bookmark_bar'
    if (!bar && !root.children.length) continue
    fill(root, b.folder(str(root.name) || key, b.root, bar ? { toolbar: true } : {}).id)
  }
  return b.build()
}

const FIREFOX_ROOTS: Record<string, string> = {
  menu________: 'Bookmarks menu',
  toolbar_____: 'Bookmarks toolbar',
  unfiled_____: 'Other bookmarks',
  mobile______: 'Mobile bookmarks',
}

function fromFirefox(root: Raw): Tree {
  const b = new TreeBuilder()
  const fill = (node: Raw, parent: Id) => {
    for (const child of list(node.children)) {
      const guid = str(child.guid)
      const added = firefoxTime(child.dateAdded)
      if (child.type === 'text/x-moz-place-container') {
        if (FIREFOX_ROOTS[guid] && !list(child.children).length) continue
        const folder = b.folder(FIREFOX_ROOTS[guid] ?? str(child.title), parent, {
          added,
          modified: firefoxTime(child.lastModified),
          ...(guid === 'toolbar_____' ? { toolbar: true } : {}),
        })
        fill(child, folder.id)
      } else if (str(child.uri) && !str(child.uri).startsWith('place:')) {
        b.link(str(child.title) || str(child.uri), str(child.uri), parent, {
          added,
          tags: splitTags(str(child.tags)),
          ...imageOnly(child.iconUri),
        })
      }
    }
  }
  fill(root, b.root)
  return b.build()
}

/** Our own nested format, and flat lists from read-later apps. */
function fromItems(items: Raw[]): Tree {
  const b = new TreeBuilder()
  const add = (item: Raw, parent: Id) => {
    const children = item.children ?? item.items
    const url = str(item.url) || str(item.href) || str(item.link)
    if (url) {
      const folder = str(item.folder)
        .split(/\s*\/\s*/)
        .filter(Boolean)
      const tags = Array.isArray(item.tags) ? item.tags.map(str).join(',') : str(item.tags)
      const title = str(item.title) || str(item.name) || str(item.description) || url
      b.link(title, url, folder.length ? b.path(folder) : parent, {
        tags: splitTags(tags),
        note: str(item.note) || str(item.extended),
        added: isoTime(item.added ?? item.created ?? item.time),
        ...imageOnly(item.icon),
      })
    } else if (Array.isArray(children)) {
      const folder = b.folder(str(item.title) || str(item.name), parent, {
        added: isoTime(item.added),
        ...(item.toolbar === true ? { toolbar: true } : {}),
      })
      for (const child of list(children)) add(child, folder.id)
    }
  }
  for (const item of items) add(item, b.root)
  return b.build()
}

export function parseJson(text: string): Tree {
  const data: unknown = JSON.parse(text)
  if (Array.isArray(data)) return fromItems(list(data))
  if (!isRaw(data)) return fromItems([])
  if (isRaw(data.roots)) return fromChrome(data.roots)
  if (data.type === 'text/x-moz-place-container') return fromFirefox(data)
  return fromItems(list(data.bookmarks ?? data.items ?? data.children))
}

export function toJson(tree: Tree, from: Id = tree.root): string {
  const date = (s?: number) => (s ? { added: new Date(s * 1000).toISOString() } : {})
  const dump = (id: Id): unknown[] =>
    childrenOf(tree, id).map((n) =>
      n.kind === 'folder'
        ? {
            title: n.title,
            ...date(n.added),
            ...(n.toolbar ? { toolbar: true } : {}),
            children: dump(n.id),
          }
        : {
            title: n.title,
            url: n.url,
            ...date(n.added),
            ...(n.tags.length ? { tags: n.tags } : {}),
            ...(n.note ? { note: n.note } : {}),
            ...(n.icon ? { icon: n.icon } : {}),
          },
    )
  return `${JSON.stringify({ app: 'buukie', version: 1, bookmarks: dump(from) }, null, 2)}\n`
}
