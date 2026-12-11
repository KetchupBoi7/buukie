import { useState } from 'react'
import { splitTags } from '../../lib/html'
import { insert, makeLink, nowSeconds, pathLabel, updateNode } from '../../lib/tree'
import type { Id, Link } from '../../lib/types'
import { isOpenable, tidyUrl } from '../../lib/url'
import { closeDialog, commit, useStore, useTree } from '../../store/store'
import { Button, Dialog, Field, Input, TextArea } from '../../ui/ui'

function FolderName({ id, name }: { id: Id; name: string }) {
  const tree = useTree()
  const [title, setTitle] = useState(name)
  const clean = title.trim()
  return (
    <Dialog
      title="Rename folder"
      onSubmit={() => {
        if (!clean) return
        closeDialog()
        if (clean !== name) commit(`Renamed to "${clean}"`, updateNode(tree, id, { title: clean }))
      }}
      actions={
        <Button type="submit" look="primary" disabled={!clean}>
          Rename
        </Button>
      }
    >
      <Field label="Name">
        {(props) => (
          <Input
            {...props}
            data-autofocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onFocus={(e) => e.target.select()}
          />
        )}
      </Field>
    </Dialog>
  )
}

/** Edits `link`, or adds a new bookmark to the open folder when there is none. */
function LinkForm({ link }: { link?: Link }) {
  const tree = useTree()
  const folder = useStore((s) => s.folder)
  const [title, setTitle] = useState(link?.title ?? '')
  const [url, setUrl] = useState(link?.url ?? '')
  const [tags, setTags] = useState(link?.tags.join(', ') ?? '')
  const [note, setNote] = useState(link?.note ?? '')
  const [error, setError] = useState<string>()

  const save = () => {
    const address = url.trim() === link?.url ? url.trim() : tidyUrl(url)
    if (!address) {
      setError('Enter a full web address, like https://example.com.')
      return
    }
    const fields = {
      title: title.trim() || address,
      url: address,
      tags: splitTags(tags),
      note: note.trim().replace(/\s+/g, ' '),
    }
    closeDialog()
    if (link) commit(`Saved "${fields.title}"`, updateNode(tree, link.id, fields))
    else {
      const made = makeLink(fields.title, address, folder, { ...fields, added: nowSeconds() })
      commit(`Added "${fields.title}"`, insert(tree, made, folder))
    }
  }

  return (
    <Dialog
      title={link ? 'Edit bookmark' : 'New bookmark'}
      onSubmit={save}
      actions={
        <Button type="submit" look="primary">
          Save
        </Button>
      }
    >
      {!link && <p className="mb-4 text-mute">It goes in {pathLabel(tree, folder)}.</p>}
      <Field label="Link" {...(error ? { error } : {})}>
        {(props) => (
          <Input
            {...props}
            data-autofocus={link ? undefined : true}
            inputMode="url"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              setError(undefined)
            }}
          />
        )}
      </Field>
      <Field label="Title">
        {(props) => (
          <Input
            {...props}
            data-autofocus={link ? true : undefined}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        )}
      </Field>
      <Field
        label="Tags"
        hint="Separate tags with commas. Firefox reads them back in; other browsers ignore them."
      >
        {(props) => <Input {...props} value={tags} onChange={(e) => setTags(e.target.value)} />}
      </Field>
      <Field label="Note">
        {(props) => (
          <TextArea {...props} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        )}
      </Field>
      {link && (
        <p className="flex flex-wrap justify-between gap-x-4 text-sm text-mute">
          <span>In {pathLabel(tree, link.parent)}</span>
          {isOpenable(link.url) && (
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-white"
            >
              Open in a new tab
            </a>
          )}
        </p>
      )}
    </Dialog>
  )
}

export function EditDialog({ id }: { id?: Id }) {
  const tree = useTree()
  const node = id ? tree.nodes[id] : undefined
  if (node?.kind === 'folder') return <FolderName id={node.id} name={node.title} />
  return node ? <LinkForm link={node} /> : <LinkForm />
}
