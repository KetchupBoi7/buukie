import { COVERS, CREAM, INK, coverFor } from '../pixel/art'

/** A small picture: one character per pixel, one path per colour. */
function Pixels({
  rows,
  colours,
  className,
}: {
  rows: readonly string[]
  colours: Record<string, string>
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${rows[0]?.length} ${rows.length}`}
      shapeRendering="crispEdges"
      className={className}
    >
      {Object.entries(colours).map(([key, colour]) => (
        <path
          key={key}
          fill={colour}
          d={rows
            .flatMap((row, y) =>
              [...row].map((cell, x) => (cell === key ? `M${x} ${y}h1v1h-1z` : '')),
            )
            .join('')}
        />
      ))}
    </svg>
  )
}

const BOOK = [
  '.kkkkkkk.',
  'kllmmmmdk',
  'klmmmmmdk',
  'klmwwwmdk',
  'klmmmmmdk',
  'klmmmmmdk',
  'klmmmmmdk',
  'kdddddddk',
  'kwwwwwwwk',
  '.kkkkkkk.',
]

/** A folder is a book. The same name always has the same cover. */
export function Book({ name, className = 'size-5' }: { name: string; className?: string }) {
  const [d, m, l] = COVERS[coverFor(name)]
  return <Pixels rows={BOOK} colours={{ k: INK, d, m, l, w: CREAM }} className={className} />
}

const STEPS = {
  upload: [
    '.......kk.......',
    '......kyyk......',
    '.....kyyyyk.....',
    '....kyyyyyyk....',
    '....kkkyykkk....',
    '......kyyk......',
    '......kyyk......',
    '......kkkk......',
    '.kkkkk....kkkkk.',
    'kwwwwwwkkwwwwwwk',
    'kwttttwkkwttttwk',
    'kwwwwwwkkwwwwwwk',
    'kwtttwwkkwtttwwk',
    'kwwwwwwkkwwwwwwk',
    'krrrrrrkkrrrrrrk',
    '.kkkkkkkkkkkkkk.',
  ],
  organise: [
    '................',
    '.kkkk...kkkk....',
    '.krrk...knnk....',
    '.krrkkkkknnkkkk.',
    '.kyykggkknnkppk.',
    '.krrkggkkyykppk.',
    '.krrkwwkknnkyyk.',
    '.krrkwwkknnkppk.',
    '.krrkggkknnkppk.',
    '.kyykggkkyykppk.',
    '.krrkggkknnkppk.',
    '.krrkggkknnkppk.',
    'kkkkkkkkkkkkkkkk',
    'kooooooooooooook',
    'kOOOOOOOOOOOOOOk',
    'kkkkkkkkkkkkkkkk',
  ],
  download: [
    '......kkkk......',
    '......kyyk......',
    '......kyyk......',
    '....kkkyykkk....',
    '....kyyyyyyk....',
    '.....kyyyyk.....',
    '......kyyk......',
    '.......kk.......',
    '.kkkkk....kkkkk.',
    'kwwwwwwkkwwwwwwk',
    'kwttttwkkwttttwk',
    'kwwwwwwkkwwwwwwk',
    'kwtttwwkkwtttwwk',
    'kwwwwwwkkwwwwwwk',
    'kggggggkkggggggk',
    '.kkkkkkkkkkkkkk.',
  ],
}
const STEP_COLOURS = {
  k: INK,
  y: '#f2c14e',
  w: CREAM,
  t: '#b99c6f',
  r: COVERS.red[1],
  g: COVERS.green[2],
  n: COVERS.blue[2],
  p: COVERS.purple[2],
  o: '#b88350',
  O: '#98653f',
}
export const StepIcon = ({ step }: { step: keyof typeof STEPS }) => (
  <Pixels rows={STEPS[step]} colours={STEP_COLOURS} className="size-20" />
)

const GLYPHS = {
  right: ['#....', '##...', '###..', '####.', '###..', '##...', '#....'],
  plus: ['..##..', '..##..', '######', '######', '..##..', '..##..'],
  minus: ['......', '......', '######', '######', '......', '......'],
  tick: ['........#', '.......##', '#.....##.', '##...##..', '.##.##...', '..###....', '...#.....'],
  dot: ['.##.', '####', '####', '.##.'],
  search: [
    '.####...',
    '#....#..',
    '#....#..',
    '#....#..',
    '#....#..',
    '.#####..',
    '.....##.',
    '......##',
  ],
}

/** One-colour symbols that take the colour of the text around them. */
export const Glyph = ({
  name,
  className = 'size-3',
}: {
  name: keyof typeof GLYPHS
  className?: string
}) => <Pixels rows={GLYPHS[name]} colours={{ '#': 'currentColor' }} className={className} />

/** The box part of a checkbox. */
export const Tick = ({ on, radio }: { on: boolean; radio?: boolean | undefined }) => (
  <span
    aria-hidden="true"
    className={`grid size-[18px] shrink-0 place-items-center border-2 ${radio ? 'rounded-full' : ''} ${on ? 'border-ink bg-pick text-onpick' : 'border-line group-hover:border-ink'}`}
  >
    {on && <Glyph name={radio ? 'dot' : 'tick'} className={radio ? 'size-2' : 'w-3'} />}
  </span>
)
