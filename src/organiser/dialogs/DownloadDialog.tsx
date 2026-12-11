import { useState } from 'react'
import { toCsv } from '../../lib/csv'
import { toHtml } from '../../lib/html'
import { toJson } from '../../lib/json'
import { linksUnder, pathLabel } from '../../lib/tree'
import type { Id, Tree } from '../../lib/types'
import { closeDialog, useStore, useTree } from '../../store/store'
import { ImportSteps } from '../../ui/BrowserSteps'
import { Button, Checkbox, Dialog, plural } from '../../ui/ui'

type Format = 'html' | 'json' | 'csv'

const FORMATS: {
  id: Format
  label: string
  type: string
  write: (tree: Tree, from: Id) => string
}[] = [
  {
    id: 'html',
    label: 'Bookmarks file (HTML), for importing into any browser',
    type: 'text/html',
    write: toHtml,
  },
  { id: 'json', label: 'JSON, to keep as a backup', type: 'application/json', write: toJson },
  { id: 'csv', label: 'CSV, for a spreadsheet', type: 'text/csv', write: toCsv },
]

function saveFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function DownloadDialog() {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const [format, setFormat] = useState<Format>('html')
  const [from, setFrom] = useState(tree.root)
  const [saved, setSaved] = useState('')
  const count = linksUnder(tree, from).length

  const download = () => {
    const chosen = FORMATS.find((f) => f.id === format)
    if (!chosen) return
    const name = `buukie-bookmarks-${new Date().toLocaleDateString('sv')}.${format}`
    saveFile(name, chosen.write(tree, from), chosen.type)
    setSaved(name)
  }

  if (saved) {
    return (
      <Dialog
        wide
        title="Downloaded"
        actions={
          <Button look="primary" onClick={closeDialog}>
            Done
          </Button>
        }
      >
        <p className="mb-4">
          {plural(count, 'bookmark')} saved as {saved}.
        </p>
        {format === 'html' && <ImportSteps />}
      </Dialog>
    )
  }

  return (
    <Dialog
      title="Download"
      onSubmit={download}
      actions={
        <Button type="submit" look="primary">
          Download {plural(count, 'bookmark')}
        </Button>
      }
    >
      <fieldset className="mb-5">
        <legend className="mb-1 text-soft">File type</legend>
        {FORMATS.map((f) => (
          <Checkbox
            key={f.id}
            radio
            name="format"
            checked={format === f.id}
            onChange={() => setFormat(f.id)}
          >
            {f.label}
          </Checkbox>
        ))}
      </fieldset>
      {folder !== tree.root && (
        <fieldset>
          <legend className="mb-1 text-soft">What to include</legend>
          <Checkbox
            radio
            name="from"
            checked={from === tree.root}
            onChange={() => setFrom(tree.root)}
          >
            Everything
          </Checkbox>
          <Checkbox radio name="from" checked={from === folder} onChange={() => setFrom(folder)}>
            Only {pathLabel(tree, folder)}
          </Checkbox>
        </fieldset>
      )}
    </Dialog>
  )
}
