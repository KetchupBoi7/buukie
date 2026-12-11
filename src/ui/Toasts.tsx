import { dismissToast, undo, useStore } from '../store/store'
import { Button, Corners } from './ui'

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-center gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto relative flex max-w-xl items-center gap-4 border border-white bg-black py-2 pl-4 pr-2"
        >
          <Corners />
          <span className="min-w-0 break-words">
            {t.error && <span aria-hidden="true">[!] </span>}
            {t.text}
          </span>
          {t.undo ? (
            <Button onClick={undo}>Undo</Button>
          ) : (
            <Button look="quiet" onClick={() => dismissToast(t.id)}>
              Dismiss
            </Button>
          )}
        </div>
      ))}
    </div>
  )
}
