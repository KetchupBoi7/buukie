import { useMemo, useState } from 'react'
import { applySuggestions, suggest, type Scope } from '../../lib/categorise'
import { findEmptyFolders } from '../../lib/clean'
import { childrenOf, isInside, pathLabel, remove } from '../../lib/tree'
import type { Id } from '../../lib/types'
import { siteLabel } from '../../lib/url'
import { closeDialog, commit, useStore, useTree } from '../../store/store'
import { Glyph } from '../../ui/Pixels'
import { Button, Checkbox, Dialog, Input, plural } from '../../ui/ui'
import { titleOf } from '../actions'

export function OrganiseDialog() {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const loose = useMemo(() => suggest(tree, folder, 'loose'), [tree, folder])
  const all = useMemo(() => suggest(tree, folder, 'all'), [tree, folder])
  const [scope, setScope] = useState<Scope>(
    // Folders you have already filed are only touched by default when nothing is loose.
    loose.folders.length || loose.alone.length ? 'loose' : 'all',
  )
  const [skipFolders, setSkipFolders] = useState<ReadonlySet<string>>(new Set())
  const [skipLinks, setSkipLinks] = useState<ReadonlySet<Id>>(new Set())
  const [names, setNames] = useState<Record<string, string>>({})
  const [tidy, setTidy] = useState(true)

  const { folders: suggestions, alone } = scope === 'loose' ? loose : all
  const here = pathLabel(tree, folder)
  const existing = new Set(
    childrenOf(tree, folder).flatMap((n) => (n.kind === 'folder' ? [n.title.toLowerCase()] : [])),
  )
  const chosen = suggestions
    .filter((s) => !skipFolders.has(s.name))
    .map((s) => ({
      name: names[s.name]?.trim() || s.name,
      links: s.links.filter((l) => !skipLinks.has(l.id)),
    }))
    .filter((s) => s.links.length)
  const total = chosen.reduce((n, s) => n + s.links.length, 0)

  const toggle = <T,>(set: ReadonlySet<T>, value: T) => {
    const next = new Set(set)
    if (!next.delete(value)) next.add(value)
    return next
  }

  const apply = () => {
    let next = applySuggestions(tree, folder, chosen)
    if (tidy && scope === 'all') {
      // Only folders this move emptied, and only inside the folder being organised.
      const emptyBefore = new Set(findEmptyFolders(tree).map((f) => f.id))
      const emptied = findEmptyFolders(next)
        .map((f) => f.id)
        .filter((id) => !emptyBefore.has(id) && id !== folder && isInside(next, id, folder))
      next = remove(next, emptied)
    }
    closeDialog()
    commit(`Organised ${plural(total, 'bookmark')} into ${plural(chosen.length, 'folder')}`, next)
  }

  return (
    <Dialog
      wide
      title="Auto-organise"
      onSubmit={() => total && apply()}
      actions={
        <Button type="submit" look="primary" disabled={!total}>
          {total ? `Organise ${plural(total, 'bookmark')}` : 'Nothing to organise'}
        </Button>
      }
    >
      <p className="mb-4 text-soft">
        buukie guesses a folder from each bookmark&apos;s site and title. Nothing moves until you
        press the button, and you can undo it.
      </p>
      <fieldset className="mb-5">
        <legend className="mb-1 text-soft">Which bookmarks</legend>
        <Checkbox radio name="scope" checked={scope === 'loose'} onChange={() => setScope('loose')}>
          Only loose ones in {here}
        </Checkbox>
        <Checkbox radio name="scope" checked={scope === 'all'} onChange={() => setScope('all')}>
          Everything in {here}, including inside its folders
        </Checkbox>
        {scope === 'all' && (
          <div className="pl-11">
            <Checkbox checked={tidy} onChange={setTidy}>
              Delete folders this leaves empty
            </Checkbox>
          </div>
        )}
      </fieldset>

      {suggestions.length ? (
        <ul className="border-t border-faint">
          {suggestions.map((s) => {
            const on = !skipFolders.has(s.name)
            const name = names[s.name] ?? s.name
            return (
              <li key={s.name} className="border-b border-faint py-2">
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={on}
                    label={`Use the folder ${name}`}
                    onChange={() => setSkipFolders(toggle(skipFolders, s.name))}
                  />
                  <Input
                    aria-label={`Name for the ${s.name} folder`}
                    className="!w-44 !py-1"
                    value={name}
                    disabled={!on}
                    onChange={(e) => setNames({ ...names, [s.name]: e.target.value })}
                  />
                  <span className="text-mute">
                    {plural(s.links.length, 'bookmark')}
                    {existing.has(name.trim().toLowerCase()) && ', joins your folder'}
                  </span>
                </div>
                {on && (
                  <details className="group mt-1 pl-11">
                    <summary className="w-fit text-mute hover:text-ink">
                      <Glyph name="right" className="mr-2 inline-block h-3 group-open:rotate-90" />
                      Check the list
                    </summary>
                    <div className="mt-1">
                      {s.links.map((l) => (
                        <Checkbox
                          key={l.id}
                          checked={!skipLinks.has(l.id)}
                          onChange={() => setSkipLinks(toggle(skipLinks, l.id))}
                        >
                          <span className="flex gap-4">
                            <span className="min-w-0 flex-1 truncate">{titleOf(l)}</span>
                            <span className="shrink-0 text-mute">{siteLabel(l.url)}</span>
                          </span>
                        </Checkbox>
                      ))}
                    </div>
                  </details>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p>Nothing here needs moving. buukie has no better folder to suggest.</p>
      )}
      {alone.length > 0 && (
        <details className="group mt-4">
          <summary className="w-fit text-mute hover:text-ink">
            <Glyph name="right" className="mr-2 inline-block h-3 group-open:rotate-90" />
            {plural(alone.length, 'bookmark')} will stay put, to avoid folders with one thing inside
          </summary>
          <ul className="mt-1 pl-5">
            {alone.map((l) => (
              <li key={l.id} className="flex gap-4">
                <span className="min-w-0 flex-1 truncate">{titleOf(l)}</span>
                <span className="shrink-0 text-mute">{siteLabel(l.url)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Dialog>
  )
}
