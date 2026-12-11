import { useEffect, useMemo, useRef, useState } from 'react'

type Order = 'messy' | 'name' | 'folder'

const GAP = 4
const FOLDER_GAP = 28
const TALL = 190

/** Ordered so that any number taken from the front is a fair mix of folders. */
const BOOKS: { site: string; folder: string }[] = [
  { site: 'github.com', folder: 'Dev' },
  { site: 'youtube.com', folder: 'Video' },
  { site: 'wikipedia.org', folder: 'Learning' },
  { site: 'etsy.com', folder: 'Shopping' },
  { site: 'vimeo.com', folder: 'Video' },
  { site: 'npmjs.com', folder: 'Dev' },
  { site: 'ikea.com', folder: 'Shopping' },
  { site: 'arxiv.org', folder: 'Learning' },
  { site: 'stackoverflow.com', folder: 'Dev' },
  { site: 'ebay.co.uk', folder: 'Shopping' },
  { site: 'twitch.tv', folder: 'Video' },
  { site: 'duolingo.com', folder: 'Learning' },
  { site: 'codepen.io', folder: 'Dev' },
  { site: 'argos.co.uk', folder: 'Shopping' },
  { site: 'ted.com', folder: 'Video' },
  { site: 'khanacademy.org', folder: 'Learning' },
  { site: 'react.dev', folder: 'Dev' },
  { site: 'desmos.com', folder: 'Learning' },
  { site: 'newegg.com', folder: 'Shopping' },
  { site: 'nebula.tv', folder: 'Video' },
  { site: 'python.org', folder: 'Dev' },
  { site: 'jstor.org', folder: 'Learning' },
  { site: 'uniqlo.com', folder: 'Shopping' },
]
const FOLDERS = ['Dev', 'Learning', 'Shopping', 'Video']

const COVERS: Record<string, string> = {
  Dev: 'bg-white text-black border-white',
  Learning: 'bg-black text-white border-line',
  Shopping: 'bg-[#8a8a8a] text-black border-[#8a8a8a]',
  Video: 'bg-[#333] text-white border-[#333]',
}

const ORDERS: { id: Order; label: string }[] = [
  { id: 'messy', label: 'Messy' },
  { id: 'name', label: 'By name' },
  { id: 'folder', label: 'By folder' },
]

/** The bookmarks as books on a shelf. It tidies itself once, then you can play with it. */
export function Shelf() {
  const box = useRef<HTMLDivElement>(null)
  const touched = useRef(false)
  const [width, setWidth] = useState(0)
  const [order, setOrder] = useState<Order>('messy')

  useEffect(() => {
    const el = box.current
    if (!el) return
    const watch = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0))
    watch.observe(el)
    const timer = setTimeout(() => {
      if (!touched.current) setOrder('folder')
    }, 2200)
    return () => {
      watch.disconnect()
      clearTimeout(timer)
    }
  }, [])

  const narrow = width < 560
  const book = narrow ? 32 : 40

  const { places, labels, total } = useMemo(() => {
    // A phone has room for three folders with a few books each, not four.
    const fits = narrow ? BOOKS.filter((b) => b.folder !== 'Shopping') : BOOKS
    const room = Math.floor((width - FOLDER_GAP * (FOLDERS.length - 1)) / (book + GAP))
    const books = fits.slice(0, Math.max(0, Math.min(fits.length, room)))
    const sorted =
      order === 'messy'
        ? books
        : [...books].sort(
            (a, b) =>
              (order === 'folder' ? a.folder.localeCompare(b.folder) : 0) ||
              a.site.localeCompare(b.site),
          )
    const places = new Map<string, number>()
    const labels = new Map<string, number>()
    let x = 0
    let last = ''
    for (const b of sorted) {
      if (order === 'folder' && last && b.folder !== last) x += FOLDER_GAP
      if (b.folder !== last && !labels.has(b.folder)) labels.set(b.folder, x)
      places.set(b.site, x)
      last = b.folder
      x += book + GAP
    }
    return { places, labels, total: Math.max(0, x - GAP) }
  }, [width, order, narrow, book])

  const left = Math.max(0, (width - total) / 2)

  return (
    <div>
      <div
        ref={box}
        role="img"
        aria-label="Bookmarks drawn as books on a shelf, sorted into folders"
        className="relative overflow-hidden"
        style={{ height: TALL + 22 }}
      >
        {BOOKS.map(({ site, folder }, i) => {
          const x = places.get(site)
          if (x === undefined) return null
          const lean = order === 'messy' ? ((i * 37) % 13) - 6 : 0
          const lift = order === 'messy' ? (i * 23) % 14 : 0
          return (
            <span
              key={site}
              aria-hidden="true"
              className={`absolute bottom-0 flex origin-bottom items-center justify-center overflow-hidden border transition-transform duration-700 ease-in-out ${COVERS[folder]}`}
              style={{
                width: book,
                height: 110 + site.length * 4.4,
                maxHeight: TALL,
                transitionDelay: `${i * 18}ms`,
                transform: `translate(${left + x}px, ${-lift}px) rotate(${lean}deg)`,
              }}
            >
              <span className="rotate-180 whitespace-nowrap text-sm [writing-mode:vertical-rl]">
                {site}
              </span>
            </span>
          )
        })}
      </div>
      <div aria-hidden="true" className="h-[5px] border-y border-white" />
      <div className="relative mt-2 h-7 overflow-hidden" aria-hidden="true">
        {FOLDERS.map((f) => (
          <span
            key={f}
            className={`absolute left-0 top-0 text-mute transition-opacity duration-500 ${order === 'folder' && labels.has(f) ? 'opacity-100 delay-700' : 'opacity-0'}`}
            style={{ transform: `translateX(${left + (labels.get(f) ?? 0)}px)` }}
          >
            {f}
          </span>
        ))}
      </div>
      <div role="group" aria-label="Arrange the shelf" className="mt-2 flex justify-center gap-2">
        {ORDERS.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={order === o.id}
            onClick={() => {
              touched.current = true
              setOrder(o.id)
            }}
            className={`px-3 py-1 ${order === o.id ? 'bg-white text-black' : 'text-mute hover:text-white'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
