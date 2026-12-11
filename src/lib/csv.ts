import { splitTags } from './html'
import { TreeBuilder, linksUnder, pathTo } from './tree'
import type { Id, Tree } from './types'

export function parseRows(text: string, sep = ','): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (c === '"') quoted = true
    else if (c === sep) {
      row.push(cell)
      cell = ''
    } else if (c === '\n') {
      rows.push([...row, cell])
      row = []
      cell = ''
    } else if (c !== '\r') cell += c
  }
  if (cell || row.length) rows.push([...row, cell])
  return rows.filter((r) => r.some((v) => v.trim()))
}

const COLUMNS = {
  url: ['url', 'link', 'href', 'uri', 'address'],
  title: ['title', 'name'],
  folder: ['folder', 'path', 'collection', 'category'],
  tags: ['tags', 'tag', 'labels'],
  note: ['note', 'notes', 'description', 'comment'],
  added: ['added', 'created', 'date', 'time_added', 'timestamp', 'add_date'],
}
type Column = keyof typeof COLUMNS

const unguard = (v: string) => v.replace(/^'(?=[=+\-@])/, '').trim()

const toSeconds = (value: string): number | undefined => {
  if (!value) return undefined
  if (/^\d{9,10}$/.test(value)) return Number(value)
  const ms = Date.parse(value)
  return Number.isNaN(ms) ? undefined : Math.floor(ms / 1000)
}

const separatorOf = (firstLine: string) => {
  if (firstLine.includes('\t')) return '\t'
  return firstLine.includes(';') && !firstLine.includes(',') ? ';' : ','
}

export function parseCsv(text: string): Tree {
  const rows = parseRows(text, separatorOf(text.split('\n', 1)[0] ?? ''))
  const header = (rows[0] ?? []).map((h) => h.trim().toLowerCase())
  const col = Object.fromEntries(
    Object.entries(COLUMNS).map(([k, names]) => [k, header.findIndex((h) => names.includes(h))]),
  ) as Record<Column, number>

  if (col.url >= 0) rows.shift()
  else {
    // No header: use whichever column holds the links.
    col.url = (rows[0] ?? []).findIndex((v) => /^https?:\/\//i.test(v.trim()))
    col.title = col.url === 0 ? 1 : 0
  }

  const b = new TreeBuilder()
  for (const row of rows) {
    const get = (k: Column) => unguard(row[col[k]] ?? '')
    const url = get('url')
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) continue
    const parent: Id = b.path(
      get('folder')
        .split(/\s*\/\s*/)
        .filter(Boolean),
    )
    b.link(get('title') || url, url, parent, {
      tags: splitTags(get('tags')),
      note: get('note'),
      added: toSeconds(get('added')),
    })
  }
  return b.build()
}

const toCell = (value: string) => {
  // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
  const safe = /^[=+\-@]/.test(value) ? `'${value}` : value
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function toCsv(tree: Tree, from: Id = tree.root): string {
  const lines = linksUnder(tree, from).map((l) => {
    const folder = pathTo(tree, l.parent)
      .slice(1)
      .map((f) => f.title)
      .join(' / ')
    const added = l.added ? new Date(l.added * 1000).toISOString() : ''
    return [l.title, l.url, folder, l.tags.join(', '), l.note, added].map(toCell).join(',')
  })
  return ['title,url,folder,tags,note,added', ...lines, ''].join('\r\n')
}
