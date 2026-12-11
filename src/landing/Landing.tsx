import { useRef, type ReactNode } from 'react'
import { linksUnder } from '../lib/tree'
import { resumeDraft, trySample, upload, useStore } from '../store/store'
import { ExportSteps } from '../ui/BrowserSteps'
import { Glyph, StepIcon } from '../ui/Pixels'
import { Button, plural } from '../ui/ui'
import { Library } from './Library'
import { Shelf } from './Shelf'

const REPO = 'https://github.com/KetchupBoi7/buukie'

const Section = ({ id, title, children }: { id?: string; title: string; children: ReactNode }) => (
  <section id={id} className="mx-auto max-w-6xl scroll-mt-8 px-5 py-12 md:py-14">
    <h2 className="mb-7 font-display text-5xl leading-none">{title}</h2>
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
        <div className="wood pixel-edge flex flex-wrap items-center justify-between gap-3 px-5 py-2">
          <span>You have {plural(linksUnder(open).length, 'bookmark')} in progress.</span>
          <Button look="primary" onClick={resumeDraft}>
            Carry on
          </Button>
        </div>
      )}
      <div className="paper pixel-edge flex flex-col items-center gap-3 px-5 py-7 text-center">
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
        <p className="hidden font-display text-3xl leading-none md:block">
          Drop your bookmarks file here
        </p>
        <Button
          look="primary"
          className="!px-6 !pb-3 !pt-2 font-display text-3xl leading-none"
          onClick={() => input.current?.click()}
        >
          Choose a file
        </Button>
        <div className="flex flex-wrap justify-center gap-x-6">
          <a
            href="#get-your-file"
            className="py-1 text-soft underline underline-offset-4 hover:text-ink"
          >
            How do I get my file?
          </a>
          <button
            type="button"
            onClick={trySample}
            className="py-1 text-soft underline underline-offset-4 hover:text-ink"
          >
            Try it with sample bookmarks
          </button>
        </div>
      </div>
    </div>
  )
}

const STEPS = [
  ['upload', 'Upload', 'Export your bookmarks from your browser and drop the file here.'],
  [
    'organise',
    'Organise',
    'Sort, drag, rename and clean up. Or let buukie suggest folders for you.',
  ],
  ['download', 'Download', 'Save the tidy file and import it back into any browser.'],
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
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <span className="font-display text-4xl leading-none text-candle">buukie</span>
        <nav aria-label="Main" className="flex gap-6">
          <a href="#questions" className="hover:underline">
            Questions
          </a>
          <a href={REPO} className="hover:underline">
            GitHub
          </a>
        </nav>
      </header>

      <main>
        <Library />
        <div className="wood border-b-4 border-night">
          <div className="mx-auto grid max-w-6xl items-center px-5 py-10 gap-x-12 gap-y-8 lg:grid-cols-2">
            <div>
              <h1 className="max-w-[16ch] font-display text-6xl leading-[0.9] md:text-7xl">
                Sort out your bookmarks
              </h1>
              <p className="mt-4 max-w-[46ch] text-lg text-soft">
                Upload the file your browser exports, tidy it up, then download it and import it
                back. Your bookmarks never leave your device.
              </p>
            </div>
            <UploadBox />
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-5 pb-4 pt-14">
          <Shelf />
        </div>

        <Section title="How it works">
          <ol className="grid gap-x-10 gap-y-8 md:grid-cols-3">
            {STEPS.map(([icon, name, what], i) => (
              <li key={name} className="flex gap-5 md:block">
                <span className="shrink-0 md:mb-4 md:block">
                  <StepIcon step={icon} />
                </span>
                <div>
                  <p className="font-display text-3xl leading-none mb-2">
                    {i + 1}. {name}
                  </p>
                  <p className="text-soft">{what}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="From this to that">
          {/* The two pages of an open book. */}
          <div className="paper grid shadow-[0_0_0_8px_#9c3445,0_0_0_12px_#2e1c22] md:mx-2 md:grid-cols-2">
            <div className="p-6 md:px-9 md:py-8 md:shadow-[inset_-4px_0_0_#b99c6f,inset_-10px_0_0_#d3ba83,inset_-18px_0_0_#e4d2a3]">
              <h3 className="mb-3 font-display text-3xl leading-none">Before</h3>
              <pre className="overflow-x-auto font-sans text-soft">{BEFORE}</pre>
            </div>
            <div className="border-t-4 border-faint p-6 md:border-0 md:px-9 md:py-8 md:shadow-[inset_4px_0_0_#b99c6f,inset_10px_0_0_#d3ba83,inset_18px_0_0_#e4d2a3]">
              <h3 className="mb-3 font-display text-3xl leading-none">After</h3>
              <pre className="overflow-x-auto font-sans">{AFTER}</pre>
            </div>
          </div>
        </Section>

        <Section title="What it can do">
          {/* Cards from a library catalogue: title, red rule, notes, and the hole for the rod. */}
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(([name, what]) => (
              <div key={name} className="paper pixel-edge flex flex-col px-4 pb-3 pt-3">
                <dt className="border-b-4 border-pick pb-1 font-display text-3xl leading-none">
                  {name}
                </dt>
                <dd className="mb-4 mt-2 leading-snug text-soft">{what}</dd>
                <span aria-hidden="true" className="mx-auto mt-auto size-3 bg-night" />
              </div>
            ))}
          </dl>
        </Section>

        <Section id="get-your-file" title="Get your bookmarks file">
          <div className="paper pixel-edge p-5 md:p-8">
            <ExportSteps />
          </div>
        </Section>

        <Section id="questions" title="Questions">
          <div className="max-w-3xl border-t-4 border-faint">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-b-4 border-faint">
                <summary className="flex items-center gap-4 px-2 py-3 hover:bg-raise">
                  <Glyph name="plus" className="size-3.5 shrink-0 text-candle group-open:hidden" />
                  <Glyph
                    name="minus"
                    className="hidden size-3.5 shrink-0 text-candle group-open:block"
                  />
                  {q}
                </summary>
                <p className="max-w-[60ch] pb-5 pl-9.5 text-soft">{a}</p>
              </details>
            ))}
          </div>
        </Section>
      </main>

      <div aria-hidden="true" className="shelf-edge mt-8" />
      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-8 gap-y-3 px-5 py-8 text-mute">
        <span>buukie is free and open source.</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <a href={`${import.meta.env.BASE_URL}privacy/`} className="underline hover:text-ink">
            Privacy
          </a>
          <a href={REPO} className="underline hover:text-ink">
            Source code
          </a>
        </nav>
      </footer>
    </>
  )
}
