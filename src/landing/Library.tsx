import { useEffect, useRef } from 'react'
import { paintLife, paintRoom, ROOM_HEIGHT } from '../pixel/scene'
import { useCalm } from './useCalm'

/** A reading room drawn in pixels, as wide as the page. */
export function Library() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const calm = useCalm()

  useEffect(() => {
    const el = canvas.current
    const box = el?.parentElement
    const c = el?.getContext('2d')
    if (!el || !box || !c) return
    const still = document.createElement('canvas')
    let tick = 2
    let seen = true

    const paint = () => {
      c.clearRect(0, 0, el.width, el.height)
      c.drawImage(still, 0, 0)
      paintLife(c, el.width, tick)
    }
    const fit = () => {
      const width = box.clientWidth
      const size = width < 640 ? 2 : width < 1920 ? 3 : 4
      el.width = still.width = Math.ceil(width / size)
      el.height = still.height = ROOM_HEIGHT
      el.style.width = `${el.width * size}px`
      el.style.height = `${ROOM_HEIGHT * size}px`
      const s = still.getContext('2d')
      if (s) paintRoom(s, still.width)
      paint()
    }

    const resized = new ResizeObserver(fit)
    resized.observe(box)
    const visible = new IntersectionObserver(([entry]) => {
      seen = entry?.isIntersecting ?? true
    })
    visible.observe(el)
    const timer = calm
      ? undefined
      : setInterval(() => {
          if (!seen || document.hidden) return
          tick++
          paint()
        }, 125)
    return () => {
      resized.disconnect()
      visible.disconnect()
      clearInterval(timer)
    }
  }, [calm])

  return (
    <div className="h-[280px] overflow-hidden sm:h-[420px] min-[120rem]:h-[560px]">
      <canvas
        ref={canvas}
        role="img"
        aria-label="A cosy pixel-art library. An owl reads behind the desk under a sign that says buukie."
        className="block max-w-none [image-rendering:pixelated]"
      />
    </div>
  )
}
