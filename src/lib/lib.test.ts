import { describe, expect, it } from 'vitest'
import { applySuggestions, categorise, suggest } from './categorise'
import { CASES } from './categorise.cases'
import { cleanTracked, findDuplicates, findEmptyFolders, removeDuplicates } from './clean'
import { parseCsv, parseRows, toCsv } from './csv'
import { decode, encode, parseHtml, toHtml } from './html'
import { ImportError, detect, importFiles, importText } from './import'
import { parseJson, toJson } from './json'
import { SAMPLE } from './sample'
import { search } from './search'
import { sortFolder } from './sort'
import {
  addFolder,
  childrenOf,
  foldersUnder,
  linksUnder,
  mergeFolders,
  mergeTrees,
  move,
  pathLabel,
  remove,
  walk,
} from './tree'
import type { Folder, Tree } from './types'
import { isOpenable, stripTracking, tidyUrl, urlKey } from './url'

const ICON = 'data:image/png;base64,iVBORw0KGgo='
const CHROME = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 ADD_DATE="100" LAST_MODIFIED="200" PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>
    <DL><p>
        <DT><A HREF="https://a.com/?x=1&amp;y=2" ADD_DATE="1000" ICON="${ICON}">A &amp; B &lt;3</A>
        <DT><H3 ADD_DATE="101">Dev</H3>
        <DL><p>
            <DT><A HREF="https://b.com/" ADD_DATE="1001" SHORTCUTURL="bb" TAGS="one,two">B</A>
            <DD>a note
            <DT><H3>Empty</H3>
            <DL><p>
            </DL><p>
        </DL><p>
        <DT><A HREF="https://c.com/" ADD_DATE="999">C</A>
    </DL><p>
    <DT><A HREF="https://loose.com/">Loose</A>
</DL><p>`

const titles = (t: Tree, id = t.root) => childrenOf(t, id).map((n) => n.title)

const byTitle = (t: Tree, title: string) => {
  const found = [...walk(t)].find((n) => n.title === title)
  if (!found) throw new Error(`no node called ${title}`)
  return found
}

/** Ids differ between parses, so compare everything else. */
const shape = (t: Tree, id = t.root): unknown =>
  childrenOf(t, id).map((n) => ({
    ...n,
    id: undefined,
    parent: undefined,
    children: n.kind === 'folder' ? shape(t, n.id) : undefined,
  }))

describe('HTML', () => {
  const tree = parseHtml(CHROME)

  it('reads folders, links and nesting', () => {
    expect(titles(tree)).toEqual(['Bookmarks bar', 'Loose'])
    expect(titles(tree, byTitle(tree, 'Bookmarks bar').id)).toEqual(['A & B <3', 'Dev', 'C'])
    expect(titles(tree, byTitle(tree, 'Dev').id)).toEqual(['B', 'Empty'])
    expect((byTitle(tree, 'Bookmarks bar') as Folder).toolbar).toBe(true)
  })

  it('reads every detail of a link', () => {
    expect(byTitle(tree, 'B')).toMatchObject({
      url: 'https://b.com/',
      added: 1001,
      tags: ['one', 'two'],
      note: 'a note',
      extra: { SHORTCUTURL: 'bb' },
    })
    expect(byTitle(tree, 'A & B <3')).toMatchObject({ url: 'https://a.com/?x=1&y=2', icon: ICON })
  })

  it('loses nothing on the way out and back in', () => {
    expect(shape(parseHtml(toHtml(tree)))).toEqual(shape(tree))
    const sample = parseHtml(SAMPLE)
    expect(shape(parseHtml(toHtml(sample)))).toEqual(shape(sample))
  })

  it('exports a single folder', () => {
    const again = parseHtml(toHtml(tree, byTitle(tree, 'Dev').id))
    expect(titles(again)).toEqual(['Dev'])
    expect(linksUnder(again)).toHaveLength(1)
  })

  it('treats hostile titles and links as plain text', () => {
    const evil = parseHtml(
      '<DL><DT><A HREF="https://x.com/&quot;onclick=&quot;">&lt;img src=x onerror=alert(1)&gt;</A></DL>',
    )
    const html = toHtml(evil)
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;img')
    expect(shape(parseHtml(html))).toEqual(shape(evil))
  })

  it('copes with missing structure', () => {
    const bare = '<A HREF="https://a.com">A</A><H3>F</H3><DL><A HREF="https://b.com">B</A>'
    expect(titles(parseHtml(bare))).toEqual(['A', 'F'])
    expect(titles(parseHtml('</DL></DL><DT><A HREF="https://a.com">A'))).toHaveLength(1)
  })

  it('round-trips special characters', () => {
    const nasty = `"quotes" & <tags> 'n' emoji 🎉 日本`
    expect(decode(encode(nasty))).toBe(nasty)
    expect(decode('&eacute;&#233;&#xe9;')).toBe('ééé')
    expect(decode('a=1&b=2')).toBe('a=1&b=2')
  })
})

describe('other formats', () => {
  it('guesses the format from the content', () => {
    expect(detect(CHROME)).toBe('html')
    expect(detect('{"roots":{}}', 'Bookmarks')).toBe('json')
    expect(detect('title,url\nA,https://a.com')).toBe('csv')
    expect(detect('https://a.com\nhttps://b.com')).toBe('text')
    expect(detect('[A](https://a.com)')).toBe('text')
  })

  it('reads Chrome JSON, including its odd dates', () => {
    const child = { type: 'url', name: 'A', url: 'https://a.com', date_added: '13253760000000000' }
    const t = parseJson(
      JSON.stringify({
        roots: {
          bookmark_bar: { name: 'Bookmarks bar', children: [child] },
          other: { name: 'Other bookmarks', children: [] },
        },
      }),
    )
    expect(titles(t)).toEqual(['Bookmarks bar'])
    expect(byTitle(t, 'A').added).toBe(13253760000 - 11644473600)
  })

  it('reads Firefox JSON and skips its internal links', () => {
    const t = parseJson(
      JSON.stringify({
        type: 'text/x-moz-place-container',
        children: [
          {
            guid: 'toolbar_____',
            type: 'text/x-moz-place-container',
            title: 'toolbar',
            children: [
              { type: 'text/x-moz-place', title: 'A', uri: 'https://a.com', tags: 'x,y' },
              { type: 'text/x-moz-place', title: 'Most visited', uri: 'place:sort=8' },
            ],
          },
        ],
      }),
    )
    expect(titles(t)).toEqual(['Bookmarks toolbar'])
    expect(linksUnder(t)).toHaveLength(1)
    expect(byTitle(t, 'A')).toMatchObject({ tags: ['x', 'y'] })
  })

  it('reads CSV with quotes, folders and tags', () => {
    expect(parseRows('a,"b ""q"", c"\n"line\nbreak",d')).toEqual([
      ['a', 'b "q", c'],
      ['line\nbreak', 'd'],
    ])
    const t = parseCsv(
      'title,url,folder,tags\n"A, B",https://a.com,Dev / CSS,"x, y"\nC,https://c.com,Dev,',
    )
    expect(pathLabel(t, byTitle(t, 'A, B').parent as string)).toBe('Dev / CSS')
    expect(titles(t, byTitle(t, 'Dev').id)).toEqual(['CSS', 'C'])
    expect(byTitle(t, 'A, B')).toMatchObject({ tags: ['x', 'y'] })
  })

  it('stops spreadsheet formulas in exported CSV, and reads them back unchanged', () => {
    const t = parseCsv('title,url\n=1+1,https://a.com')
    expect(toCsv(t)).toContain(`'=1+1,`)
    expect(linksUnder(parseCsv(toCsv(t)))[0]?.title).toBe('=1+1')
  })

  it('round-trips JSON', () => {
    const t = parseHtml(CHROME)
    const details = (x: Tree) =>
      linksUnder(x).map((l) => [l.title, l.url, l.tags, l.note, l.icon, l.added])
    expect(details(parseJson(toJson(t)))).toEqual(details(t))
  })

  it('reads plain and Markdown links', () => {
    const t = importText('My site - https://a.com/x\n* [B](https://b.com)\nnothing here')
    expect(linksUnder(t).map((l) => [l.title, l.url])).toEqual([
      ['My site', 'https://a.com/x'],
      ['B', 'https://b.com'],
    ])
  })

  it('explains files it cannot use', () => {
    expect(() => importText('<html><body>hi</body></html>', 'page.html')).toThrow(/no bookmarks/)
    expect(() => importText('{oops', 'x.json')).toThrow(ImportError)
    expect(() => importText('mozLz40\0', 'b.jsonlz4')).toThrow(/compressed Firefox/)
  })

  it('merges several files and reports the bad ones', async () => {
    const { tree, errors } = await importFiles([
      new File([CHROME], 'a.html'),
      new File(['nope'], 'bad.txt'),
      new File([CHROME], 'b.html'),
    ])
    expect(errors).toHaveLength(1)
    expect(tree && titles(tree)).toEqual(['Bookmarks bar', 'Loose', 'Loose'])
    expect(tree && linksUnder(tree)).toHaveLength(8)
  })
})

describe('tree', () => {
  const start = () => parseHtml(CHROME)

  it('moves into a folder and before a sibling', () => {
    const t = start()
    const bar = byTitle(t, 'Bookmarks bar').id
    const dev = byTitle(t, 'Dev').id
    const c = byTitle(t, 'C').id
    expect(titles(move(t, [c], dev), dev)).toEqual(['B', 'Empty', 'C'])
    expect(titles(move(t, [c], bar, byTitle(t, 'A & B <3').id), bar)).toEqual([
      'C',
      'A & B <3',
      'Dev',
    ])
    expect(titles(move(t, [dev, c], bar, dev), bar)).toEqual(['A & B <3', 'Dev', 'C'])
  })

  it('never moves a folder into itself', () => {
    const t = start()
    const dev = byTitle(t, 'Dev').id
    expect(move(t, [dev], byTitle(t, 'Empty').id)).toBe(t)
    expect(move(t, [dev], dev)).toBe(t)
  })

  it('moves a folder and its own contents once', () => {
    const t = start()
    const dev = byTitle(t, 'Dev').id
    const moved = move(t, [dev, byTitle(t, 'B').id], t.root)
    expect(titles(moved)).toEqual(['Bookmarks bar', 'Loose', 'Dev'])
    expect(titles(moved, dev)).toEqual(['B', 'Empty'])
  })

  it('removes a folder with everything in it, and never the root', () => {
    const t = start()
    const next = remove(t, [byTitle(t, 'Dev').id, byTitle(t, 'B').id])
    expect(linksUnder(next)).toHaveLength(3)
    expect(Object.values(next.nodes).some((n) => n.title === 'Empty')).toBe(false)
    expect(remove(t, [t.root])).toBe(t)
  })

  it('leaves the original untouched, which undo relies on', () => {
    const t = start()
    const before = JSON.stringify(t)
    move(t, [byTitle(t, 'C').id], byTitle(t, 'Dev').id)
    remove(t, [byTitle(t, 'Dev').id])
    sortFolder(t, t.root, 'name', true)
    mergeTrees(t, start())
    expect(JSON.stringify(t)).toBe(before)
  })

  it('merges two folders', () => {
    const t = start()
    const made = addFolder(t, 'Dev 2', byTitle(t, 'Bookmarks bar').id)
    const merged = mergeFolders(made.tree, byTitle(t, 'Dev').id, made.id)
    expect(titles(merged, made.id)).toEqual(['B', 'Empty'])
    expect(foldersUnder(merged).map((f) => f.title)).not.toContain('Dev')
  })

  it('sorts folders first, by name or date, and keeps the bar on top', () => {
    const t = start()
    const bar = byTitle(t, 'Bookmarks bar').id
    expect(titles(sortFolder(t, bar, 'name'), bar)).toEqual(['Dev', 'A & B <3', 'C'])
    expect(titles(sortFolder(t, bar, 'oldest'), bar)).toEqual(['Dev', 'C', 'A & B <3'])
    expect(titles(sortFolder(t, bar, 'newest'), bar)).toEqual(['Dev', 'A & B <3', 'C'])
    const extra = addFolder(t, 'Aardvark', t.root).tree
    expect(titles(sortFolder(extra, t.root, 'name'))).toEqual([
      'Bookmarks bar',
      'Aardvark',
      'Loose',
    ])
  })
})

describe('links', () => {
  it('strips tracking and nothing else', () => {
    const strip = stripTracking
    expect(strip('https://a.com/?utm_source=x&id=5&fbclid=y#top')).toBe('https://a.com/?id=5#top')
    expect(strip('https://a.com/?utm_source=x')).toBe('https://a.com/')
    expect(strip('https://a.com/?q=a%20b+c')).toBe('https://a.com/?q=a%20b+c')
    expect(strip('https://a.com/#/x?utm_source=q')).toBe('https://a.com/#/x?utm_source=q')
    expect(strip('https://youtu.be/abc?si=zzz&t=10')).toBe('https://youtu.be/abc?t=10')
    expect(strip('https://shop.com/?si=size')).toBe('https://shop.com/?si=size')
  })

  it('knows when two links are the same page', () => {
    const key = urlKey('https://www.a.com/x/')
    expect(urlKey('http://a.com/x')).toBe(key)
    expect(urlKey('https://a.com/x?utm_source=q#part')).toBe(key)
    expect(urlKey('https://a.com/x?id=1')).not.toBe(key)
    expect(urlKey('https://a.com/#/one')).not.toBe(urlKey('https://a.com/#/two'))
  })

  it('only opens web links', () => {
    expect(isOpenable('https://a.com')).toBe(true)
    expect(isOpenable('javascript:alert(1)')).toBe(false)
    expect(isOpenable('data:text/html,x')).toBe(false)
  })

  it('completes a typed address', () => {
    expect(tidyUrl('example.com/x')).toBe('https://example.com/x')
    expect(tidyUrl('localhost:3000')).toBe('https://localhost:3000')
    expect(tidyUrl('mailto:a@b.c')).toBe('mailto:a@b.c')
    expect(tidyUrl('hello')).toBe('')
  })
})

describe('clean up', () => {
  const t = parseHtml(SAMPLE)

  it('finds and removes duplicates, keeping one', () => {
    const groups = findDuplicates(t)
    expect(groups).toHaveLength(1)
    expect(groups[0]?.links).toHaveLength(3)
    const next = removeDuplicates(t, groups)
    expect(linksUnder(next)).toHaveLength(linksUnder(t).length - 2)
    expect(findDuplicates(next)).toHaveLength(0)
  })

  it('keeps the tags of the copies it removes', () => {
    const dup = parseHtml(
      '<DL><A HREF="https://a.com" TAGS="x" ADD_DATE="5">A</A><A HREF="https://a.com/" TAGS="y">A</A></DL>',
    )
    const left = linksUnder(removeDuplicates(dup, findDuplicates(dup)))
    expect(left).toHaveLength(1)
    expect(left[0]?.tags.sort()).toEqual(['x', 'y'])
  })

  it('finds empty folders and tracking links', () => {
    expect(findEmptyFolders(t).map((f) => f.title)).toEqual(['New folder (2)'])
    expect(linksUnder(cleanTracked(t)).some((l) => /utm_|fbclid/.test(l.url))).toBe(false)
  })
})

describe('auto-organise', () => {
  it('guesses sensible folders', () => {
    const is = (url: string, title = '') => categorise({ url, title })
    expect(is('https://github.com/x')).toBe('Dev')
    expect(is('https://gist.github.com/')).toBe('Dev')
    expect(is('https://notgithub.com/')).toBe(null)
    expect(is('https://music.youtube.com/')).toBe('Music')
    expect(is('https://www.youtube.com/watch')).toBe('Video')
    expect(is('https://www.bbc.co.uk/news')).toBe('News')
    expect(is('https://www.bbc.co.uk/bitesize/x')).toBe('Learning')
    expect(is('https://example.org/', 'Best pancake recipes')).toBe('Food')
    expect(is('https://example.org/', 'Something else')).toBe(null)
    expect(is('javascript:void 0')).toBe(null)
  })

  it.each(CASES)('%s: %s', (folder, url, title) => {
    expect(categorise({ url, title }) ?? '-').toBe(folder)
  })

  const linked = (...urls: string[]) =>
    urls.map((url) => `<DT><A HREF="https://${url}">${url}</A>`).join('')
  const plan = (html: string) => {
    const t = parseHtml(`<DL>${html}</DL>`)
    const { folders, alone } = suggest(t, t.root, 'all')
    return [folders.map((f) => `${f.name} ${f.links.length}`), alone.length]
  }

  it('never makes a folder for one bookmark', () => {
    expect(plan(linked('github.com', 'gitlab.com', 'reddit.com'))).toEqual([['Dev 2'], 1])
    expect(plan(linked('reddit.com'))).toEqual([[], 1])
  })

  it('joins small groups into a broader folder', () => {
    expect(plan(linked('netflix.com', 'spotify.com', 'nytimes.com/games/wordle'))).toEqual([
      ['Entertainment 3'],
      0,
    ])
  })

  it('adds one bookmark to a folder that is already there', () => {
    const html = `<DT><H3>News</H3><DL></DL>${linked('bbc.co.uk/news')}`
    expect(plan(html)).toEqual([['News 1'], 0])
  })

  it('treats your own folder names as the right home', () => {
    const films = `<DT><H3>Films</H3><DL>${linked('netflix.com', 'imdb.com')}</DL>`
    expect(plan(films)).toEqual([[], 0])
    expect(plan(films + linked('letterboxd.com'))).toEqual([['Films 1'], 0])
  })

  it('previews, applies, and has nothing left to suggest', () => {
    const t = parseHtml(SAMPLE)
    const all = suggest(t, t.root, 'all').folders
    expect(all.every((s) => s.links.length > 1)).toBe(true)
    expect(all.length).toBeGreaterThan(5)
    const next = applySuggestions(t, t.root, all)
    expect(linksUnder(next)).toHaveLength(linksUnder(t).length)
    expect(suggest(next, next.root, 'all').folders).toEqual([])
  })

  it('reuses a folder that is already there', () => {
    const t = parseHtml('<DL><DT><H3>dev</H3><DL></DL><A HREF="https://github.com">G</A></DL>')
    const next = applySuggestions(t, t.root, suggest(t, t.root, 'loose').folders)
    expect(titles(next)).toEqual(['dev'])
    expect(titles(next, byTitle(next, 'dev').id)).toEqual(['G'])
  })
})

describe('search', () => {
  const t = parseHtml(CHROME)
  const found = (q: string) => search(t, q).map((n) => n.title)

  it('matches words, tags, sites and notes', () => {
    expect(found('loose')).toEqual(['Loose'])
    expect(found('#one')).toEqual(['B'])
    expect(found('tag:two')).toEqual(['B'])
    expect(found('site:c.com')).toEqual(['C'])
    expect(found('a note')).toContain('B')
    expect(found('dev')).toEqual(['Dev'])
    expect(found('')).toEqual([])
  })
})

describe('scale', () => {
  it('handles 10,000 bookmarks quickly', () => {
    const rows = Array.from(
      { length: 10_000 },
      (_, i) => `<DT><A HREF="https://s${i % 5000}.com/" ADD_DATE="${i + 1}">T ${i}</A>`,
    )
    const started = performance.now()
    const t = parseHtml(`<DL><p>${rows.join('\n')}</DL>`)
    expect(findDuplicates(t)).toHaveLength(5000)
    const sorted = toHtml(sortFolder(t, t.root, 'name'))
    expect(linksUnder(parseHtml(sorted))).toHaveLength(10_000)
    expect(performance.now() - started).toBeLessThan(5000)
  })
})
