import { del, get, set } from 'idb-keyval'
import type { Tree } from '../lib/types'

const KEY = 'buukie-draft'

export interface Draft {
  version: 1
  tree: Tree
  savedAt: number
}

const isDraft = (v: unknown): v is Draft => {
  const draft = v as Draft | undefined
  return draft?.version === 1 && !!draft.tree?.nodes?.[draft.tree.root]
}

/** Storage can be blocked or full. Losing the draft must never break the page. */
export async function loadDraft(): Promise<Draft | null> {
  try {
    const value: unknown = await get(KEY)
    return isDraft(value) ? value : null
  } catch {
    return null
  }
}

export async function saveDraft(tree: Tree): Promise<Draft | null> {
  try {
    const draft: Draft = { version: 1, tree, savedAt: Date.now() }
    await set(KEY, draft)
    return draft
  } catch {
    return null
  }
}

export async function clearDraft(): Promise<void> {
  try {
    await del(KEY)
  } catch {
    // Nothing was stored, so there is nothing to clear.
  }
}
