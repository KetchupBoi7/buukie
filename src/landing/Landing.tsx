import { lazy, Suspense, useRef, type ReactNode } from 'react'
import { linksUnder } from '../lib/tree'
import { resumeDraft, trySample, upload, useStore } from '../store/store'
import { ExportSteps } from '../ui/BrowserSteps'
import { Box, Button, plural } from '../ui/ui'
import { HeroTitle } from './HeroTitle'
import { Shelf } from './Shelf'
import { useCalm } from './useCalm'

const DecryptedText = lazy(() => import('../reactbits/DecryptedText'))
const REPO = 'https://github.com/KetchupBoi7/buukie'

function Heading({ children }: { children: string }) {
  const calm = useCalm()
  return (
    <h2 className="mb-8 text-3xl font-extrabold tracking-tight md:text-4xl" aria-label={children}>
      {calm ? (
        children
      ) : (
        <Suspense fallback={children}>
          <DecryptedText
            text={children}
            animateOn="view"
            sequential
            speed={28}
            characters="[]{}<>/|-_=+*#"
            encryptedClassName="text-mute"
          />
        </Suspense>
      )}
    </h2>
  )
}

const Section = ({ id, title, children }: { id?: string; title: string; children: ReactNode }) => (
  <section id={id} className="mx-auto max-w-7xl scroll-mt-8 px-5 py-12 md:py-16">
    <Heading>{title}</Heading>
    {children}
  </section>
)

function UploadBox() {
  const input = useRef<HTMLInputElement>(null)
  const draft = useStore((s) => s.draft)
  const tree = useStore((s) => s.tree)
  const open = tree ?? draft?.tree

  return (
    <div className="space-y-6">
      {open && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-white px-5 py-3">
          <span>You have {plural(linksUnder(open).length, 'bookmark')} in progress.</span>
          <Button look="primary" onClick={resumeDraft}>
            Carry on
          </Button>
        </div>
      )}
      <Box title="Your bookmarks file">
        <div className="dither flex flex-col items-center gap-4 px-5 py-9 text-center">
          <input
            ref={input}
            type="file"
            multiple
            tabIndex={-1}
            aria-label="Bookmarks file"
            accept=".html,.htm,.json,.csv,.tsv,.txt,.md"
            className="sr-only"
            onChange={(e) => {
              void upload([...(e.target.files ?? [])])
              e.target.value = ''
            }}
          />
          <p className="cursor-blink hidden bg-black px-2 text-lg md:block">
            Drop it anywhere on this page
          </p>
          <Button
            look="primary"
            className="px-4 py-2 text-lg"
            onClick={() => input.current?.click()}
          >
            Choose a file
          </Button>
          <div className="flex flex-wrap justify-center gap-x-4 bg-black px-2">
            <a
              href="#get-your-file"
              className="py-1 text-soft underline underline-offset-4 hover:text-white"
            >
              How do I get my file?
            </a>
            <button
              type="button"
              onClick={trySample}
              className="py-1 text-soft underline underline-offset-4 hover:text-white"
            >
              Try it with sample bookmarks
            </button>
          </div>
        </div>
      </Box>
    </div>
  )
}

const STEPS = [
  ['Upload', 'Export your bookmarks from your browser and drop the file here.'],
  ['Organise', 'Sort, drag, rename and clean up. Or let buukie suggest folders for you.'],
  ['Download', 'Save the tidy file and import it back into any browser.'],
] as const

const BEFORE = `Bookmarks bar
├─ GitHub
├─ Me at the zoo - YouTube
├─ GitHub
├─ New folder
│  ├─ How do I exit Vim?
│  └─ Cheap flights
├─ New folder (2)
├─ Easy pancakes recipe
└─ GitHub: Let's build from…`

const AFTER = `Bookmarks bar
├─ Dev
│  ├─ GitHub
│  └─ How do I exit Vim?
├─ Food
│  └─ Easy pancakes recipe
├─ Travel
│  └─ Cheap flights
└─ Video
   └─ Me at the zoo - YouTube`

const FEATURES = [
  [
    'Auto-organise',
    'Suggests a folder for each bookmark from its site and title. You check it first.',
  ],
  ['Clean up', 'Finds duplicates, empty folders, and tracking codes stuck on the end of links.'],
  ['Drag and drop', 'Move one bookmark or two hundred. Reorder them, or drop them on a folder.'],
  ['Sort', 'By name, date or site, for one folder or all of them.'],
  ['Search', 'Find anything by title, link, tag or note as you type.'],
  ['Tags and notes', 'Label bookmarks and jot down why you saved them.'],
  ['Undo', 'Every change can be taken back, and your work survives a refresh.'],
  ['Keyboard', 'Everything works without a mouse. Press Ctrl K to find any command.'],
] as const

const FAQ = [
  [
    'Do my bookmarks get sent anywhere?',
    'No. Your file is read inside this page, on your own device. There is no server, account, cookie or analytics. The page also carries a security rule that blocks its own code from sending anything out.',
  ],
  [
    'Does it change the bookmarks in my browser?',
    'No. buukie only works on the file you give it. Nothing in your browser changes until you import the new file yourself.',
  ],
  [
    'Which browsers does it work with?',
    'Any browser that can export bookmarks, including Chrome, Edge, Firefox, Safari, Brave and Opera. You can also use it to move from one to another.',
  ],
  [
    'What happens if I close the tab?',
    'Your work is kept in this browser, on this device, so you can carry on later. "Start over" clears it.',
  ],
  [
    'How does auto-organise decide?',
    'It has a built-in list of well-known sites and words. There is no AI, and it never looks your bookmarks up online. You see every suggestion before anything moves.',
  ],
  [
    'Can it find dead links?',
    'Not yet. Checking a link means visiting it, and this page is not allowed to contact other sites.',
  ],
] as const

export function Landing() {
  return (
    <>
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        <span className="text-lg font-extrabold">buukie</span>
        <nav aria-label="Main" className="flex gap-5">
          <a href="#questions" className="hover:underline">
            Questions
          </a>
          <a href={REPO} className="hover:underline">
            GitHub
          </a>
        </nav>
      </header>

      <main>
        <div className="mx-auto max-w-7xl px-5">
          <HeroTitle />
          <div className="mt-6 grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h1 className="max-w-[16ch] text-4xl font-extrabold leading-[1.1] tracking-tight md:text-5xl">
                Sort out your bookmarks
              </h1>
              <p className="mt-5 max-w-[46ch] text-lg text-soft">
                Upload the file your browser exports, tidy it up, then download it and import it
                back. Your bookmarks never leave your device.
              </p>
            </div>
            <UploadBox />
          </div>
          <div className="mb-8 mt-14">
            <Shelf />
          </div>
        </div>

        <Section title="How it works">
          <ol className="grid gap-8 md:grid-cols-3">
            {STEPS.map(([name, what], i) => (
              <li key={name} className="border-t border-white pt-4">
                <p className="mb-1 text-xl font-bold">
                  {i + 1}. {name}
                </p>
                <p className="text-soft">{what}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="From this to that">
          <div className="grid gap-8 md:grid-cols-2">
            <Box title="Before">
              <pre className="overflow-x-auto p-6 text-mute">{BEFORE}</pre>
            </Box>
            <Box title="After">
              <pre className="overflow-x-auto p-6">{AFTER}</pre>
            </Box>
          </div>
        </Section>

        <Section title="What it can do">
          <dl>
            {FEATURES.map(([name, what]) => (
              <div
                key={name}
                className="grid gap-x-8 border-t border-faint py-4 last:border-b md:grid-cols-[18rem_1fr]"
              >
                <dt className="font-bold">{name}</dt>
                <dd className="text-soft">{what}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="get-your-file" title="Get your bookmarks file">
          <ExportSteps />
        </Section>

        <Section id="questions" title="Questions">
          <div className="max-w-3xl">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-t border-faint last:border-b">
                <summary className="flex gap-4 py-4 font-bold hover:bg-raise">
                  <span aria-hidden="true" className="text-mute">
                    <span className="group-open:hidden">[+]</span>
                    <span className="hidden group-open:inline">[-]</span>
                  </span>
                  {q}
                </summary>
                <p className="max-w-[65ch] pb-5 pl-11 text-soft">{a}</p>
              </details>
            ))}
          </div>
        </Section>
      </main>

      <footer className="mx-auto flex max-w-7xl flex-wrap justify-between gap-x-8 gap-y-3 border-t border-line px-5 py-8 text-mute">
        <span>buukie is free and open source.</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <a href={`${import.meta.env.BASE_URL}privacy/`} className="underline hover:text-white">
            Privacy
          </a>
          <a href={REPO} className="underline hover:text-white">
            Source code
          </a>
          <a href="https://reactbits.dev" className="underline hover:text-white">
            Animations by React Bits
          </a>
        </nav>
      </footer>
    </>
  )
}
