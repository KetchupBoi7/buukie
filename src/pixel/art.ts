/** Colours and sprites for the pixel library. All of it is drawn for buukie. */

/** Book covers, as [shadow, cover, highlight]. */
export const COVERS = {
  red: ['#6d2331', '#a8384a', '#cf5f63'],
  blue: ['#28376b', '#3f5aa0', '#6d8dcb'],
  green: ['#1f4a3c', '#2f6d52', '#62a877'],
  purple: ['#49306b', '#73499a', '#a276c0'],
  pink: ['#7a2c57', '#ab4475', '#e38bb0'],
  teal: ['#1f4a5c', '#2f6d86', '#6fb3c4'],
  brown: ['#5a3420', '#8a5630', '#c98f55'],
  navy: ['#1e2440', '#363f6e', '#5c669c'],
} as const

export type Cover = keyof typeof COVERS
const COVER_NAMES = Object.keys(COVERS) as Cover[]

/** The same name always gets the same cover. */
export function coverFor(name: string): Cover {
  let hash = 7
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return COVER_NAMES[hash % COVER_NAMES.length] as Cover
}

export const INK = '#2e1c22'
export const CREAM = '#fff3d6'

export const WORDMARK = [
  '#....................#.....#.......',
  '#....................#.............',
  '####...#...#..#...#..#..#..#...###.',
  '#...#..#...#..#...#..#.#...#..#...#',
  '#...#..#...#..#...#..##....#..#####',
  '#...#..#...#..#...#..#.#...#..#....',
  '####....####...####..#..#..#...###.',
]

export const OWL = [
  '..kk..............kk..',
  '.kddk............kddk.',
  '.kdbbkkkkkkkkkkkkbbdk.',
  '.kdbbbbbbbbbbbbbbbbdk.',
  '..kbbggggbbbbggggbbk..',
  '..kbgwwwwgbbgwwwwgbk..',
  '..kbgwwwwggggwwwwgbk..',
  '..kbgwkkwgyygwkkwgbk..',
  '..kbgwkkwgyygwkkwgbk..',
  '..kbbggggbyybggggbbk..',
  '..kdbbbbbbbbbbbbbbdk..',
  '.kddblllllllllllbbddk.',
  '.kddblldlldlldllbbddk.',
  'kdddbllllllllllllbdddk',
  'kddbblldlldlldllbbbddk',
  'kddbbllllllllllllbbddk',
  'kddbblldlldlldllbbbddk',
  'kddbbllllllllllllbbddk',
]

/** The owl's eyes, shut. Drawn over rows 5 to 8. */
export const OWL_BLINK = ['bbbb', 'bbbb', 'dkkd', 'bddb']

export const OWL_COLOURS = {
  k: INK,
  d: '#6b4030',
  b: '#94603f',
  l: '#e8c893',
  g: '#f2c14e',
  w: '#fff8e6',
  y: '#e8923a',
}

export const READER = [
  '.....kkkkkk.....',
  '...kkhhhhhhkk...',
  '..khhhHHhhhhhk..',
  '.khhhHHHHhhhhhk.',
  '.khhHHhhhhhhhhk.',
  '.khhhhhhhhhhhhk.',
  '.khhshhsshhshhk.',
  '.khssssssssssdk.',
  '.khsskkssskksdk.',
  '.khsssssssssshk.',
  '..kksssssssskk..',
  '....kkssssdk....',
  '...kttttttttk...',
  '..kttTtttttttk..',
  '.kttTttttttttdk.',
  '.kttTttttttttdk.',
  '.kttttttttttttk.',
]

export const CAT = [
  '...k....k.............',
  '..kck..kck............',
  '..kcckkcck....kkkk....',
  '.kccccccccckkkccccck..',
  '.kcccccccccccdccdccck.',
  'kcckkcckkccccccccccck.',
  'kccccppcccccdccdcccdk.',
  '.kcwwwwwccccccccccccck',
  '.kkccccckddddddddddcck',
  '...kkkkkkkkkkkkkkkkkk.',
]

export const WORM = ['..kkk..', '.kgggk.', 'kgwkgk.', 'kggggk.', '.kkggk.', '..kggk.', '..kggk.']

export const VASE = [
  '....pp....rr..',
  '...pPPp..rRRr.',
  '.rr.pp.pp.rr..',
  'rRRr.gpPPpg...',
  '.rr.g..pp.g...',
  '..g.gg.g.g.gg.',
  '..gg.gggg.gg..',
  '...gg.gg.gg...',
  '.....kkkk.....',
  '.....kvvk.....',
  '....kvvvvk....',
  '...kvVVvvvk...',
  '..kvVVvvvvsk..',
  '..kvVvvvvvsk..',
  '..kvvvvvvssk..',
  '...kvvvvssk...',
  '....kssssk....',
  '....kkkkkk....',
]

export const GLOBE = [
  '.......kkkkkk.......',
  '.....kkggbbbbkk.....',
  '....kbgggbbggbbk....',
  '...kbgGggbbbggbbk...',
  '..oBbgggbbbbbggbbk..',
  '.ooBBbggbbbbbbbgbk..',
  '.okBBbbbbbbbgggbbkk.',
  '.okBbbbbggbbgGggbbk.',
  '.okbbbbggggbbggggbk.',
  '.okbbbbgGggbbbgggbk.',
  '.okbbbbggggbbbbgbbk.',
  '.ookbbbbggbbbbbbbk..',
  '..okbbbbggbbbbbbbk..',
  '..ookbbbgbbbbbbbk...',
  '...ookkbbbbbbbkk....',
  '....ookkkkkkkk.o....',
  '......oooooooo......',
  '.........oo.........',
  '.........oo.........',
  '.....kookkkkook.....',
  '....kok......kok....',
  '....kk........kk....',
]
