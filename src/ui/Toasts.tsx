import { dismissToast, undo, useStore } from '../store/store'
import { Button } from './ui'

export function Toasts() {
  const toasts = useStore((s) => s.toasts)
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-28 z-50 flex flex-col items-center gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="paper pixel-edge pointer-events-auto flex max-w-xl items-center gap-4 py-2 pl-4 pr-2"
        >
          <span className="min-w-0 break-words">{t.text}</span>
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
