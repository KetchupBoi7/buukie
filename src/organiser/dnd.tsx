import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
} from '@dnd-kit/core'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { childrenOf, getFolder, isInside } from '../lib/tree'
import type { Id } from '../lib/types'
import { select, useStore, useTree } from '../store/store'
import { plural } from '../ui/ui'
import { moveItems, titleOf } from './actions'

export interface Drop {
  id: Id
  where: 'into' | 'before' | 'after'
  area: 'tree' | 'list'
}

const DropContext = createContext<Drop | null>(null)
export const useDrop = () => useContext(DropContext)

/** Spread on anything that can receive a drop. */
export const dropProps = (area: Drop['area'], id: Id) => ({
  'data-drop-area': area,
  'data-drop-id': id,
})

/** Works out from the pointer what would happen if the drag ended now. */
function findDrop(x: number, y: number, dragging: Id[], flat: boolean): Drop | null {
  const { tree } = useStore.getState()
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop-id]')
  const id = el?.dataset.dropId
  if (!tree || !el || !id || dragging.some((d) => isInside(tree, id, d))) return null

  const isFolder = !!getFolder(tree, id)
  if (el.dataset.dropArea === 'tree') return { id, where: 'into', area: 'tree' }
  if (flat) return isFolder ? { id, where: 'into', area: 'list' } : null

  const box = el.getBoundingClientRect()
  const at = (y - box.top) / box.height
  const edge = isFolder ? 0.25 : 0.5
  const where = at < edge ? 'before' : at > 1 - edge ? 'after' : 'into'
  return { id, where, area: 'list' }
}

export function DragArea({ flat, children }: { flat: boolean; children: ReactNode }) {
  const tree = useTree()
  const [dragging, setDragging] = useState<Id[]>([])
  const [drop, setDrop] = useState<Drop | null>(null)
  const pointer = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const track = (e: MouseEvent | TouchEvent) => {
      const at = 'touches' in e ? e.touches[0] : e
      if (at) pointer.current = { x: at.clientX, y: at.clientY }
    }
    // Capture, so these run before the drag handlers that read the position.
    addEventListener('mousemove', track, true)
    addEventListener('touchmove', track, true)
    return () => {
      removeEventListener('mousemove', track, true)
      removeEventListener('touchmove', track, true)
    }
  }, [])

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  )

  const start = ({ active }: DragStartEvent) => {
    const id = active.data.current?.id as Id
    const { selection } = useStore.getState()
    const ids = selection.has(id) ? [...selection] : [id]
    if (!selection.has(id)) select([])
    setDragging(ids)
  }
  const aim = () => {
    const { x, y } = pointer.current
    const next = findDrop(x, y, dragging, flat)
    setDrop((now) =>
      now?.id === next?.id && now?.where === next?.where && now?.area === next?.area ? now : next,
    )
    return next
  }
  const stop = () => {
    setDragging([])
    setDrop(null)
  }
  const end = () => {
    const target = aim()
    stop()
    if (!target) return
    if (target.where === 'into') {
      moveItems(dragging, target.id)
      return
    }
    const parent = tree.nodes[target.id]?.parent
    if (!parent) return
    const siblings = childrenOf(tree, parent)
    const at = siblings.findIndex((n) => n.id === target.id)
    moveItems(dragging, parent, siblings[target.where === 'before' ? at : at + 1]?.id)
  }

  const first = dragging[0]
  return (
    <DndContext
      sensors={sensors}
      onDragStart={start}
      onDragMove={aim}
      onDragEnd={end}
      onDragCancel={stop}
    >
      <DropContext value={drop}>{children}</DropContext>
      <DragOverlay dropAnimation={null} style={{ pointerEvents: 'none', width: 'max-content' }}>
        {first && (
          <div className="max-w-80 truncate border border-white bg-black px-3 py-1">
            {dragging.length > 1 ? plural(dragging.length, 'item') : titleOf(tree.nodes[first])}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
