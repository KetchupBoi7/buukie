import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'

/** Every test fails on a console error or on any request that leaves the site. */
const test = base.extend<{ watched: undefined }>({
  watched: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = []
      page.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
      page.on('console', (m) => {
        if (m.type() === 'error') problems.push(`console: ${m.text()}`)
      })
      page.on('request', (r) => {
        const url = new URL(r.url())
        const ours = url.origin === new URL(baseURL ?? '').origin
        if (!ours && !/^(data|blob):$/.test(url.protocol)) problems.push(`outside: ${r.url()}`)
      })
      await use(undefined)
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
})

const FILE = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 ADD_DATE="100" PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>
    <DL><p>
        <DT><A HREF="https://alpha.example/" ADD_DATE="1000">Alpha</A>
        <DT><A HREF="https://beta.example/?a=1&amp;b=2" ADD_DATE="2000">Beta &amp; co</A>
        <DT><A HREF="https://github.com/" ADD_DATE="3000">GitHub</A>
        <DT><H3 ADD_DATE="101">Box</H3>
        <DL><p>
            <DT><A HREF="https://gamma.example/" ADD_DATE="4000">Gamma</A>
        </DL><p>
    </DL><p>
</DL><p>
`

const upload = async (page: Page, html = FILE, name = 'my-export.html') => {
  await page
    .getByLabel('Bookmarks file', { exact: true })
    .setInputFiles({ name, mimeType: 'text/html', buffer: Buffer.from(html) })
  await expect(page.getByRole('grid', { name: 'Bookmarks' })).toBeVisible()
}

const row = (page: Page, name: string) => page.getByRole('row').filter({ hasText: name })
const rowTitles = (page: Page) =>
  page
    .getByRole('row')
    .evaluateAll((rows) =>
      rows
        .sort((a, b) => Number(a.ariaRowIndex) - Number(b.ariaRowIndex))
        .map((r) => r.querySelector('.truncate')?.textContent),
    )
const folder = (page: Page, name: string) =>
  page.getByRole('tree').getByRole('treeitem').filter({ hasText: name })

const download = async (page: Page) => {
  await page.getByRole('banner').getByRole('button', { name: 'Download' }).click()
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page
      .getByRole('dialog')
      .getByRole('button', { name: /^Download \d/ })
      .click(),
  ])
  return { name: file.suggestedFilename(), text: await readFile(await file.path(), 'utf8') }
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
})

test('upload, organise, download', async ({ page }) => {
  await upload(page)

  // GitHub would be alone in a new folder, so it stays where it is.
  await page.getByRole('button', { name: 'Auto-organise' }).click()
  await expect(page.getByText('1 bookmark will stay put')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nothing to organise' })).toBeDisabled()
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'New bookmark' }).click()
  await page.getByRole('dialog').getByLabel('Link').fill('https://gitlab.com/')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()

  await expect(page.getByText('Opened 4 bookmarks')).toBeVisible()

  await page.getByRole('button', { name: 'Auto-organise' }).click()
  await page.getByRole('button', { name: 'Organise 2 bookmarks' }).click()
  await expect(folder(page, 'Dev')).toBeVisible()

  const { name, text } = await download(page)
  expect(name).toMatch(/^buukie-bookmarks-\d{4}-\d{2}-\d{2}\.html$/)
  expect(text).toMatch(/^<!DOCTYPE NETSCAPE-Bookmark-file-1>/)
  expect(text).toContain('PERSONAL_TOOLBAR_FOLDER="true">Bookmarks bar</H3>')
  expect(text).toMatch(/>Dev<\/H3>\s*<DL><p>\s*<DT><A HREF="https:\/\/github\.com\/"/)
  expect(text).toContain(
    '<A HREF="https://beta.example/?a=1&amp;b=2" ADD_DATE="2000">Beta &amp; co</A>',
  )
  expect(text.match(/<DT><A /g)).toHaveLength(5)
  await expect(page.getByText('Then remove the old ones')).toBeVisible()
})

test('a file that is not bookmarks gets a clear message', async ({ page }) => {
  await page.getByLabel('Bookmarks file', { exact: true }).setInputFiles({
    name: 'holiday.html',
    mimeType: 'text/html',
    buffer: Buffer.from('<html><body>hello</body></html>'),
  })
  await expect(page.getByText('holiday.html has no bookmarks in it')).toBeVisible()
})

test('drag a bookmark onto a folder, reorder, and undo', async ({ page }) => {
  await upload(page)
  const drag = async (from: string, to: { x: number; y: number }) => {
    const box = await row(page, from).boundingBox()
    if (!box) throw new Error('row not on screen')
    await page.mouse.move(box.x + 200, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + 220, box.y + box.height / 2 + 10, { steps: 4 })
    await page.mouse.move(to.x, to.y, { steps: 8 })
    await page.mouse.up()
  }
  const target = await folder(page, 'Box').boundingBox()
  if (!target) throw new Error('folder not on screen')
  await drag('Alpha', { x: target.x + 80, y: target.y + target.height / 2 })
  await expect(page.getByText('Moved "Alpha" to Bookmarks bar / Box')).toBeVisible()
  expect(await rowTitles(page)).toEqual(['Beta & co', 'GitHub', 'Box'])

  await page.keyboard.press('Control+z')
  expect(await rowTitles(page)).toEqual(['Alpha', 'Beta & co', 'GitHub', 'Box'])

  const first = await row(page, 'Alpha').boundingBox()
  if (!first) throw new Error('row not on screen')
  await drag('GitHub', { x: first.x + 200, y: first.y + 4 })
  expect(await rowTitles(page)).toEqual(['GitHub', 'Alpha', 'Beta & co', 'Box'])
})

test('everything works from the keyboard', async ({ page }) => {
  await upload(page)
  const list = page.getByRole('grid', { name: 'Bookmarks' })
  await list.focus()

  // Select the first two, then move them by typing the folder's name.
  await page.keyboard.press('Space')
  await page.keyboard.press('Shift+ArrowDown')
  await expect(page.getByText('2 selected')).toBeVisible()
  await page.keyboard.press('m')
  await page.keyboard.type('Box')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Moved 2 items to Bookmarks bar / Box')).toBeVisible()

  // Reorder, delete, undo.
  await list.focus()
  await page.keyboard.press('Home')
  await page.keyboard.press('Alt+ArrowDown')
  expect(await rowTitles(page)).toEqual(['Box', 'GitHub'])
  await page.keyboard.press('Delete')
  expect(await rowTitles(page)).toEqual(['Box'])
  await page.keyboard.press('Control+z')
  expect(await rowTitles(page)).toEqual(['Box', 'GitHub'])

  // Escape closes a dialog and gives focus back.
  await page.keyboard.press('e')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(list).toBeFocused()

  // The palette reaches a folder; Backspace goes back up.
  await page.keyboard.press('Control+k')
  await page.keyboard.type('Gamma')
  await page.keyboard.press('Enter')
  await expect(row(page, 'Gamma')).toHaveAttribute('aria-selected', 'true')

  await page.keyboard.press('/')
  await page.keyboard.type('github')
  await expect(page.getByRole('heading', { name: '1 result' })).toBeVisible()
})

test('the folder tree works with arrow keys', async ({ page }) => {
  await upload(page)
  await folder(page, 'Bookmarks bar').focus()
  await page.keyboard.press('ArrowRight')
  await expect(folder(page, 'Box')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(row(page, 'Gamma')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(folder(page, 'Bookmarks bar')).toBeFocused()
})

test('edit, tag, search and sort', async ({ page }) => {
  await upload(page)
  await row(page, 'Alpha').dblclick()
  await page.getByLabel('Title').fill('Zulu')
  await page.getByLabel('Tags').fill('one, two')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByRole('button', { name: '#one' }).click()
  await expect(page.getByRole('heading', { name: '1 result' })).toBeVisible()
  await page.getByRole('button', { name: '#one' }).click()

  await page.getByRole('button', { name: 'Sort', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Sort' }).click()
  expect(await rowTitles(page)).toEqual(['Box', 'Beta & co', 'GitHub', 'Zulu'])

  const { text } = await download(page)
  expect(text).toContain('TAGS="one,two">Zulu</A>')
})

test('clean up the sample bookmarks', async ({ page }) => {
  await page.getByRole('button', { name: 'Try it with sample bookmarks' }).click()
  await page.getByRole('button', { name: 'Clean up' }).click()
  await page.getByRole('button', { name: 'Remove duplicates' }).click()
  await expect(page.getByRole('heading', { name: 'No duplicates' })).toBeVisible()
  await page.getByRole('button', { name: 'Delete empty folders' }).click()
  await page.getByRole('button', { name: 'Clean links' }).click()
  await expect(page.getByRole('heading', { name: 'No trackers' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(folder(page, 'New folder (2)')).toBeHidden()
})

test('work survives a refresh, and starting over clears it', async ({ page }) => {
  await upload(page)
  await row(page, 'Alpha').click()
  await page.keyboard.press('Delete')
  await page.waitForTimeout(800)
  await page.reload()
  await expect(row(page, 'Beta')).toBeVisible()
  await expect(row(page, 'Alpha')).toHaveCount(0)

  await page.getByRole('button', { name: 'buukie' }).click()
  await page.getByRole('button', { name: 'Carry on' }).click()
  await expect(row(page, 'Beta')).toBeVisible()

  await page.getByRole('button', { name: 'Start over' }).click()
  await page.getByRole('button', { name: 'Clear everything' }).click()
  await expect(page.getByRole('heading', { name: 'Sort out your bookmarks' })).toBeVisible()
  await page.waitForTimeout(600)
  await page.reload()
  await expect(page.getByText('in progress')).toHaveCount(0)
})

test('uploading again asks before replacing', async ({ page }) => {
  await upload(page)
  await page.getByRole('button', { name: 'buukie' }).click()
  await page.getByLabel('Bookmarks file', { exact: true }).setInputFiles({
    name: 'b.html',
    mimeType: 'text/html',
    buffer: Buffer.from('<DL><A HREF="https://new.example">New one</A></DL>'),
  })
  await page.getByRole('button', { name: 'Add to them' }).click()
  await expect(page.getByText('Added 1 bookmark')).toBeVisible()
  await expect(folder(page, 'All bookmarks')).toContainText('5')
})

test('10,000 bookmarks stay smooth', async ({ page }) => {
  const rows = Array.from(
    { length: 10_000 },
    (_, i) => `<DT><A HREF="https://s${i}.example/">Bookmark ${i}</A>`,
  )
  await upload(page, `<DL><p>\n${rows.join('\n')}\n</DL>`)
  expect(await page.getByRole('row').count()).toBeLessThan(80)
  const started = Date.now()
  await page.getByRole('searchbox').fill('Bookmark 9999')
  await expect(page.getByRole('heading', { name: '1 result' })).toBeVisible()
  expect(Date.now() - started).toBeLessThan(2000)
})

test('hostile bookmarks stay harmless', async ({ page }) => {
  await upload(
    page,
    `<DL><A HREF="javascript:document.title='hacked'">Run me</A>
     <A HREF="https://x.example" ICON="https://tracker.example/i.png">&lt;img src=x onerror="document.title='hacked'"&gt;</A></DL>`,
  )
  await row(page, 'Run me').hover()
  await expect(row(page, 'Run me').getByRole('link')).toHaveCount(0)
  await expect(page.getByRole('row').locator('img')).toHaveCount(0)
  expect(await page.title()).toContain('buukie')
})

// Uses the plain test, because the browser reports the block as a console error.
base('the page is not allowed to contact anyone', async ({ page, baseURL }) => {
  await page.goto('./')
  const blocked = await page.evaluate(
    (url) =>
      fetch(url).then(
        () => false,
        () => true,
      ),
    baseURL ?? '',
  )
  expect(blocked).toBe(true)
})

test.describe('accessibility', () => {
  const check = async (page: Page) => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([])
  }

  test('landing page', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await check(page)
  })

  test('privacy page', async ({ page }) => {
    await page.goto('./privacy/')
    await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible()
    await check(page)
  })

  test('organiser and its dialogs', async ({ page }) => {
    await upload(page)
    await row(page, 'Alpha').click()
    await check(page)
    for (const name of ['Auto-organise', 'Clean up', 'Add bookmarks', 'Move', 'Tag', 'Download']) {
      await page.getByRole('button', { name, exact: true }).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await check(page)
      await page.keyboard.press('Escape')
    }
  })
})

test('reduced motion turns the animations off', async ({ page }) => {
  const room = page.getByRole('img', { name: /library/ })
  const moves = async () => {
    const look = () => room.evaluate((el) => (el as HTMLCanvasElement).toDataURL())
    const before = await look()
    await page.waitForTimeout(1200)
    return (await look()) !== before
  }
  expect(await moves()).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await expect(room).toBeVisible()
  await page.waitForTimeout(300)
  expect(await moves()).toBe(false)
})

test('fits a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const overflows = () =>
    page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  expect(await overflows()).toBe(false)
  await upload(page)
  expect(await overflows()).toBe(false)
  await page.getByRole('button', { name: 'Show folders and tools' }).click()
  await folder(page, 'Box').click()
  await expect(row(page, 'Gamma')).toBeVisible()
})
