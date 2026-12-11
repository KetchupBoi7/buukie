import { useEffect, useMemo, useRef, useState } from 'react'
import { COVERS, type Cover } from '../pixel/art'
import { Button } from '../ui/ui'

type Order = 'messy' | 'name' | 'folder'

const GAP = 4
const FOLDER_GAP = 28
const TALL = 208
const GOLD = '#e9bd5f'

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

const FOLDER_COVERS: Record<string, Cover> = {
  Dev: 'blue',
  Learning: 'green',
  Shopping: 'red',
  Video: 'purple',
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
      <div className="pixel-edge bg-[#7a4c38] p-3 sm:p-4">
        <div className="bg-[#331d20] px-3 pt-5">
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
              const [dark, cover, light] = COVERS[FOLDER_COVERS[folder] ?? 'red']
              const lift = order === 'messy' ? (i * 23) % 14 : 0
              return (
                <span
                  key={site}
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 flex origin-bottom items-center justify-center overflow-hidden transition-transform duration-700 ease-in-out"
                  style={{
                    width: book,
                    background: cover,
                    boxShadow: `inset 4px 4px 0 ${light}, inset -4px 0 0 ${dark}, inset 0 14px 0 ${cover}, inset 4px 18px 0 ${GOLD}, inset 0 -12px 0 ${dark}, inset 0 -16px 0 ${GOLD}`,
                    height: 122 + site.length * 4.6,
                    maxHeight: TALL,
                    transitionDelay: `${i * 18}ms`,
                    transform: `translate(${left + x}px, ${-lift}px) rotate(${lean}deg)`,
                  }}
                >
                  <span className="rotate-180 whitespace-nowrap text-base leading-none text-[#fff3d6] [writing-mode:vertical-rl]">
                    {site}
                  </span>
                </span>
              )
            })}
          </div>
        </div>
        <div aria-hidden="true" className="shelf-edge" />
        <div className="relative mt-3 h-9 overflow-hidden px-3" aria-hidden="true">
          {FOLDERS.map((f) => (
            <span
              key={f}
              className={`absolute left-3 top-0 bg-candle px-2.5 leading-8 text-[#2e1c22] transition-opacity duration-500 ${order === 'folder' && labels.has(f) ? 'opacity-100 delay-700' : 'opacity-0'}`}
              style={{ transform: `translateX(${left + (labels.get(f) ?? 0)}px)` }}
            >
              {f}
            </span>
          ))}
        </div>
      </div>
      <div role="group" aria-label="Arrange the shelf" className="mt-5 flex justify-center gap-2">
        {ORDERS.map((o) => (
          <Button
            key={o.id}
            look={order === o.id ? 'primary' : 'plain'}
            aria-pressed={order === o.id}
            onClick={() => {
              touched.current = true
              setOrder(o.id)
            }}
          >
            {o.label}
          </Button>
        ))}
      </div>
    </div>
  )
}
