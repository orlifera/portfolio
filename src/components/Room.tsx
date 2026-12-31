"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useTheme } from 'next-themes'
import { DoorOpen, Footprints, X } from 'lucide-react'
import ProjectCard from '@/components/ProjectCard'
import { Button } from '@/components/ui/button'
import type { ProjectCardType } from '@/types'
import type { RoomApi } from '@/components/room/scene'
import { cn } from '@/lib/utils'

type Mode = 'look' | 'walk'

/** The thumb stick of a touch screen. */
function Stick({ onMove }: { onMove: (x: number, y: number) => void }) {
  const [at, setAt] = useState({ x: 0, y: 0 })
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
    const box = event.currentTarget.getBoundingClientRect()
    let x = (event.clientX - box.left - box.width / 2) / (box.width / 2)
    let y = (event.clientY - box.top - box.height / 2) / (box.height / 2)
    const length = Math.hypot(x, y)
    if (length > 1) { x /= length; y /= length }
    setAt({ x, y })
    onMove(x, y)
  }
  const stop = () => { setAt({ x: 0, y: 0 }); onMove(0, 0) }
  return (
    <div
      aria-hidden
      className="glass absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-[max(1.5rem,env(safe-area-inset-left))] size-28 touch-none rounded-full pointer-fine:hidden"
      onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); move(event) }}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      <span
        className="absolute left-1/2 top-1/2 size-12 -translate-1/2 rounded-full bg-white/80"
        style={{ marginLeft: `${at.x * 2}rem`, marginTop: `${at.y * 2}rem` }}
      />
    </div>
  )
}

/**
 * The room is drawn live: from outside you look around it, and you can step inside and walk.
 * The names below it do the same as the things in it, and they are what a keyboard or a screen reader uses.
 */
export default function Room({ projects }: { projects: ProjectCardType[] }) {
  const [chosen, setChosen] = useState(projects[0].title)
  const [near, setNear] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('look')
  // asleep: on a phone, or where the visitor asked to save data, the room is fetched only when asked for.
  const [room, setRoom] = useState<'waiting' | 'asleep' | 'ready' | 'failed'>('waiting')
  const [locked, setLocked] = useState(false)
  // In the room, the card of the thing that was used.
  const [sheet, setSheet] = useState(false)
  // No mouse to take (a touch screen, or a browser that refuses): a drag looks around.
  const [free, setFree] = useState(false)
  const { resolvedTheme } = useTheme()

  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const enter = useRef<HTMLButtonElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const api = useRef<RoomApi | null>(null)
  const open = useRef<() => void>(() => {})
  const now = useRef({ mode, night: resolvedTheme === 'dark' })
  const project = projects.find(({ title }) => title === chosen) ?? projects[0]

  useEffect(() => {
    now.current = { mode, night: resolvedTheme === 'dark' }
  }, [mode, resolvedTheme])

  // Build the room a little before it scrolls in, and draw it only while it shows.
  useEffect(() => {
    const el = stage.current
    if (!el) return
    let gone = false, started = false
    const build = () => {
      if (started) return
      started = true
      setRoom('waiting')
      import('@/components/room/scene')
        .then(({ createRoom }) => {
          if (gone || !canvas.current || !label.current) return
          return createRoom(canvas.current, {
            titles: projects.map(({ title }) => title),
            night: now.current.night,
            still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            label: label.current,
            onNear: setNear,
            onPick: (title) => {
              setChosen(title)
              if (now.current.mode !== 'walk') return
              setSheet(true)
              if (document.pointerLockElement) document.exitPointerLock()
            },
            onLock: setLocked,
          })
        })
        .then((made) => {
          if (!made) return
          if (gone) return made.dispose()
          api.current = made
          setRoom('ready')
        })
        .catch(() => { if (!gone) setRoom('failed') })
    }
    open.current = build
    const coming = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || started) return
      const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
      if (saving || window.matchMedia('(pointer: coarse)').matches) setRoom('asleep')
      else build()
    }, { rootMargin: '500px 0px' })
    const showing = new IntersectionObserver(([entry]) => api.current?.setActive(entry.isIntersecting || now.current.mode === 'walk'))
    coming.observe(el)
    showing.observe(el)
    return () => {
      gone = true
      coming.disconnect()
      showing.disconnect()
      api.current?.dispose()
      api.current = null
    }
    // The apps do not change while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { api.current?.choose(chosen) }, [chosen, room])
  useEffect(() => { api.current?.setNight(resolvedTheme === 'dark') }, [resolvedTheme, room])
  useEffect(() => { api.current?.setPaused(sheet) }, [sheet])

  useEffect(() => {
    api.current?.setMode(mode)
    if (mode !== 'walk') return
    api.current?.setActive(true)
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = '' }
  }, [mode])

  const leave = () => {
    setSheet(false)
    setMode('look')
    requestAnimationFrame(() => enter.current?.focus())
  }
  const walk = () => {
    setSheet(false)
    setMode('walk')
    api.current?.lock().then((taken) => setFree(!taken))
  }

  // Escape first leaves the mouse, which the browser does by itself. Then it closes the card, then leaves the room.
  useEffect(() => {
    if (mode !== 'walk') return
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Tab') {
        // The page behind is out of reach while the room fills the screen.
        const el = stage.current
        if (!el) return
        const stops = [...el.querySelectorAll<HTMLElement>('button, a[href]')].filter((stop) => stop.offsetParent)
        const at = stops.indexOf(document.activeElement as HTMLElement)
        const to = event.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at < 0 || at === stops.length - 1 ? 0 : at + 1)
        event.preventDefault()
        ;(stops[to] ?? el).focus()
        return
      }
      if (event.key !== 'Escape' || document.pointerLockElement) return
      if (sheet) setSheet(false)
      else leave()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, sheet])

  const menu = mode === 'walk' && !sheet && !locked && !free
  useEffect(() => {
    if (menu || sheet) first.current?.focus()
    else if (mode === 'walk') stage.current?.focus()
  }, [menu, sheet, mode])

  const onKeyDown = (event: KeyboardEvent) => {
    const at = projects.indexOf(project), last = projects.length - 1
    const to = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at ? at - 1 : last, Home: 0, End: last }[event.key]
    if (to === undefined) return
    event.preventDefault()
    setChosen(projects[to].title)
    tabs.current?.querySelectorAll('button')[to]?.focus()
  }

  const walking = mode === 'walk'

  return (
    <div className="grid items-stretch gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        {/* Keeps the place of the room on the page while it fills the screen. */}
        <div className="aspect-[1800/1188]">
          <div
            ref={stage}
            role={walking ? 'dialog' : undefined}
            aria-modal={walking || undefined}
            aria-label={walking ? 'The room' : undefined}
            data-walking={walking}
            tabIndex={-1}
            className={cn(
              'room overflow-hidden outline-none',
              walking ? 'fixed inset-0 z-[60]' : 'relative size-full rounded-[1.25rem] shadow-[0_24px_60px_-28px_rgb(0_0_0/0.65)] sm:rounded-[2rem]'
            )}
          >
            <canvas
              ref={canvas}
              role="img"
              aria-label="A room with one thing in it for each Mac app. The list of names below it opens the same apps."
              className={cn('absolute inset-0 size-full touch-none outline-none', room !== 'ready' && 'invisible')}
            />
            <span ref={label} aria-hidden translate="no" className="room-label" />

            <p className="sr-only" aria-live="polite">
              {walking && !sheet && near ? `${near}. Press E, or tap it, to open it.` : ''}
            </p>

            {(room === 'waiting' || room === 'failed') && (
              <div className="absolute inset-0 flex items-center justify-center p-6">
                <p role="status" className="glass rounded-full px-5 py-2.5 text-center">
                  {room === 'waiting' ? 'Opening the room…' : 'This browser cannot draw the room. Every app in it is in the list below.'}
                </p>
              </div>
            )}

            {room === 'asleep' && (
              <div className="absolute inset-0 flex flex-col items-center justify-end gap-2 p-4">
                <Button size="lg" onClick={() => open.current()} className="glass border-0 bg-(--tint) text-white hover:bg-(--tint)">
                  <DoorOpen aria-hidden /> Open the room
                </Button>
                <p className="glass rounded-full px-3 py-1 text-sm">A 3D room, about 8 MB</p>
              </div>
            )}

            {room === 'ready' && !walking && (
              <Button ref={enter} size="lg" onClick={walk} className="glass absolute bottom-4 right-4 border-0 bg-(--tint) text-white hover:bg-(--tint) sm:bottom-5 sm:right-5">
                <DoorOpen aria-hidden /> Step inside
              </Button>
            )}

            {walking && !sheet && (locked || free) && (
              <>
                {locked && <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 size-1.5 -translate-1/2 rounded-full bg-white/90 shadow-[0_0_0_2px_rgb(0_0_0/0.35)]" />}
                <p className="glass pointer-events-none absolute bottom-6 left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full px-4 py-2 text-center text-sm pointer-coarse:hidden">
                  {locked
                    ? <><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> to walk · mouse to look · <kbd>E</kbd> or click to use · <kbd>Esc</kbd> for the menu</>
                    : <><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrows to walk · drag to look · <kbd>E</kbd> or click to use · <kbd>Esc</kbd> to leave</>}
                </p>
                <p className="glass pointer-events-none absolute left-1/2 top-[max(1rem,env(safe-area-inset-top))] w-max max-w-[calc(100%-8rem)] -translate-x-1/2 rounded-full px-4 py-2 text-center text-sm pointer-fine:hidden">
                  Stick to walk · drag to look · tap a thing
                </p>
                <Stick onMove={(x, y) => api.current?.stick(x, y)} />
                <Button onClick={leave} size="lg" className={cn('glass absolute right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] border-0 bg-(--tint) text-white hover:bg-(--tint)', locked && 'hidden')}>
                  <X aria-hidden /> Leave
                </Button>
              </>
            )}

            {menu && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/35 p-4">
                <div className="glass w-full max-w-md rounded-[2rem] p-6 text-center sm:p-8">
                  <h4 id="room-menu" className="display text-3xl">You are in the room</h4>
                  <p className="mt-3 text-muted-foreground">
                    Walk with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or the arrows and look around with the mouse.
                    Go up to a thing and press <kbd>E</kbd>, or click it, to use it and see its app.
                  </p>
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Button ref={first} size="lg" onClick={walk}><Footprints aria-hidden /> Walk around</Button>
                    <Button size="lg" variant="outline" onClick={leave}>Leave the room</Button>
                  </div>
                </div>
              </div>
            )}

            {walking && sheet && (
              <div className="absolute inset-0 flex items-end justify-center overflow-y-auto bg-black/35 p-3 sm:items-center sm:justify-end sm:p-6">
                <div className="room-card flex max-h-full w-full max-w-md flex-col gap-3">
                  <div className="min-h-0 overflow-y-auto rounded-[2rem]"><ProjectCard {...project} /></div>
                  <div className="flex gap-3">
                    <Button ref={first} size="lg" className="flex-1" onClick={() => (free ? setSheet(false) : walk())}><Footprints aria-hidden /> Keep walking</Button>
                    <Button size="lg" onClick={leave} className="glass border-0 bg-(--tint) text-white hover:bg-(--tint)">Leave the room</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div ref={tabs} role="tablist" aria-label="Mac apps" onKeyDown={onKeyDown} className="flex flex-wrap gap-2">
          {projects.map(({ title }) => {
            const on = title === project.title
            return (
              <button
                key={title}
                type="button"
                role="tab"
                id={`room-tab-${title}`}
                aria-selected={on}
                aria-controls="room-card"
                tabIndex={on ? 0 : -1}
                translate="no"
                onClick={() => setChosen(title)}
                className={cn(
                  'h-11 rounded-full border px-4 text-sm font-semibold transition-colors duration-200',
                  on ? 'border-signal bg-signal text-signal-foreground' : near === title ? 'bg-accent' : 'bg-card'
                )}
              >
                {title}
              </button>
            )
          })}
        </div>
      </div>

      <div id="room-card" role="tabpanel" aria-labelledby={`room-tab-${project.title}`} className="min-w-0 lg:min-h-[41rem]">
        <div key={project.title} className="room-card h-full"><ProjectCard {...project} /></div>
      </div>
    </div>
  )
}
