import { useMemo, useState, type ReactNode } from 'react'
import {
  cleanTracked,
  findDuplicates,
  findEmptyFolders,
  findTracked,
  removeDuplicates,
} from '../../lib/clean'
import { pathLabel, remove } from '../../lib/tree'
import type { Id } from '../../lib/types'
import { commit, useTree } from '../../store/store'
import { Glyph } from '../../ui/Pixels'
import { Button, Checkbox, Dialog, plural } from '../../ui/ui'
import { titleOf } from '../actions'

const SHOWN = 100

function Section({
  title,
  about,
  action,
  children,
}: {
  title: string
  about: string
  action?: ReactNode
  children?: ReactNode
}) {
  return (
    <section className="border-b border-faint py-4 first-of-type:pt-0 last:border-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 className="font-display text-2xl leading-none">{title}</h3>
        {action}
      </div>
      <p className="text-mute">{about}</p>
      {children && (
        <details className="group mt-2">
          <summary className="w-fit text-soft hover:text-ink">
            <Glyph name="right" className="mr-2 inline-block h-3 group-open:rotate-90" />
            Check the list
          </summary>
          <div className="mt-2 space-y-3">{children}</div>
        </details>
      )}
    </section>
  )
}

const More = ({ total }: { total: number }) =>
  total > SHOWN ? <p className="text-mute">And {(total - SHOWN).toLocaleString()} more.</p> : null

export function CleanDialog() {
  const tree = useTree()
  const [done, setDone] = useState('')
  const [keep, setKeep] = useState<Record<string, Id>>({})

  const groups = useMemo(() => findDuplicates(tree), [tree])
  const empty = useMemo(() => findEmptyFolders(tree), [tree])
  const tracked = useMemo(() => findTracked(tree), [tree])
  const extra = groups.reduce((n, g) => n + g.links.length - 1, 0)

  const apply = (label: string, next: typeof tree) => {
    commit(label, next, { quiet: true })
    setDone(`${label}. You can undo this after closing.`)
  }

  return (
    <Dialog wide title="Clean up">
      <p role="status" className={done ? 'mb-4 border-2 border-ink px-3 py-2' : 'sr-only'}>
        {done}
      </p>

      <Section
        title={extra ? plural(extra, 'duplicate') : 'No duplicates'}
        about="The same page saved more than once. One copy of each stays, with the tags and notes of the rest."
        action={
          extra > 0 && (
            <Button
              onClick={() =>
                apply(
                  `Removed ${plural(extra, 'duplicate')}`,
                  removeDuplicates(
                    tree,
                    groups.map((g) => ({ ...g, keep: keep[g.key] ?? g.keep })),
                  ),
                )
              }
            >
              Remove duplicates
            </Button>
          )
        }
      >
        {extra > 0 && (
          <>
            {groups.slice(0, SHOWN).map((g) => (
              <fieldset key={g.key} className="border-l-4 border-faint pl-4">
                <legend className="sr-only">Which copy to keep</legend>
                <p className="truncate text-mute">{g.key}</p>
                {g.links.map((l) => (
                  <Checkbox
                    key={l.id}
                    radio
                    name={`keep-${g.key}`}
                    checked={(keep[g.key] ?? g.keep) === l.id}
                    onChange={() => setKeep({ ...keep, [g.key]: l.id })}
                  >
                    <span className="flex gap-4">
                      <span className="min-w-0 flex-1 truncate">{titleOf(l)}</span>
                      <span className="max-w-[50%] shrink-0 truncate text-mute">
                        {pathLabel(tree, l.parent)}
                      </span>
                    </span>
                  </Checkbox>
                ))}
              </fieldset>
            ))}
            <More total={groups.length} />
          </>
        )}
      </Section>

      <Section
        title={empty.length ? plural(empty.length, 'empty folder') : 'No empty folders'}
        about="Folders with no bookmarks anywhere inside."
        action={
          empty.length > 0 && (
            <Button
              onClick={() =>
                apply(
                  `Deleted ${plural(empty.length, 'empty folder')}`,
                  remove(
                    tree,
                    empty.map((f) => f.id),
                  ),
                )
              }
            >
              Delete empty folders
            </Button>
          )
        }
      >
        {empty.length > 0 && (
          <>
            {empty.slice(0, SHOWN).map((f) => (
              <p key={f.id} className="truncate text-soft">
                {pathLabel(tree, f.id)}
              </p>
            ))}
            <More total={empty.length} />
          </>
        )}
      </Section>

      <Section
        title={
          tracked.length
            ? plural(tracked.length, 'link with trackers', 'links with trackers')
            : 'No trackers'
        }
        about="Parts of a link that only tell sites where you clicked, like utm_source. Links still work without them."
        action={
          tracked.length > 0 && (
            <Button
              onClick={() =>
                apply(`Cleaned ${plural(tracked.length, 'link')}`, cleanTracked(tree, tracked))
              }
            >
              Clean links
            </Button>
          )
        }
      >
        {tracked.length > 0 && (
          <>
            {tracked.slice(0, SHOWN).map(({ link, cleaned }) => (
              <div key={link.id} className="break-all border-l-4 border-faint pl-4 ">
                <p className="text-mute line-through">{link.url}</p>
                <p>{cleaned}</p>
              </div>
            ))}
            <More total={tracked.length} />
          </>
        )}
      </Section>
    </Dialog>
  )
}
