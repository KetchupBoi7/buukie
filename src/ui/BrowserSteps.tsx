import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

interface Guide {
  id: string
  name: string
  exporting: string[]
  importing: string[]
}

const GUIDES: Guide[] = [
  {
    id: 'chrome',
    name: 'Chrome',
    exporting: [
      'Open Chrome and press Ctrl+Shift+O (Cmd+Option+B on a Mac). The bookmark manager opens.',
      'Click the three dots in its top right corner.',
      'Choose "Export bookmarks" and save the file.',
    ],
    importing: [
      'Press Ctrl+Shift+O (Cmd+Option+B on a Mac) to open the bookmark manager.',
      'Click the three dots in its top right corner and choose "Import bookmarks".',
      'Pick the file you downloaded.',
    ],
  },
  {
    id: 'edge',
    name: 'Edge',
    exporting: [
      'Press Ctrl+Shift+O to open favorites.',
      'Click the three dots at the top of the panel.',
      'Choose "Export favorites" and save the file.',
    ],
    importing: [
      'Press Ctrl+Shift+O to open favorites.',
      'Click the three dots at the top of the panel and choose "Import favorites".',
      'Choose to import from an HTML file, then pick the file you downloaded.',
    ],
  },
  {
    id: 'firefox',
    name: 'Firefox',
    exporting: [
      'Press Ctrl+Shift+O (Cmd+Shift+O on a Mac) to open the library.',
      'Click "Import and Backup" at the top.',
      'Choose "Export Bookmarks to HTML" and save the file.',
    ],
    importing: [
      'Press Ctrl+Shift+O (Cmd+Shift+O on a Mac) to open the library.',
      'Click "Import and Backup" and choose "Import Bookmarks from HTML".',
      'Pick the file you downloaded.',
    ],
  },
  {
    id: 'safari',
    name: 'Safari',
    exporting: [
      'Open the File menu at the top of the screen.',
      'Choose "Export", then "Bookmarks", and save the file.',
    ],
    importing: [
      'Open the File menu, then "Import From".',
      'Choose "Bookmarks HTML File" and pick the file you downloaded.',
    ],
  },
  {
    id: 'other',
    name: 'Brave, Opera, others',
    exporting: [
      'Press Ctrl+Shift+O, or find Bookmarks in the main menu.',
      'Look for "Export" in the menu on that page. It may be behind three dots.',
      'Save the HTML file.',
    ],
    importing: [
      'Press Ctrl+Shift+O, or find Bookmarks in the main menu.',
      'Look for "Import" on that page and pick the file you downloaded.',
    ],
  },
]

function Tabs({ label, render }: { label: string; render: (guide: Guide) => ReactNode }) {
  const id = useId()
  const [at, setAt] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const guide = GUIDES[at] as Guide

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (at + step + GUIDES.length) % GUIDES.length
    setAt(next)
    tabs.current[next]?.focus()
  }

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="flex flex-wrap gap-1 border-b-4 border-pick"
        onKeyDown={onKeyDown}
      >
        {GUIDES.map((g, i) => (
          <button
            key={g.id}
            ref={(el) => {
              tabs.current[i] = el
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${g.id}`}
            aria-selected={i === at}
            aria-controls={`${id}-panel`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
            className={`px-3 pb-1 pt-1.5 ${i === at ? 'bg-pick text-onpick' : 'bg-raise text-soft hover:bg-faint hover:text-ink'}`}
          >
            {g.name}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${guide.id}`}>
        {render(guide)}
      </div>
    </div>
  )
}

const Steps = ({ steps }: { steps: string[] }) => (
  <ol className="mt-4 max-w-[65ch] space-y-2">
    {steps.map((step, i) => (
      <li key={step} className="flex gap-4">
        <span aria-hidden="true" className="shrink-0 text-mute">
          {i + 1}.
        </span>
        <span>{step}</span>
      </li>
    ))}
  </ol>
)

export const ExportSteps = () => (
  <Tabs label="Your browser" render={(g) => <Steps steps={g.exporting} />} />
)

/** Browsers add imported bookmarks to what is there, so replacing needs care. */
export const ImportSteps = () => (
  <>
    <h3 className="mb-2 font-display text-2xl leading-none">Put them back in your browser</h3>
    <Tabs label="Your browser" render={(g) => <Steps steps={g.importing} />} />
    <h3 className="mb-2 mt-6 font-display text-2xl leading-none">Then remove the old ones</h3>
    <p className="max-w-[65ch] text-soft">
      Importing adds to your bookmarks and does not replace them. Check that the new ones look
      right, then delete the old copies. Keep the file you first exported until you are happy, so
      you can always go back.
    </p>
  </>
)
