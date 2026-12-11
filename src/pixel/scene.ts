import {
  CAT,
  COVERS,
  CREAM,
  GLOBE,
  INK,
  OWL,
  OWL_BLINK,
  OWL_COLOURS,
  READER,
  VASE,
  WORDMARK,
  WORM,
} from './art'

type Ctx = CanvasRenderingContext2D
type Colours = Record<string, string>

export const ROOM_HEIGHT = 140
const FLOOR = 80

const WOOD = { ink: '#3a2123', dark: '#55322c', mid: '#7a4c38', light: '#98653f', shine: '#b88350' }
const FLAMES = ['#ffe9a3', '#ffc14d', '#f08a3c']

/** The same numbers every time, so the shelves never reshuffle on a resize. */
function dice(seed: number) {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rect = (c: Ctx, colour: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = colour
  c.fillRect(x, y, w, h)
}

function sprite(c: Ctx, rows: readonly string[], colours: Colours, x: number, y: number, size = 1) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const colour = colours[row.charAt(i)]
      if (colour) rect(c, colour, x + i * size, y + j * size, size, size)
    }
  })
}

/** A disc with stepped edges, where an arc would come out blurred. */
function disc(c: Ctx, colour: string, x: number, y: number, r: number) {
  for (let j = -r; j <= r; j++) {
    const half = Math.round(Math.sqrt(r * r - j * j))
    rect(c, colour, x - half, y + j, half * 2, 1)
  }
}

function openBook(c: Ctx, cover: string, x: number, y: number, w = 14, h = 9) {
  rect(c, INK, x - 1, y, w + 2, h + 1)
  rect(c, cover, x, y + h - 1, w, 2)
  rect(c, '#e4cf9f', x, y, w, h - 1)
  rect(c, CREAM, x, y, w / 2 - 1, h - 2)
  rect(c, CREAM, x + w / 2 + 1, y, w / 2 - 1, h - 2)
  rect(c, '#b99c6f', x + w / 2 - 1, y, 1, h - 1)
  for (let j = 2; j < h - 2; j += 2) {
    rect(c, '#a58a6b', x + 1, y + j, w / 2 - 4, 1)
    rect(c, '#a58a6b', x + w / 2 + 2, y + j, w / 2 - 4, 1)
  }
}

function books(c: Ctx, from: number, to: number, base: number, tall: number, seed: number) {
  const roll = dice(seed)
  const covers = Object.values(COVERS)
  const pick = () => covers[Math.floor(roll() * covers.length)] ?? COVERS.red
  let x = from
  while (x < to - 3) {
    const kind = roll()
    const [dark, mid, light] = pick()
    if (kind < 0.06) {
      x += 2 + Math.floor(roll() * 3)
    } else if (kind < 0.13 && x + 13 < to) {
      openBook(c, mid, x + 1, base - 9, 10, 8)
      x += 13
    } else if (kind < 0.2 && x + 9 < to) {
      // Leaning on whatever comes before it.
      for (let j = 0; j < tall - 1; j++) {
        const at = x + Math.floor(j / 3)
        rect(c, light, at, base - tall + 1 + j, 1, 1)
        rect(c, mid, at + 1, base - tall + 1 + j, 2, 1)
        rect(c, dark, at + 3, base - tall + 1 + j, 1, 1)
      }
      x += 4 + Math.floor(tall / 3)
    } else if (kind < 0.27 && x + 11 < to) {
      for (let j = 0; j < 3; j++) {
        const [d, m, l] = pick()
        const w = 10 - j
        rect(c, m, x, base - 3 - j * 3, w, 3)
        rect(c, l, x, base - 3 - j * 3, w, 1)
        rect(c, d, x, base - 1 - j * 3, w, 1)
        rect(c, CREAM, x + w - 1, base - 2 - j * 3, 1, 1)
      }
      x += 11
    } else {
      const w = 4 + Math.floor(roll() * 2)
      const h = tall - Math.floor(roll() * 4)
      rect(c, mid, x, base - h, w, h)
      rect(c, light, x, base - h, 1, h)
      rect(c, light, x, base - h, w - 1, 1)
      rect(c, dark, x + w - 1, base - h, 1, h)
      const trim = roll()
      if (trim < 0.4) {
        rect(c, '#e9bd5f', x, base - h + 2, w, 1)
        rect(c, '#e9bd5f', x, base - 3, w, 1)
      } else if (trim < 0.6) {
        rect(c, CREAM, x + 1, base - h + 3, w - 2, 3)
      } else if (trim < 0.75) {
        for (let j = base - h + 2; j < base - 2; j += 3) rect(c, dark, x, j, w, 1)
      }
      x += w
    }
  }
}

function bookcase(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  shelves: number,
  seed: number,
  header = 7,
) {
  rect(c, WOOD.ink, x, y, w, h)
  rect(c, WOOD.mid, x + 1, y + 1, w - 2, h - 2)
  // Cornice
  rect(c, WOOD.light, x + 1, y + 1, w - 2, 4)
  rect(c, WOOD.shine, x + 1, y + 1, w - 2, 1)
  rect(c, WOOD.dark, x + 1, y + 5, w - 2, 1)
  // Posts
  for (const post of [x + 1, x + w - 5]) {
    rect(c, WOOD.light, post, y + 6, 1, h - 7)
    rect(c, WOOD.dark, post + 3, y + 6, 1, h - 7)
  }
  rect(c, WOOD.dark, x + 1, y + h - 4, w - 2, 3)

  const top = y + header
  const each = Math.floor((h - header - 4) / shelves)
  for (let s = 0; s < shelves; s++) {
    const at = top + s * each
    rect(c, '#331d20', x + 5, at, w - 10, each - 3)
    rect(c, '#27151a', x + 5, at, w - 10, 2)
    books(c, x + 6, x + w - 6, at + each - 3, each - 6, seed * 101 + s)
    rect(c, WOOD.shine, x + 5, at + each - 3, w - 10, 1)
    rect(c, WOOD.mid, x + 5, at + each - 2, w - 10, 1)
    rect(c, WOOD.dark, x + 5, at + each - 1, w - 10, 1)
  }
}

function stoneWall(c: Ctx, x: number, y: number, w: number, h: number) {
  rect(c, '#b79c78', x, y, w, h)
  for (let j = 0; j * 7 < h; j++) {
    for (let i = -1; i * 12 < w; i++) {
      const bx = x + i * 12 + (j % 2) * 6
      const from = Math.max(x, bx)
      const to = Math.min(x + w, bx + 11)
      const tall = Math.min(6, h - j * 7)
      if (to <= from) continue
      rect(c, (i + j) % 3 ? '#dcc9a1' : '#d2bd93', from, y + j * 7, to - from, tall)
      rect(c, '#ecdcb8', from, y + j * 7, to - from, 1)
    }
  }
}

function nightWindow(c: Ctx, x: number, y: number, flip: boolean) {
  const arch = (colour: string, inset: number) => {
    rect(c, colour, x + inset, y + 4 + inset, 18 - inset * 2, 32 - inset * 2)
    rect(c, colour, x + 2 + inset, y + 2 + inset, 14 - inset * 2, 2)
    rect(c, colour, x + 5 + inset, y + inset, 8 - inset * 2, 2)
  }
  arch(WOOD.ink, 0)
  arch(WOOD.light, 1)
  arch('#26315c', 2)
  rect(c, '#34447a', x + 2, y + 20, 14, 14)
  if (flip) {
    disc(c, '#fbeec1', x + 13, y + 11, 3)
    rect(c, '#e0cf98', x + 12, y + 11, 2, 2)
  } else {
    rect(c, CREAM, x + 12, y + 9, 1, 1)
  }
  rect(c, '#1c2a3d', x + 2, y + 29, 14, 5)
  rect(c, '#1c2a3d', x + 4, y + 27, 4, 2)
  rect(c, '#1c2a3d', x + 11, y + 26, 3, 3)
  rect(c, WOOD.light, x + 8, y + 3, 2, 32)
  rect(c, WOOD.light, x + 2, y + 18, 14, 2)
  rect(c, WOOD.shine, x - 1, y + 36, 20, 2)
  rect(c, WOOD.ink, x - 1, y + 38, 20, 1)
}

function floor(c: Ctx, w: number) {
  for (let y = FLOOR, j = 0; y < ROOM_HEIGHT; y += 9, j++) {
    rect(c, j % 2 ? '#a5703f' : '#ab7642', 0, y, w, 9)
    rect(c, '#bd8a50', 0, y, w, 1)
    rect(c, '#85552f', 0, y + 8, w, 1)
    for (let x = (j * 29) % 54; x < w; x += 54) {
      rect(c, '#85552f', x, y, 1, 8)
      rect(c, '#93613a', x + 14, y + 3, 9, 1)
      rect(c, '#93613a', x + 31, y + 5, 6, 1)
    }
  }
  rect(c, 'rgba(46,28,34,0.45)', 0, FLOOR, w, 2)
  rect(c, 'rgba(46,28,34,0.2)', 0, FLOOR + 2, w, 2)
}

function rug(c: Ctx, x: number, y: number, w: number, h: number, main: string, trim: string) {
  rect(c, INK, x - 1, y, w + 2, h)
  rect(c, main, x, y + 1, w, h - 1)
  c.strokeStyle = trim
  c.lineWidth = 1
  c.strokeRect(x + 3.5, y + 3.5, w - 7, h + 8)
  for (let j = y + 9, odd = 0; j < y + h; j += 6, odd ^= 1) {
    for (let i = x + 8 + odd * 5; i < x + w - 7; i += 10)
      rect(c, 'rgba(255,220,180,0.16)', i, j, 2, 2)
  }
}

const HAIR = {
  black: { h: '#2f3350', H: '#4a5078' },
  red: { h: '#a8452c', H: '#d06a3c' },
  blond: { h: '#d69a3c', H: '#f2c766' },
  brown: { h: '#563428', H: '#7a4f3a' },
}
const reader = (
  c: Ctx,
  x: number,
  y: number,
  hair: { h: string; H: string },
  skin: string,
  top: [string, string],
) => sprite(c, READER, { k: INK, s: skin, d: top[1], t: top[0], T: top[1], ...hair }, x, y)

function table(c: Ctx, x: number, y: number, w: number) {
  rect(c, WOOD.ink, x - 1, y - 1, w + 2, 15)
  rect(c, WOOD.shine, x, y, w, 1)
  rect(c, WOOD.light, x, y + 1, w, 6)
  rect(c, WOOD.mid, x, y + 7, w, 2)
  rect(c, WOOD.dark, x, y + 9, w, 4)
  for (const leg of [x, x + w - 5]) {
    rect(c, WOOD.ink, leg - 1, y + 14, 7, 10)
    rect(c, WOOD.mid, leg, y + 13, 5, 10)
    rect(c, WOOD.light, leg, y + 13, 1, 10)
  }
}

function readingTable(c: Ctx, mid: number, flip: boolean) {
  rug(c, mid - 40, 104, 80, 28, '#4b659c', '#8fa6cf')
  const people: [number, keyof typeof HAIR, string, [string, string]][] = flip
    ? [
        [-24, 'blond', '#f0c49a', ['#3f5aa0', '#28376b']],
        [8, 'brown', '#a8694a', ['#73499a', '#49306b']],
      ]
    : [
        [-24, 'black', '#b97a55', ['#c98a35', '#8f5f22']],
        [8, 'red', '#f3c9a4', ['#2f6d52', '#1f4a3c']],
      ]
  for (const [dx, hair, skin, top] of people) reader(c, mid + dx, 88, HAIR[hair], skin, top)
  table(c, mid - 31, 104, 62)
  openBook(c, flip ? '#a8384a' : '#3f5aa0', mid - 23, 99, 14, 9)
  openBook(c, flip ? '#2f6d52' : '#73499a', mid + 9, 99, 14, 9)
}

function chair(c: Ctx, x: number, y: number) {
  rect(c, WOOD.ink, x - 1, y - 1, 18, 17)
  rect(c, WOOD.light, x, y, 16, 10)
  rect(c, WOOD.shine, x, y, 16, 1)
  rect(c, WOOD.mid, x, y + 10, 16, 5)
  rect(c, WOOD.ink, x, y + 16, 3, 5)
  rect(c, WOOD.ink, x + 13, y + 16, 3, 5)
}

function desk(c: Ctx, mid: number) {
  const x = mid - 40
  rect(c, 'rgba(46,28,34,0.3)', x - 3, 105, 86, 3)
  rect(c, WOOD.ink, x - 1, 81, 82, 26)
  rect(c, WOOD.shine, x, 82, 80, 1)
  rect(c, WOOD.light, x, 83, 80, 6)
  rect(c, WOOD.ink, x, 89, 80, 1)
  rect(c, WOOD.mid, x + 1, 90, 78, 16)
  for (let i = 0; i < 3; i++) {
    const px = x + 4 + i * 25
    rect(c, WOOD.ink, px, 92, 22, 12)
    rect(c, WOOD.dark, px + 1, 93, 20, 10)
    rect(c, WOOD.light, px + 1, 102, 20, 1)
  }
  disc(c, '#f2c14e', mid, 98, 2)
  openBook(c, '#2f6d52', mid - 10, 75, 20, 11)
  // A stack for the bookworm to live in.
  const stack = [COVERS.blue, COVERS.pink, COVERS.green]
  stack.forEach(([d, m, l], j) => {
    const w = 18 - j * 2
    rect(c, INK, mid - 37 + j, 82 - j * 4, w + 1, 5)
    rect(c, m, mid - 36 + j, 82 - j * 4, w, 4)
    rect(c, l, mid - 36 + j, 82 - j * 4, w, 1)
    rect(c, d, mid - 36 + j, 85 - j * 4, w, 1)
    rect(c, CREAM, mid - 20 - j, 83 - j * 4, 1, 2)
  })
  // Ink pot and quill
  rect(c, INK, mid + 22, 79, 8, 7)
  rect(c, '#3f5aa0', mid + 23, 81, 6, 4)
  rect(c, '#6d8dcb', mid + 23, 81, 1, 3)
  for (let j = 0; j < 9; j++)
    rect(c, j < 6 ? CREAM : '#b99c6f', mid + 33 - Math.floor(j / 1.6), 70 + j, j < 6 ? 2 : 1, 1)
}

function candles(c: Ctx, x: number) {
  disc(c, 'rgba(46,28,34,0.3)', x, 108, 1)
  rect(c, '#2b2733', x - 5, 106, 11, 2)
  rect(c, '#2b2733', x, 72, 1, 35)
  rect(c, '#57526a', x + 1, 72, 1, 34)
  rect(c, '#2b2733', x - 8, 72, 18, 2)
  for (const dx of [-8, 0, 8]) {
    rect(c, '#2b2733', x + dx, 70, 2, 3)
    rect(c, '#f3e6c4', x + dx, 63 - (dx ? 0 : 3), 2, 7 + (dx ? 0 : 3))
    rect(c, '#d8c290', x + dx + 1, 64 - (dx ? 0 : 3), 1, 6 + (dx ? 0 : 3))
  }
}

function clock(c: Ctx, x: number) {
  const y = 38
  rect(c, WOOD.ink, x, y + 3, 20, 52)
  rect(c, WOOD.ink, x + 3, y, 14, 4)
  rect(c, WOOD.light, x + 4, y + 1, 12, 3)
  rect(c, WOOD.mid, x + 1, y + 4, 18, 50)
  rect(c, WOOD.light, x + 1, y + 4, 1, 50)
  rect(c, WOOD.shine, x + 1, y + 4, 18, 1)
  disc(c, WOOD.ink, x + 10, y + 13, 7)
  disc(c, CREAM, x + 10, y + 13, 6)
  rect(c, INK, x + 9, y + 9, 1, 5)
  rect(c, INK, x + 9, y + 13, 4, 1)
  rect(c, WOOD.ink, x + 4, y + 23, 12, 24)
  rect(c, '#331d20', x + 5, y + 24, 10, 22)
  rect(c, WOOD.dark, x - 1, y + 50, 22, 6)
  rect(c, WOOD.ink, x - 1, y + 55, 22, 1)
}

function ladder(c: Ctx, x: number) {
  for (let y = 24; y < 92; y++) {
    const lean = Math.floor((92 - y) / 8)
    rect(c, WOOD.ink, x + lean - 1, y, 4, 1)
    rect(c, WOOD.shine, x + lean, y, 2, 1)
    rect(c, WOOD.ink, x + lean + 12, y, 4, 1)
    rect(c, WOOD.shine, x + lean + 13, y, 2, 1)
    if (y % 10 === 4 || y % 10 === 5)
      rect(c, y % 10 === 4 ? WOOD.shine : WOOD.ink, x + lean + 3, y, 9, 1)
  }
}

function sign(c: Ctx, mid: number) {
  const x = mid - 60
  rect(c, WOOD.ink, x, 6, 120, 31)
  rect(c, '#e9bd5f', x + 1, 7, 118, 29)
  rect(c, '#a8702c', x + 1, 35, 118, 1)
  rect(c, '#55262c', x + 3, 9, 114, 25)
  rect(c, '#451d24', x + 3, 9, 114, 2)
  const at = mid - 52
  sprite(c, WORDMARK, { '#': '#260f15' }, at + 1, 12, 3)
  sprite(c, WORDMARK, { '#': CREAM }, at, 11, 3)
}

/** Everything that stays still. */
export function paintRoom(c: Ctx, w: number) {
  const mid = Math.floor(w / 2)
  c.clearRect(0, 0, w, ROOM_HEIGHT)

  // Back wall: a stone gap with a window, then a bookcase, all the way out to the edges.
  stoneWall(c, 0, 9, w, FLOOR - 9)
  rect(c, '#b79c78', 0, 4, w, 5)
  rect(c, INK, 0, 3, w, 1)
  rect(c, INK, 0, 8, w, 1)
  for (let x = mid % 8; x < w; x += 8) rect(c, '#efe2c2', x, 5, 7, 3)
  for (let i = 0, x = 70; x < mid + 10; i++) {
    nightWindow(c, mid - x - 25, 22, i % 2 === 0)
    // The clock stands in the second gap on the right.
    if (i !== 1) nightWindow(c, mid + x + 7, 22, i % 2 === 1)
    x += 32
    bookcase(c, mid - x - 92, 11, 92, FLOOR - 9, 3, i * 2 + 11)
    bookcase(c, mid + x, 11, 92, FLOOR - 9, 3, i * 2 + 12)
    x += 92
  }

  floor(c, w)
  bookcase(c, mid - 70, 2, 140, FLOOR - 1, 2, 5, 37)
  sign(c, mid)
  rug(c, mid - 58, 100, 116, ROOM_HEIGHT - 100, '#9c3445', '#e9bd5f')

  ladder(c, mid - 196)
  clock(c, mid + 200)
  sprite(c, GLOBE, GLOBE_COLOURS, mid - 46, 110)

  candles(c, mid - 78)
  candles(c, mid + 76)

  sprite(c, OWL, OWL_COLOURS, mid - 11, 60)
  desk(c, mid)

  readingTable(c, mid - 134, false)
  readingTable(c, mid + 134, true)
  chair(c, mid - 158, 116)
  chair(c, mid + 143, 116)

  sprite(c, VASE, VASE_COLOURS, mid - 98, 92)
  sprite(c, VASE, VASE_COLOURS, mid + 85, 92)
  sprite(c, VASE, VASE_COLOURS, mid - 218, 92)
  sprite(c, CAT, CAT_COLOURS, mid + 22, 116)

  // The room's front step.
  rect(c, WOOD.ink, 0, ROOM_HEIGHT - 5, w, 5)
  rect(c, WOOD.shine, 0, ROOM_HEIGHT - 4, w, 1)
  rect(c, WOOD.mid, 0, ROOM_HEIGHT - 3, w, 2)
}

const VASE_COLOURS = {
  k: INK,
  v: '#b9b3c4',
  V: '#e6e2ec',
  s: '#8c859c',
  g: '#3f8058',
  p: '#d96c94',
  P: '#f4a9c0',
  r: '#d0504f',
  R: '#f08a72',
}
const CAT_COLOURS = { k: INK, c: '#e0904a', d: '#b5642f', p: '#e58a8a', w: '#f7d9a8' }
const GLOBE_COLOURS = {
  k: INK,
  b: '#3f6fb5',
  B: '#6fa0d8',
  g: '#5a9a5a',
  G: '#86c06d',
  o: '#98653f',
}
const WORM_COLOURS = { k: INK, g: '#8ac05a', w: '#fff8e6' }

/** Everything that moves, over a fresh copy of the room. `tick` goes up about eight times a second. */
export function paintLife(c: Ctx, w: number, tick: number) {
  const mid = Math.floor(w / 2)

  // Owl blinks, rarely.
  if (tick % 41 === 0 || tick % 41 === 4) {
    sprite(c, OWL_BLINK, OWL_COLOURS, mid - 6, 65)
    sprite(c, OWL_BLINK, OWL_COLOURS, mid + 2, 65)
  }

  // Bookworm comes up for a look.
  const peek = Math.max(0, Math.min(6, Math.round(Math.sin(tick / 14) * 9)))
  sprite(c, WORM.slice(0, peek + 1), WORM_COLOURS, mid - 31, 74 - peek)

  // Pendulum
  const swing = [0, 1, 2, 2, 1, 0, -1, -2, -2, -1][tick % 10] ?? 0
  rect(c, '#b88350', mid + 209 + Math.round(swing / 2), 62, 1, 14)
  disc(c, '#f2c14e', mid + 210 + swing, 77, 2)

  // Candlelight
  for (const x of [mid - 78, mid + 76]) {
    const r = 17 + (Math.floor(tick / 3) % 2)
    for (const size of [r, r - 5, r - 10]) disc(c, 'rgba(255,205,110,0.12)', x + 1, 64, size)
    for (const dx of [-8, 0, 8]) {
      const y = 63 - (dx ? 0 : 3)
      const lick = Math.floor(tick / 2 + dx) % 2
      rect(c, FLAMES[2] ?? '', x + dx, y - 3, 2, 3)
      rect(c, FLAMES[1] ?? '', x + dx + lick, y - 5, 1, 4)
      rect(c, FLAMES[0] ?? '', x + dx + lick, y - 2, 1, 1)
    }
  }
}
