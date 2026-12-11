import { linksUnder } from '../../lib/tree'
import type { Tree } from '../../lib/types'
import { addIncoming, openTree, useTree } from '../../store/store'
import { Button, Dialog, plural } from '../../ui/ui'

export function IncomingDialog({ incoming }: { incoming: Tree }) {
  const tree = useTree()
  const now = plural(linksUnder(tree).length, 'bookmark')
  const next = plural(linksUnder(incoming).length, 'bookmark')
  return (
    <Dialog
      title="You already have bookmarks open"
      actions={
        <>
          <Button look="danger" onClick={() => openTree(incoming)}>
            Replace them
          </Button>
          <Button look="primary" onClick={() => addIncoming(incoming)}>
            Add to them
          </Button>
        </>
      }
    >
      <p>
        There are {now} open now. The file you chose has {next}.
      </p>
      <p className="mt-3 text-mute">
        Adding puts both together, and folders with the same name are combined. Replacing closes
        what is open, so download it first if you want to keep it.
      </p>
    </Dialog>
  )
}
