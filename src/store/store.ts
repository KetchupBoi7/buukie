import { create } from 'zustand'
import { importFiles, importText, ImportError } from '../lib/import'
import { SAMPLE } from '../lib/sample'
import type { Filter } from '../lib/search'
import { countAll, linksUnder, mergeTrees, pathTo, subfolders } from '../lib/tree'
import type { Id, Tree } from '../lib/types'
import { clearDraft, saveDraft, type Draft } from './draft'

export type Dialog =
  | { kind: 'edit'; id: Id }
  | { kind: 'new-link' }
  | { kind: 'new-folder' }
  | { kind: 'move'; ids: Id[] }
  | { kind: 'merge'; id: Id }
  | { kind: 'tag'; ids: Id[] }
  | { kind: 'sort' }
  | { kind: 'organise' }
  | { kind: 'clean' }
  | { kind: 'download' }
  | { kind: 'add' }
  | { kind: 'palette' }
  | { kind: 'shortcuts' }
  | { kind: 'start-over' }
  /** Bookmarks were uploaded while some are already open. */
  | { kind: 'incoming'; tree: Tree }

export interface Toast {
  id: number
  text: string
  undo?: boolean
  error?: boolean
}

interface Step {
  label: string
  tree: Tree
}

interface State {
  tree: Tree | null
  past: Step[]
  future: Step[]
  /** The folder on screen. */
  folder: Id
  selection: ReadonlySet<Id>
  expanded: ReadonlySet<Id>
  query: string
  filter: Filter
  dialog: Dialog | null
  toasts: Toast[]
  draft: Draft | null
  /** False when the browser refused to store the draft, for example in private mode. */
  draftSaved: boolean
}

const HISTORY = 100

export const useStore = create<State>(() => ({
  tree: null,
  past: [],
  future: [],
  folder: '',
  selection: new Set(),
  expanded: new Set(),
  query: '',
  filter: 'all',
  dialog: null,
  toasts: [],
  draft: null,
  draftSaved: true,
}))

const { getState: get, setState: set } = useStore

/** The open tree. Only call from places that cannot run without one. */
export const useTree = (): Tree => useStore((s) => s.tree) as Tree

// Messages

let toastId = 0
export function toast(text: string, options: Omit<Toast, 'id' | 'text'> = {}) {
  const id = ++toastId
  // An undo button always undoes the latest edit, so older ones must not linger.
  const rest = get().toasts.filter((t) => !(options.undo && t.undo))
  set({ toasts: [...rest, { id, text, ...options }].slice(-3) })
  setTimeout(() => dismissToast(id), options.error ? 10_000 : 6_000)
}
export const dismissToast = (id: number) => set({ toasts: get().toasts.filter((t) => t.id !== id) })

export const openDialog = (dialog: Dialog) => set({ dialog })
export const closeDialog = () => set({ dialog: null })

// Editing and undo

/** Drops anything from view state that no longer exists in `tree`. */
const fit = (tree: Tree): Partial<State> => {
  const { folder, selection } = get()
  return {
    tree,
    folder: tree.nodes[folder] ? folder : tree.root,
    selection: new Set([...selection].filter((id) => id in tree.nodes)),
  }
}

/** Every change to the bookmarks goes through here, so every change can be undone. */
export function commit(label: string, next: Tree, options: { quiet?: boolean } = {}) {
  const { tree, past } = get()
  if (!tree || next === tree) return
  set({ ...fit(next), past: [...past, { label, tree }].slice(-HISTORY), future: [] })
  if (!options.quiet) toast(label, { undo: true })
}

export function undo() {
  const { tree, past, future } = get()
  const step = past.at(-1)
  if (!step || !tree) return
  set({
    ...fit(step.tree),
    past: past.slice(0, -1),
    future: [...future, { label: step.label, tree }],
    toasts: get().toasts.filter((t) => !t.undo),
  })
  toast(`Undid: ${step.label}`)
}

export function redo() {
  const { tree, past, future } = get()
  const step = future.at(-1)
  if (!step || !tree) return
  set({
    ...fit(step.tree),
    past: [...past, { label: step.label, tree }],
    future: future.slice(0, -1),
  })
  toast(`Redid: ${step.label}`)
}

// Getting around

export function openFolder(id: Id) {
  const { tree, expanded } = get()
  if (!tree) return
  set({
    folder: id,
    query: '',
    selection: new Set(),
    expanded: new Set([...expanded, ...pathTo(tree, id).map((f) => f.id)]),
  })
}

export function toggleExpanded(id: Id, open?: boolean) {
  const expanded = new Set(get().expanded)
  if (open ?? !expanded.has(id)) expanded.add(id)
  else expanded.delete(id)
  set({ expanded })
}

export const select = (ids: Iterable<Id>) => set({ selection: new Set(ids) })
export function toggleSelected(id: Id) {
  const selection = new Set(get().selection)
  if (!selection.delete(id)) selection.add(id)
  set({ selection })
}
export const setQuery = (query: string) => set({ query, selection: new Set() })
export const setFilter = (filter: Filter) => set({ filter, selection: new Set() })

// Opening and closing a set of bookmarks

export const goOrganise = () => {
  location.hash = '#organise'
}
export const goHome = () => {
  history.pushState(null, '', location.pathname)
  dispatchEvent(new HashChangeEvent('hashchange'))
}

export function openTree(tree: Tree) {
  // Start inside the bookmarks bar when that is where most things are.
  const counts = countAll(tree)
  const total = counts[tree.root] ?? 0
  const bar = subfolders(tree, tree.root).find((f) => f.toolbar)
  const folder = bar && (counts[bar.id] ?? 0) > total / 2 ? bar.id : tree.root
  set({
    tree,
    folder,
    past: [],
    future: [],
    selection: new Set(),
    expanded: new Set([tree.root, folder]),
    query: '',
    filter: 'all',
    dialog: null,
  })
  goOrganise()
}

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`

/** Opens uploaded bookmarks, asking first if that would replace something. */
function receive(incoming: Tree, add: boolean) {
  const { tree, draft } = get()
  const open = tree ?? draft?.tree
  if (open) {
    if (!tree) set({ tree: open, folder: open.root })
    if (add) addIncoming(incoming)
    else openDialog({ kind: 'incoming', tree: incoming })
    return
  }
  openTree(incoming)
  toast(`Opened ${plural(linksUnder(incoming).length, 'bookmark')}`)
}

export async function upload(files: Iterable<File>, add = false) {
  const { tree, errors } = await importFiles([...files])
  for (const text of errors) toast(text, { error: true })
  if (tree) receive(tree, add)
}

/** Returns what went wrong, or null when it worked. */
export function paste(text: string, add = false): string | null {
  try {
    receive(importText(text), add)
    return null
  } catch (e) {
    return e instanceof ImportError ? e.message : 'That text could not be read.'
  }
}

export const trySample = () => receive(importText(SAMPLE), false)

export function addIncoming(incoming: Tree) {
  const { tree } = get()
  if (!tree) return
  closeDialog()
  goOrganise()
  commit(`Added ${plural(linksUnder(incoming).length, 'bookmark')}`, mergeTrees(tree, incoming))
}

export function resumeDraft() {
  const { draft, tree } = get()
  if (tree) goOrganise()
  else if (draft) openTree(draft.tree)
}

export function startOver() {
  void clearDraft()
  set({ tree: null, draft: null, past: [], future: [], dialog: null, toasts: [] })
  goHome()
}

// Keep a draft in this browser, so a refresh or a closed tab loses nothing.
let timer: ReturnType<typeof setTimeout> | undefined
useStore.subscribe((state, previous) => {
  if (state.tree === previous.tree) return
  clearTimeout(timer)
  const { tree } = state
  if (!tree) return
  timer = setTimeout(() => {
    void saveDraft(tree).then((draft) => {
      // The bookmarks may have been cleared while the save was under way.
      if (get().tree) set({ draft, draftSaved: draft !== null })
      else void clearDraft()
    })
  }, 400)
})
