import { TreeBuilder, childrenOf } from './tree'
import type { Folder, Id, Link, Tree } from './types'

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

const fromCode = (code: number, original: string) =>
  code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : original

export const decode = (text: string): string =>
  text.replace(/&(#x[\da-f]+|#\d+|[a-z][a-z\d]*);/gi, (whole, body: string) => {
    if (/^#x/i.test(body)) return fromCode(parseInt(body.slice(2), 16), whole)
    if (body.startsWith('#')) return fromCode(Number(body.slice(1)), whole)
    const known = ENTITIES[body.toLowerCase()]
    if (known) return known
    // Rare named entities: the browser decodes them. The pattern above means no markup gets in.
    return new DOMParser().parseFromString(whole, 'text/html').body.textContent || whole
  })

export const encode = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const parseAttrs = (source: string): Record<string, string> => {
  const attrs: Record<string, string> = {}
  for (const m of source.matchAll(/([\w:-]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+))?/g)) {
    const raw = m[2] ?? ''
    attrs[(m[1] ?? '').toUpperCase()] = decode(/^["']/.test(raw) ? raw.slice(1, -1) : raw)
  }
  return attrs
}

export const splitTags = (text: string | undefined): string[] => [
  ...new Set(
    (text ?? '')
      .split(/[,;|]/)
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean),
  ),
]

const seconds = (value: string | undefined): number | undefined => {
  const n = Number(value)
  if (!value || !Number.isFinite(n) || n <= 0) return undefined
  // Some exporters write milliseconds or microseconds.
  return Math.floor(n > 1e14 ? n / 1e6 : n > 1e11 ? n / 1e3 : n)
}

const plain = (text: string) =>
  decode(text.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim()

const TAG = /<(\/?)(DL|H3|A|DD)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi
const CLOSE: Record<string, RegExp> = { H3: /<\/h3\s*>/gi, A: /<\/a\s*>/gi }
const NOTE_END = /<\/?(?:dt|dl|dd|h3|a|hr|p)\b|$/gi

/**
 * Reads the "Netscape bookmark file" every browser exports. It is not valid HTML
 * (nothing is closed properly), so we scan the tags ourselves and build nothing
 * in the page: titles stay plain text and no markup from the file can run.
 */
export function parseHtml(text: string): Tree {
  const b = new TreeBuilder()
  const stack: Id[] = [b.root]
  let pending: Folder | null = null
  let lastLink: Link | null = null
  const top = () => stack[stack.length - 1] ?? b.root

  const tag = new RegExp(TAG)
  let m: RegExpExecArray | null
  while ((m = tag.exec(text))) {
    const closing = m[1] === '/'
    const name = (m[2] ?? '').toUpperCase()

    if (name === 'DL') {
      if (closing) {
        if (stack.length > 1) stack.pop()
      } else {
        stack.push(pending?.id ?? top())
      }
      pending = null
      continue
    }
    if (closing) continue

    if (name === 'DD') {
      const until = new RegExp(NOTE_END)
      until.lastIndex = tag.lastIndex
      const end = until.exec(text)?.index ?? text.length
      if (lastLink) lastLink.note = plain(text.slice(tag.lastIndex, end))
      continue
    }

    const close = new RegExp(CLOSE[name] as RegExp)
    close.lastIndex = tag.lastIndex
    const end = close.exec(text)
    const title = plain(text.slice(tag.lastIndex, end?.index ?? tag.lastIndex))
    if (end) tag.lastIndex = close.lastIndex

    const attrs = parseAttrs(m[3] ?? '')
    if (name === 'H3') {
      const { ADD_DATE, LAST_MODIFIED, PERSONAL_TOOLBAR_FOLDER, ...extra } = attrs
      pending = b.folder(title, top(), {
        added: seconds(ADD_DATE),
        modified: seconds(LAST_MODIFIED),
        ...(PERSONAL_TOOLBAR_FOLDER?.toLowerCase() === 'true' ? { toolbar: true } : {}),
        extra,
      })
      lastLink = null
    } else {
      const { HREF, ADD_DATE, ICON, TAGS, ...extra } = attrs
      if (!HREF || /^place:/i.test(HREF)) continue
      lastLink = b.link(title, HREF, top(), {
        added: seconds(ADD_DATE),
        ...(ICON ? { icon: ICON } : {}),
        tags: splitTags(TAGS),
        extra,
      })
    }
  }
  return b.build()
}

const attr = (name: string, value: string | number | undefined) =>
  value === undefined || value === '' ? '' : ` ${name}="${encode(String(value))}"`

const extras = (extra: Record<string, string>) =>
  Object.entries(extra)
    .map(([k, v]) => attr(k, v))
    .join('')

/** Writes the file every browser can import. Pass a folder id to export only that folder. */
export function toHtml(tree: Tree, from: Id = tree.root): string {
  const out = [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<!-- This is an automatically generated file.',
    '     It will be read and overwritten.',
    '     DO NOT EDIT! -->',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    '<TITLE>Bookmarks</TITLE>',
    '<H1>Bookmarks</H1>',
    '<DL><p>',
  ]
  const writeFolder = (f: Folder, pad: string) => {
    const toolbar = f.toolbar ? ' PERSONAL_TOOLBAR_FOLDER="true"' : ''
    out.push(
      `${pad}<DT><H3${attr('ADD_DATE', f.added)}${attr('LAST_MODIFIED', f.modified)}${toolbar}${extras(f.extra)}>${encode(f.title)}</H3>`,
      `${pad}<DL><p>`,
    )
    writeChildren(f.id, `${pad}    `)
    out.push(`${pad}</DL><p>`)
  }
  const writeChildren = (id: Id, pad: string) => {
    for (const n of childrenOf(tree, id)) {
      if (n.kind === 'folder') {
        writeFolder(n, pad)
        continue
      }
      const tags = attr('TAGS', n.tags.join(','))
      out.push(
        `${pad}<DT><A${attr('HREF', n.url)}${attr('ADD_DATE', n.added)}${attr('ICON', n.icon)}${tags}${extras(n.extra)}>${encode(n.title)}</A>`,
      )
      if (n.note) out.push(`${pad}<DD>${encode(n.note)}`)
    }
  }
  const start = tree.nodes[from]
  if (start?.kind === 'folder' && from !== tree.root) writeFolder(start, '    ')
  else writeChildren(tree.root, '    ')
  out.push('</DL><p>', '')
  return out.join('\n')
}
