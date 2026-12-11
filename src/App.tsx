import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react'
import { Landing } from './landing/Landing'
import { IncomingDialog } from './organiser/dialogs/IncomingDialog'
import { loadDraft } from './store/draft'
import { openTree, upload, useStore } from './store/store'
import { Toasts } from './ui/Toasts'
import { Corners } from './ui/ui'

const Organiser = lazy(() => import('./organiser/Organiser'))

const subscribe = (notify: () => void) => {
  addEventListener('hashchange', notify)
  addEventListener('popstate', notify)
  return () => {
    removeEventListener('hashchange', notify)
    removeEventListener('popstate', notify)
  }
}

/** Lets a file be dropped anywhere on the page. */
function useFileDrop(): boolean {
  const [over, setOver] = useState(false)
  useEffect(() => {
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files') ?? false
    const onOver = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      setOver(true)
    }
    const onLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setOver(false)
    }
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      setOver(false)
      void upload(e.dataTransfer?.files ?? [])
    }
    addEventListener('dragover', onOver)
    addEventListener('dragleave', onLeave)
    addEventListener('drop', onDrop)
    return () => {
      removeEventListener('dragover', onOver)
      removeEventListener('dragleave', onLeave)
      removeEventListener('drop', onDrop)
    }
  }, [])
  return over
}

export function App() {
  const hash = useSyncExternalStore(subscribe, () => location.hash)
  const hasTree = useStore((s) => s.tree !== null)
  const dialog = useStore((s) => s.dialog)
  const [ready, setReady] = useState(false)
  const dropping = useFileDrop()

  useEffect(() => {
    void loadDraft().then((draft) => {
      useStore.setState({ draft })
      // A refresh inside the organiser carries on where it left off.
      if (draft && location.hash === '#organise' && !useStore.getState().tree) openTree(draft.tree)
      setReady(true)
    })
  }, [])

  const organising = hash === '#organise' && hasTree
  if (hash === '#organise' && !ready) return <p className="p-8 text-mute">Opening your bookmarks</p>

  return (
    <>
      {organising ? (
        <Suspense fallback={<p className="p-8 text-mute">Opening your bookmarks</p>}>
          <Organiser />
        </Suspense>
      ) : (
        <Landing />
      )}
      {dialog?.kind === 'incoming' && <IncomingDialog incoming={dialog.tree} />}
      <Toasts />
      {dropping && (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-black/85 p-6">
          <div className="relative border border-white bg-black px-10 py-8 text-xl font-bold">
            <Corners />
            Drop your bookmarks file
          </div>
        </div>
      )}
    </>
  )
}
