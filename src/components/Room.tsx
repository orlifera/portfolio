"use client"

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import ProjectCard from '@/components/ProjectCard'
import type { ProjectCardType } from '@/types'
import { cn } from '@/lib/utils'

const glass = ['#e2574c', '#f2b63c', '#3f8fb5', '#5a9e6f', '#f2b63c', '#7a5aa6', '#5a9e6f', '#e2574c', '#3f8fb5', '#e2574c', '#f2b63c', '#5a9e6f']

/** What each app looks like in the room, back to front. */
const things: Record<string, ReactNode> = {
  'Cornice': <>
    <rect width="1200" height="46" fill="var(--trim)" />
    <rect y="46" width="1200" height="10" fill="var(--shade)" />
    <path d="M0 34H1200" stroke="var(--shade)" strokeWidth="3" />
    {[60, 210, 330, 560, 690, 860, 1010].map((x, i) => <rect key={x} className="lit" x={x} y="9" width={i % 2 ? 90 : 120} height="18" rx="9" fill={glass[i]} />)}
  </>,
  'Vetrata': <>
    <path d="M44 600V230a95 95 0 0 1 190 0V600Z" fill="var(--wood-dark)" />
    <path d="M58 600V232a81 81 0 0 1 162 0V600Z" fill="var(--wood)" />
    <clipPath id="room-pane"><path d="M76 430V234a63 63 0 0 1 126 0V430Z" /></clipPath>
    <g clipPath="url(#room-pane)" stroke="#2b2320" strokeWidth="5">
      {glass.map((c, i) => <path key={i} fill={c} d={`M${76 + (i % 3) * 42} ${165 + Math.floor(i / 3) * 68}h42l${i % 2 ? 0 : 8} 68h-${i % 2 ? 42 : 50}Z`} />)}
      <circle cx="139" cy="300" r="30" fill="#fbe6a2" />
    </g>
    <path className="lit" d="M76 430V234a63 63 0 0 1 126 0V430Z" fill="#fff" fillOpacity=".28" />
    <rect x="82" y="462" width="114" height="104" rx="6" fill="var(--wood-dark)" opacity=".55" />
    <circle cx="208" cy="446" r="8" fill="#f3d27a" />
  </>,
  'Portineria': <>
    <rect x="262" y="340" width="68" height="116" rx="12" fill="#f4bf3a" />
    <rect x="272" y="350" width="48" height="26" rx="5" fill="#4b1a22" />
    {[388, 408, 428].map((y, i) => <g key={y}><rect x="272" y={y} width="30" height="12" rx="3" fill="#fff6d6" /><circle cx="313" cy={y + 6} r="6" fill="#4b1a22" /><circle className="lit" cx="313" cy={y + 6} r="6" fill={i === 1 ? '#ff5a4d' : '#7fe08a'} /></g>)}
  </>,
  'Lanterna': <g className="swing">
    <path d="M295 50V122" stroke="#2b2320" strokeWidth="5" />
    <circle className="lit" cx="295" cy="190" r="105" fill="url(#room-glow)" />
    <path d="M262 150 295 120 328 150Z" fill="#2b2320" />
    <rect x="266" y="150" width="58" height="82" rx="6" fill="#ffe7a3" stroke="#2b2320" strokeWidth="7" />
    <path d="M295 222c-16-14-8-26 0-42 8 16 16 28 0 42Z" fill="#f08a3c" />
    <rect x="258" y="230" width="74" height="12" rx="4" fill="#2b2320" />
  </g>,
  'Persiana': <>
    <path className="lit" d="M452 400h196l110 230H372Z" fill="#fff3c4" fillOpacity=".4" />
    <rect x="440" y="116" width="220" height="284" rx="8" fill="var(--trim)" />
    <rect x="454" y="130" width="192" height="256" fill="var(--sky)" />
    <circle className="day" cx="590" cy="190" r="28" fill="#ffe27a" />
    <g className="night"><circle cx="590" cy="190" r="24" fill="#f6f0d8" /><circle cx="490" cy="170" r="3" fill="#fff" /><circle cx="530" cy="230" r="3" fill="#fff" /><circle cx="560" cy="150" r="2" fill="#fff" /></g>
    <path d="M454 386v-62c40-36 70-16 96 4 30-34 64-30 96-6v64Z" fill="#5f8d5b" />
    <path d="M550 130V386M454 250H646" stroke="var(--trim)" strokeWidth="9" />
    {[['leaf-l', 454], ['leaf-r', 582]].map(([c, x]) => <g key={c} className={cn('leaf', c as string)}>
      <rect x={x} y="130" width="64" height="256" fill="#3d6b52" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={Number(x) + 8} y={140 + i * 20} width="48" height="11" rx="3" fill="#5b9273" />)}
    </g>)}
    <rect x="428" y="396" width="244" height="16" rx="5" fill="var(--trim)" />
  </>,
  'Oblò': <>
    <circle cx="780" cy="196" r="86" fill="#b98a4a" />
    <circle cx="780" cy="196" r="66" fill="#0f5f8c" />
    <clipPath id="room-sea"><circle cx="780" cy="196" r="66" /></clipPath>
    <g clipPath="url(#room-sea)">
      <path d="M714 130h132v44q-33 16-66 0t-66 0Z" fill="#46a9cf" />
      <g className="swim"><path d="M758 208q24-22 48 0-24 22-48 0Zm2 0-18-13v26Z" fill="#ffb347" /><circle cx="794" cy="204" r="3" fill="#2b2320" /></g>
      <g fill="none" stroke="#cdeefa" strokeWidth="3"><circle cx="745" cy="180" r="5" /><circle cx="752" cy="162" r="3" /><circle cx="820" cy="232" r="4" /></g>
      <path d="M735 270q-8-26 4-46M826 270q8-20-3-36" stroke="#2f8f6a" strokeWidth="7" fill="none" strokeLinecap="round" />
    </g>
    {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={780 + Math.round(76 * Math.cos(i * Math.PI / 4))} cy={196 + Math.round(76 * Math.sin(i * Math.PI / 4))} r="4.5" fill="#6f4d22" />)}
  </>,
  'Mensola': <>
    <rect x="910" y="268" width="250" height="16" rx="4" fill="var(--wood)" />
    <path d="M940 284v26l26-26ZM1130 284v26l-26-26Z" fill="var(--wood-dark)" />
    <rect x="924" y="186" width="20" height="82" rx="2" fill="#c7493b" /><rect x="946" y="198" width="16" height="70" rx="2" fill="#2f6f8f" /><rect x="964" y="178" width="22" height="90" rx="2" fill="#e8b64c" />
    <g className="sway"><path d="M1012 238c-26-10-30-36-22-52 16 8 24 26 22 52Zm2 0c-6-30 4-54 18-66 10 22 4 48-18 66Zm4 0c8-20 24-28 38-26-4 18-18 28-38 26Z" fill="#4f9160" /></g>
    <path d="M994 236h42l-6 32h-30Z" fill="#cf7d42" />
  </>,
  'Tavolozza': <g className="sway">
    <path d="M1112 186c34 0 50 22 46 46-3 18-18 16-28 14-12-2-14 6-10 13 3 6-2 10-10 9-28-2-46-20-46-42 0-24 20-40 48-40Z" fill="#e3b98a" />
    <circle cx="1084" cy="222" r="8" fill="#e2574c" /><circle cx="1098" cy="203" r="8" fill="#f2b63c" /><circle cx="1121" cy="200" r="8" fill="#5a9e6f" /><circle cx="1140" cy="214" r="8" fill="#3f8fb5" /><circle cx="1086" cy="246" r="7" fill="#7a5aa6" />
  </g>,
  'Vinyl': <>
    <rect x="772" y="432" width="190" height="34" rx="6" fill="#3a2b25" />
    <ellipse cx="850" cy="430" rx="72" ry="15" fill="#6b5a50" />
    <g transform="matrix(1 0 0 .21 0 335)"><g className="spin"><circle cx="850" cy="428" r="66" fill="#17120f" /><path d="M850 374a54 54 0 0 1 54 54M850 482a54 54 0 0 1-54-54" stroke="#8a7d74" strokeWidth="7" fill="none" /><circle cx="850" cy="428" r="24" fill="#e2574c" /><circle cx="862" cy="428" r="6" fill="#fff" /></g></g>
    <path d="M940 436v-32l-42 14" stroke="#d9d2c4" strokeWidth="6" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <circle cx="786" cy="450" r="5" fill="#d3ec9f" />
    <g className="lit" fill="#e2574c"><path d="M838 386v-34l24-6v32" stroke="#e2574c" strokeWidth="5" fill="none" /><circle cx="832" cy="387" r="7" /><circle cx="856" cy="379" r="7" /></g>
  </>,
  'Timbro': <>
    <rect x="1002" y="452" width="96" height="14" rx="4" fill="#7a2f3a" />
    <g className="press"><circle cx="1050" cy="388" r="17" fill="#c7493b" /><path d="M1042 400h16l5 28h-26Z" fill="#a53a2e" /><rect x="1018" y="426" width="64" height="24" rx="5" fill="#2b2320" /></g>
  </>,
  'Valigia': <>
    <ellipse cx="560" cy="646" rx="116" ry="12" fill="var(--shade)" />
    <path d="M530 508v-20a14 14 0 0 1 14-14h32a14 14 0 0 1 14 14v20" stroke="#5a2c14" strokeWidth="11" fill="none" />
    <rect x="462" y="560" width="196" height="86" rx="14" fill="#a9562a" />
    <g className="lit" fill="#fdf7e6"><rect x="482" y="544" width="70" height="26" rx="5" fill="#5a9e6f" /><rect x="560" y="540" width="78" height="30" rx="5" fill="#3f8fb5" /></g>
    <g className="lid"><rect x="462" y="504" width="196" height="62" rx="14" fill="#cf7d42" /><rect x="496" y="504" width="22" height="62" fill="#5a2c14" /><rect x="602" y="504" width="22" height="62" fill="#5a2c14" /></g>
    <rect x="496" y="566" width="22" height="80" fill="#5a2c14" /><rect x="602" y="566" width="22" height="80" fill="#5a2c14" />
    <rect x="490" y="570" width="34" height="24" rx="5" fill="#f3d27a" /><rect x="596" y="570" width="34" height="24" rx="5" fill="#f3d27a" />
  </>,
}

/** The names below the picture do the same as the things in it, and they are what a keyboard or a screen reader uses. */
export default function Room({ projects }: { projects: ProjectCardType[] }) {
  const [chosen, setChosen] = useState(projects[0].title)
  const [near, setNear] = useState<string | null>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const project = projects.find(({ title }) => title === chosen) ?? projects[0]

  const onKeyDown = (event: KeyboardEvent) => {
    const at = projects.indexOf(project), last = projects.length - 1
    const to = { ArrowRight: at === last ? 0 : at + 1, ArrowLeft: at ? at - 1 : last, Home: 0, End: last }[event.key]
    if (to === undefined) return
    event.preventDefault()
    setChosen(projects[to].title)
    tabs.current?.querySelectorAll('button')[to]?.focus()
  }

  return (
    <div className="grid items-stretch gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-4">
        <div className="room overflow-hidden rounded-[1.25rem] shadow-[0_24px_60px_-28px_rgb(0_0_0/0.65)] sm:rounded-[2rem]">
          <svg viewBox="0 0 1200 760" aria-hidden className="block h-auto w-full">
            <defs><radialGradient id="room-glow"><stop stopColor="#ffe08a" stopOpacity=".9" /><stop offset="1" stopColor="#ffe08a" stopOpacity="0" /></radialGradient></defs>
            <rect width="1200" height="760" fill="var(--wall)" />
            <rect y="470" width="1200" height="130" fill="var(--wall-low)" />
            <rect y="462" width="1200" height="10" fill="var(--trim)" />
            <rect y="588" width="1200" height="172" fill="var(--floor)" />
            <rect y="580" width="1200" height="12" fill="var(--trim)" />
            <path d="M0 640H1200M0 704H1200M180 592 102 760M420 592 373 760M700 592 716 760M960 592 1022 760" stroke="var(--shade)" strokeWidth="3" />
            <g><path d="M770 600v36M1120 600v36" stroke="var(--wood-dark)" strokeWidth="14" /><rect x="744" y="466" width="402" height="146" rx="8" fill="var(--wood)" /><path d="M878 480V600M1012 480V600" stroke="var(--wood-dark)" strokeWidth="4" /><g fill="#f3d27a"><circle cx="862" cy="540" r="6" /><circle cx="945" cy="500" r="6" /><circle cx="1028" cy="540" r="6" /></g></g>
            {Object.entries(things).map(([title, drawing]) => (
              <g
                key={title}
                className="thing"
                data-on={title === project.title}
                data-near={title === near}
                onClick={() => setChosen(title)}
                onPointerEnter={() => setNear(title)}
                onPointerLeave={() => setNear(null)}
              >
                {drawing}
              </g>
            ))}
          </svg>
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
