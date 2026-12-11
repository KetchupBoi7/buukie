import { parseCsv } from './csv'
import { parseHtml } from './html'
import { parseJson } from './json'
import { TreeBuilder, linksUnder, mergeTrees } from './tree'
import type { Tree } from './types'

export type Format = 'html' | 'json' | 'csv' | 'text'

/** Goes by what is inside the file, because extensions lie. */
export function detect(text: string, name = ''): Format {
  const head = text.slice(0, 4000).trimStart()
  if (/^<!doctype netscape/i.test(head) || /<(dl|dt|a\s[^>]*href)/i.test(head)) return 'html'
  if (/^[{[]/.test(head) && !/^\[[^\]\n]+\]\(/.test(head)) return 'json'
  if (/\.html?$/i.test(name)) return 'html'
  const firstLine = head.split('\n', 1)[0] ?? ''
  const hasUrlColumn = /(^|[,;\t"])(url|link|href)("|[,;\t]|\s*$)/i.test(firstLine)
  return /\.(csv|tsv)$/i.test(name) || hasUrlColumn ? 'csv' : 'text'
}

/** One link per line, with or without a title. Markdown links work too. */
export function parseText(text: string): Tree {
  const b = new TreeBuilder()
  for (const line of text.split('\n')) {
    const md = /\[([^\]]*)\]\((\S+?)\)/.exec(line)
    if (md?.[2]) {
      b.link(md[1] || md[2], md[2], b.root)
      continue
    }
    const url = /\b(?:https?|ftp):\/\/[^\s<>"]+/i.exec(line)?.[0]
    if (!url) continue
    const title = line
      .replace(url, '')
      .replace(/^[\s\-*•|:>]+|[\s\-|:<]+$/g, '')
      .trim()
    b.link(title || url, url, b.root)
  }
  return b.build()
}

export class ImportError extends Error {}

const PARSERS: Record<Format, (text: string) => Tree> = {
  html: parseHtml,
  json: parseJson,
  csv: parseCsv,
  text: parseText,
}

export function importText(text: string, name = ''): Tree {
  const clean = text.replace(/^\uFEFF/, '')
  const label = name || 'That text'
  if (clean.startsWith('mozLz40')) {
    throw new ImportError(
      `${label} is a compressed Firefox backup. In Firefox, choose "Export Bookmarks to HTML" and upload that file.`,
    )
  }
  let tree: Tree
  try {
    tree = PARSERS[detect(clean, name)](clean)
  } catch {
    throw new ImportError(
      `${label} could not be read. It may be damaged or only partly downloaded.`,
    )
  }
  if (!linksUnder(tree).length) {
    throw new ImportError(
      `${label} has no bookmarks in it. Upload the bookmarks file your browser exports.`,
    )
  }
  return tree
}

/** Reads every file it can. `tree` is null when none of them worked. */
export async function importFiles(files: File[]): Promise<{ tree: Tree | null; errors: string[] }> {
  const errors: string[] = []
  let tree: Tree | null = null
  for (const file of files) {
    try {
      const next = importText(await file.text(), file.name)
      tree = tree ? mergeTrees(tree, next) : next
    } catch (e) {
      errors.push(e instanceof ImportError ? e.message : `${file.name} could not be opened.`)
    }
  }
  return { tree, errors }
}
