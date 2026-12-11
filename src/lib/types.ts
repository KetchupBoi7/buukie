export type Id = string

export interface Link {
  kind: 'link'
  id: Id
  parent: Id
  title: string
  url: string
  /** Unix seconds, as browsers write it. */
  added?: number
  /** Embedded data: image, when the export had one. */
  icon?: string
  tags: string[]
  note: string
  /** Attributes we do not use but must not lose on export. */
  extra: Record<string, string>
}

export interface Folder {
  kind: 'folder'
  id: Id
  /** null only for the root. */
  parent: Id | null
  title: string
  added?: number
  modified?: number
  children: Id[]
  /** The bookmarks bar, which browsers treat specially. */
  toolbar?: boolean
  extra: Record<string, string>
}

export type Node = Link | Folder

/** Immutable. Every edit returns a new Tree, which is what makes undo cheap. */
export interface Tree {
  root: Id
  nodes: Readonly<Record<Id, Node>>
}
