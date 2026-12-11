import { Component, lazy, Suspense, type ReactNode } from 'react'
import { useCalm } from './useCalm'

const ASCIIText = lazy(() => import('../reactbits/ASCIIText'))
const LetterGlitch = lazy(() => import('../reactbits/LetterGlitch'))

const PIXELS = [
  '#....................#.....#.......',
  '#....................#.............',
  '####...#...#..#...#..#..#..#...###.',
  '#...#..#...#..#...#..#.#...#..#...#',
  '#...#..#...#..#...#..##....#..#####',
  '#...#..#...#..#...#..#.#...#..#....',
  '####....####...####..#..#..#...###.',
]

/** The title as square cells, for reduced motion and for browsers without WebGL. */
const Still = () => (
  <div aria-hidden="true" className="grid h-full place-items-center">
    <svg
      viewBox={`0 0 ${PIXELS[0]?.length} ${PIXELS.length}`}
      className="w-[min(88%,46rem)] fill-white"
    >
      {PIXELS.flatMap((line, y) =>
        [...line].map((cell, x) =>
          cell === '#' ? (
            <rect key={`${x}-${y}`} x={x + 0.05} y={y + 0.05} width={0.9} height={0.9} />
          ) : null,
        ),
      )}
    </svg>
  </div>
)

/** If the graphics fail for any reason, the still title takes over. */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  override render() {
    return this.state.failed ? <Still /> : this.props.children
  }
}

export function HeroTitle() {
  const calm = useCalm()
  return (
    <div className="relative h-[clamp(5rem,28vw,19rem)]">
      {calm ? (
        <Still />
      ) : (
        <Guard>
          <Suspense fallback={<Still />}>
            <div
              aria-hidden="true"
              className="absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_center,transparent_40%,black_75%)]"
            >
              <LetterGlitch
                glitchColors={['#ffffff', '#9b9b9b', '#4a4a4a']}
                baseColor="#6a6a6a"
                backgroundColor="#000000"
                characters="[]{}<>/|-_=+*#.:;"
                fontFamily="'JetBrains Mono', monospace"
                clickEffect="none"
                interactive={false}
                edgeFade={0.2}
              />
            </div>
            <div aria-hidden="true" className="absolute inset-0">
              <ASCIIText
                text="buukie"
                asciiFontSize={innerWidth < 640 ? 6 : 10}
                fontFamily="'JetBrains Mono', monospace"
                fontWeight={800}
                textColor="#ffffff"
                colors={['#ffffff', '#e6e6e6', '#b5b5b5']}
                textScale={2}
                blocks={0.85}
                charset=" .:-=+*xoO#%@"
                chroma={0}
                hueShift={0}
                waves={0.5}
                tilt={0.7}
                clickRipple={false}
              />
            </div>
          </Suspense>
        </Guard>
      )}
    </div>
  )
}
