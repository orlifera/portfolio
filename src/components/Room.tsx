"use client"

import { useRef, useState, type KeyboardEvent } from 'react'
import Image from 'next/image'
import ProjectCard from '@/components/ProjectCard'
import type { ProjectCardType } from '@/types'
import { cn } from '@/lib/utils'

/** Where each app is in the picture, in percent: left, top, width, height. scripts/room prints these. */
const things: Record<string, { file: string; at: [number, number, number, number] }> = {
  'Cornice': { file: 'cornice', at: [0.0, 0.9, 100.0, 11.9] },
  'Vetrata': { file: 'vetrata', at: [5.0, 19.0, 18.2, 60.0] },
  'Persiana': { file: 'persiana', at: [29.3, 19.0, 21.7, 39.4] },
  'Oblò': { file: 'oblo', at: [54.4, 22.1, 13.4, 17.6] },
  'Portineria': { file: 'portineria', at: [24.4, 37.4, 4.1, 12.7] },
  'Lanterna': { file: 'lanterna', at: [22.4, 14.8, 5.4, 15.0] },
  'Mensola': { file: 'mensola', at: [72.3, 28.1, 23.1, 12.6] },
  'Tavolozza': { file: 'tavolozza', at: [86.4, 28.8, 8.0, 7.8] },
  'Vinyl': { file: 'vinyl', at: [57.9, 52.1, 19.8, 12.2] },
  'Timbro': { file: 'timbro', at: [79.5, 56.2, 11.1, 8.5] },
  'Valigia': { file: 'valigia', at: [33.7, 65.3, 15.9, 20.3] },
}

type Layer = { id: number; title: string; ready: boolean }

/** The names below the picture do the same as the things in it, and they are what a keyboard or a screen reader uses. */
export default function Room({ projects }: { projects: ProjectCardType[] }) {
  const [chosen, setChosen] = useState(projects[0].title)
  const [near, setNear] = useState<string | null>(null)
  // The picture of the chosen app fades in over the one before it, once it has loaded.
  const [layers, setLayers] = useState<Layer[]>([{ id: 0, title: projects[0].title, ready: true }])
  const tabs = useRef<HTMLDivElement>(null)
  const project = projects.find(({ title }) => title === chosen) ?? projects[0]

  const choose = (title: string) => {
    if (title === chosen) return
    setChosen(title)
    setLayers((all) => {
      const below = all.findLastIndex(({ ready }) => ready)
      return [...all.slice(Math.max(0, below - 1), below + 1), { id: all[all.length - 1].id + 1, title, ready: false }]
    })
  }
  const show = (id: number) => setLayers((all) => all.map((layer) => (layer.id === id ? { ...layer, ready: true } : layer)))

  const onKeyDown = (event: KeyboardEvent) => {
    const at = projects.indexOf(project), last = projects.length - 1
    const to = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at ? at - 1 : last, Home: 0, End: last }[event.key]
    if (to === undefined) return
    event.preventDefault()
    choose(projects[to].title)
    tabs.current?.querySelectorAll('button')[to]?.focus()
  }

  return (
    <div className="grid items-stretch gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <div aria-hidden className="room relative aspect-[1800/1188] overflow-hidden rounded-[1.25rem] shadow-[0_24px_60px_-28px_rgb(0_0_0/0.65)] sm:rounded-[2rem]">
          {layers.map(({ id, title, ready }) => (['day', 'night'] as const).map((time) => (
            <Image
              key={`${id}-${time}`}
              src={`/room/${things[title].file}-${time}.webp`}
              alt=""
              fill
              sizes="(min-width: 1344px) 832px, (min-width: 1024px) 60vw, 96vw"
              onLoad={() => show(id)}
              className={cn('object-cover', time === 'day' ? 'dark:hidden' : 'hidden dark:block', !ready && 'opacity-0')}
            />
          )))}
          {projects.map(({ title }) => {
            const [left, top, width, height] = things[title].at
            return (
              <div
                key={title}
                className="thing"
                data-on={title === project.title}
                data-near={title === near}
                style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
                onClick={() => choose(title)}
                onPointerEnter={() => setNear(title)}
                onPointerLeave={() => setNear(null)}
              >
                <span translate="no">{title}</span>
              </div>
            )
          })}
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
                onClick={() => choose(title)}
                onPointerEnter={() => setNear(title)}
                onPointerLeave={() => setNear(null)}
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
