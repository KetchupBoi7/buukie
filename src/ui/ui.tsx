import {
  useId,
  useLayoutEffect,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react'
import { closeDialog } from '../store/store'
import { Tick } from './Pixels'

type Look = 'plain' | 'primary' | 'danger' | 'quiet'

const LOOKS: Record<Look, string> = {
  plain:
    'pixel-button text-[#fff3d6] [--face:#7a4c38] [--lit:#8d5b42] [--shade:#55322c] px-3 pt-1 pb-1.5',
  primary:
    'pixel-button text-[#2e1c22] [--face:#f2c14e] [--lit:#ffd978] [--shade:#c48a2f] px-3 pt-1 pb-1.5',
  danger:
    'pixel-button text-[#fff3d6] [--face:#9c3445] [--lit:#b34153] [--shade:#6d2331] px-3 pt-1 pb-1.5',
  quiet: 'px-2 py-1 text-mute underline underline-offset-4 hover:text-ink',
}

export function Button({
  look = 'plain',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center whitespace-nowrap ${LOOKS[look]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Checkbox({
  checked,
  onChange,
  label,
  children,
  radio,
  name,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Read out instead of the visible content. */
  label?: string
  children?: ReactNode
  radio?: boolean
  name?: string
}) {
  return (
    <label className="group flex min-h-7 cursor-pointer items-start gap-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
      <input
        type={radio ? 'radio' : 'checkbox'}
        className="sr-only"
        checked={checked}
        name={name}
        aria-label={label}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="flex h-7 items-center">
        <Tick on={checked} radio={radio} />
      </span>
      {children && <span className="min-w-0 flex-1">{children}</span>}
    </label>
  )
}

const field =
  'w-full border-2 border-line bg-ground px-3 py-1.5 text-ink placeholder:text-mute focus:border-ink'

export const Input = ({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={`${field} ${className}`} autoComplete="off" spellCheck={false} {...rest} />
)

export const TextArea = ({
  className = '',
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={`${field} ${className}`} {...rest} />
)

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string
  hint?: string
  error?: string
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode
}) {
  const id = useId()
  const note = error ?? hint
  return (
    <div className="mb-4">
      <label htmlFor={id} className="mb-1 block text-soft">
        {label}
      </label>
      {children({
        id,
        ...(note ? { 'aria-describedby': `${id}-note` } : {}),
        ...(error ? { 'aria-invalid': true as const } : {}),
      })}
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-pick' : 'text-mute'}`}>
          {error ?? note}
        </p>
      )}
    </div>
  )
}

/** Built on <dialog>, which traps focus, closes on Escape and returns focus for us. */
export function Dialog({
  title,
  children,
  actions,
  wide,
  onSubmit,
}: {
  title: string
  children: ReactNode
  actions?: ReactNode
  wide?: boolean
  onSubmit?: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    // showModal focuses the close button; go to the first thing to fill in instead.
    const field =
      dialog.querySelector<HTMLElement>('[data-autofocus]') ??
      dialog.querySelector<HTMLElement>('[data-body] :is(input, textarea, button, summary)')
    field?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`m-auto max-h-[85dvh] w-[calc(100vw-2rem)] overflow-visible bg-transparent p-0 text-ink ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
      onCancel={(e) => {
        e.preventDefault()
        closeDialog()
      }}
      // A press that starts and ends on the backdrop closes it.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeDialog()
      }}
    >
      <form
        className="paper pixel-edge m-1 flex max-h-[calc(85dvh-8px)] flex-col"
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit?.()
        }}
      >
        <div className="wood plank flex items-center justify-between gap-4 px-5 py-3">
          <h2 id={titleId} className="truncate font-display text-3xl leading-none">
            {title}
          </h2>
          <Button look="quiet" onClick={closeDialog}>
            Close
          </Button>
        </div>
        <div data-body className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {children}
        </div>
        {actions && (
          <div className="flex flex-wrap justify-end gap-3 border-t-2 border-faint px-5 py-3">
            {actions}
          </div>
        )}
      </form>
    </dialog>
  )
}

/** "3 bookmarks", "1 bookmark". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString()} ${n === 1 ? one : many}`
