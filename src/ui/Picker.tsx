import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

export interface PickerItem {
  id: string
  label: string
  detail?: string
}

const SHOWN = 100

/** Type to narrow, arrows to choose, Enter to pick. */
export function Picker<T extends PickerItem>({
  label,
  placeholder,
  find,
  onPick,
  empty,
}: {
  label: string
  placeholder: string
  find: (query: string) => T[]
  onPick: (item: T) => void
  empty: string
}) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [at, setAt] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const items = find(query.trim()).slice(0, SHOWN)
  const active = Math.min(at, items.length - 1)

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (step && items.length) {
      e.preventDefault()
      setAt((active + step + items.length) % items.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = items[active]
      if (item) onPick(item)
    }
  }

  return (
    <>
      <input
        data-autofocus
        role="combobox"
        aria-label={label}
        aria-expanded="true"
        aria-controls={`${id}-list`}
        aria-activedescendant={items.length ? `${id}-${active}` : undefined}
        aria-autocomplete="list"
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setAt(0)
        }}
        onKeyDown={onKeyDown}
        className="w-full border-2 border-line bg-ground px-3 py-1.5 placeholder:text-mute focus:border-ink"
      />
      <ul
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label={label}
        className={`mt-3 max-h-[45dvh] overflow-y-auto ${items.length ? 'h-72' : ''}`}
      >
        {items.map((item, i) => (
          <li
            key={item.id}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseMove={() => setAt(i)}
            onClick={() => onPick(item)}
            className={`flex cursor-pointer items-baseline gap-4 px-3 py-1.5 ${i === active ? 'bg-pick text-onpick' : ''}`}
          >
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.detail && (
              <span
                className={`max-w-[45%] shrink-0 truncate text-sm ${i === active ? '' : 'text-mute'}`}
              >
                {item.detail}
              </span>
            )}
          </li>
        ))}
      </ul>
      {!items.length && <p className="px-3 pb-2 text-mute">{empty}</p>}
    </>
  )
}
