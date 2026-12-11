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

type Look = 'plain' | 'primary' | 'danger' | 'quiet'

const LOOKS: Record<Look, string> = {
  plain: 'text-white hover:bg-white hover:text-black',
  primary: 'bg-white text-black font-bold hover:bg-soft',
  danger: 'text-white outline-offset-2 hover:bg-white hover:text-black',
  quiet: 'text-mute hover:text-white',
}

const buttonClass = (look: Look) =>
  `inline-flex items-center justify-center whitespace-nowrap px-1 py-1 disabled:pointer-events-none disabled:text-line ${LOOKS[look]}`

const Brackets = ({ look, children }: { look: Look; children: ReactNode }) => (
  <>
    <span aria-hidden="true">{look === 'danger' ? '[!' : '['}&nbsp;</span>
    {children}
    <span aria-hidden="true">&nbsp;]</span>
  </>
)

export function Button({
  look = 'plain',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look }) {
  return (
    <button type="button" className={`${buttonClass(look)} ${className}`} {...rest}>
      <Brackets look={look}>{children}</Brackets>
    </button>
  )
}

export function ButtonLink({
  look = 'plain',
  className = '',
  children,
  href,
}: {
  look?: Look
  className?: string
  children: ReactNode
  href: string
}) {
  return (
    <a href={href} className={`${buttonClass(look)} ${className}`}>
      <Brackets look={look}>{children}</Brackets>
    </a>
  )
}

/** Box-drawing corners over a plain border, so the lines stay crisp at any size. */
export const Corners = () => (
  <span aria-hidden="true" className="pointer-events-none select-none leading-none text-white">
    <span className="absolute -left-px -top-px size-2 border-l border-t" />
    <span className="absolute -right-px -top-px size-2 border-r border-t" />
    <span className="absolute -bottom-px -left-px size-2 border-b border-l" />
    <span className="absolute -bottom-px -right-px size-2 border-b border-r" />
  </span>
)

/** A bordered panel whose title sits in the top line, like a terminal window. */
export function Box({
  title,
  children,
  className = '',
}: {
  title?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`relative border border-line ${className}`}>
      <Corners />
      {title && (
        <div className="absolute -top-[0.8em] left-4 max-w-[calc(100%-2rem)] truncate bg-black px-2 text-mute">
          {title}
        </div>
      )}
      {children}
    </div>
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
  const marks = radio ? ['( )', '(•)'] : ['[ ]', '[x]']
  return (
    <label className="group flex cursor-pointer items-baseline gap-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-white">
      <input
        type={radio ? 'radio' : 'checkbox'}
        className="sr-only"
        checked={checked}
        name={name}
        aria-label={label}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        aria-hidden="true"
        className={`shrink-0 whitespace-pre ${checked ? 'text-white' : 'text-mute group-hover:text-white'}`}
      >
        {marks[Number(checked)]}
      </span>
      {children && <span className="min-w-0 flex-1">{children}</span>}
    </label>
  )
}

const field =
  'w-full border border-line bg-black px-3 py-2 text-white placeholder:text-mute focus:border-white'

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
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-white' : 'text-mute'}`}>
          {error ? `[!] ${error}` : note}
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
      className={`m-auto max-h-[85dvh] w-[calc(100vw-2rem)] overflow-visible bg-black p-0 text-white ${wide ? 'max-w-3xl' : 'max-w-lg'}`}
      onCancel={(e) => {
        e.preventDefault()
        closeDialog()
      }}
      // A press that starts and ends on the backdrop closes it.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeDialog()
      }}
    >
      <Box>
        <form
          className="flex max-h-[85dvh] flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            onSubmit?.()
          }}
        >
          <div className="flex items-center justify-between gap-4 border-b border-faint px-5 py-3">
            <h2 id={titleId} className="truncate font-bold">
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
            <div className="flex flex-wrap justify-end gap-3 border-t border-faint px-5 py-3">
              {actions}
            </div>
          )}
        </form>
      </Box>
    </dialog>
  )
}

/** "3 bookmarks", "1 bookmark". */
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString()} ${n === 1 ? one : many}`
