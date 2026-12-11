# buukie

Sort out your browser bookmarks. Upload the bookmarks file your browser exports, organise it, and download a clean one to import back.

**[Open buukie](https://ketchupboi7.github.io/buukie/)**

![The buukie landing page](docs/landing.png)

There is no server, account or tracking. Your bookmarks are read inside your browser, and the page's security policy blocks it from sending anything out.

## What it does

![The organiser, with folders on the left and bookmarks on the right](docs/organiser.png)

**Upload**

- Drag in a file, pick one, or paste. You can merge several files.
- Reads bookmark HTML from any browser, Chrome and Firefox JSON, CSV, and plain lists of links.
- Has export steps for each browser, and sample bookmarks to try.

**Organise**

- Drag bookmarks and folders, or move them with the keyboard.
- Create, rename, merge and delete folders. Edit titles and links. Add tags and notes.
- Auto-organise suggests folders from the sites you saved and shows you the plan first.
- Clean up finds duplicates, empty folders and tracking codes in links.
- Search with `tag:name` or `site:name`, sort, select several at once, and undo anything.
- Press `Ctrl K` for every command, or `?` for the shortcuts.

**Download**

- HTML that any browser can import, with folders, dates and icons kept. JSON and CSV too.
- Steps for importing it without ending up with two copies of everything.

![The auto-organise preview](docs/auto-organise.png)

It works on phones too:

<img src="docs/mobile.png" alt="buukie on a phone" width="280">

Your unfinished work stays in your own browser, so a refresh doesn't lose it. **Start over** removes it.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/KetchupBoi7/buukie.git
cd buukie
pnpm install
pnpm dev
```

Then open the address it prints.

| Command          | What it does                                                                 |
| ---------------- | ---------------------------------------------------------------------------- |
| `pnpm build`     | Builds the site into `dist`                                                  |
| `pnpm preview`   | Serves the built site                                                        |
| `pnpm lint`      | Checks code style                                                            |
| `pnpm typecheck` | Checks types                                                                 |
| `pnpm test`      | Runs the unit tests                                                          |
| `pnpm test:e2e`  | Runs the browser tests (first time: `pnpm exec playwright install chromium`) |

## Deploy it

Every push to `main` runs all the checks, then publishes the site to GitHub Pages. To deploy a fork:

1. In the fork, open **Settings > Pages** and set the source to **GitHub Actions**.
2. If you renamed the repo, change `base` in `vite.config.ts`, and the site address in `index.html`, `privacy/index.html` and `public/sitemap.xml`.
3. Push to `main`.

## How it's built

React, TypeScript, Vite, Tailwind, Zustand, dnd kit and TanStack Virtual. Tested with Vitest, Playwright and axe.

```
src/lib         reading, writing, sorting, cleaning and categorising bookmarks
src/store       the bookmark tree, undo history and saved draft
src/organiser   the organiser
src/landing     the landing page
src/ui          buttons, boxes, dialogs
src/reactbits   third-party animated components
privacy         the privacy page
e2e             browser tests
```

## Ideas for later

- Install it as an app that works offline
- Your own auto-organise rules
- Compare two bookmark files
- A light theme

Two things are left out on purpose. Checking for dead links needs a server, and AI sorting would mean sending your bookmarks to someone else.

## Licence

[MIT](LICENSE), except for two third-party parts:

- `src/reactbits` is from [React Bits](https://reactbits.dev), under [its own licence](src/reactbits/NOTICE.md).
- The JetBrains Mono font is under the [Open Font License](src/styles/fonts/OFL.txt).
