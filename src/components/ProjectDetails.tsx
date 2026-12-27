import Link from 'next/link'
import { ArrowUpRight, Construction } from 'lucide-react'
import { SiGithub } from 'react-icons/si'
import SkillPill from '@/components/SkillPill'
import { cn } from '@/lib/utils'

const newTab = (href: string) => href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' }

const linkClass =
  'group/link inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-[background-color,border-color,scale] duration-200 active:scale-[0.97]'

export function WipBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-signal/50 px-2.5 py-1 text-xs font-medium text-signal">
      <Construction className="size-3.5" aria-hidden />
      Work in progress
    </span>
  )
}

export function ProjectTags({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {tags.map((tag) => (
        <li key={tag}>
          <Link
            href={`https://www.google.com/search?q=${encodeURIComponent(tag)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-full"
          >
            <SkillPill title={tag} />
          </Link>
        </li>
      ))}
    </ul>
  )
}

type ProjectLinksProps = { title: string; githubLink?: string; demoLink?: string; className?: string }

/** Seeing the thing running comes first; the code is the second option. */
export function ProjectLinks({ title, githubLink, demoLink, className }: ProjectLinksProps) {
  if (!githubLink && !demoLink) return null

  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {demoLink && (
        <Link
          href={demoLink}
          className={cn(linkClass, 'bg-foreground text-signal-foreground hover:bg-foreground/85')}
          {...newTab(demoLink)}
        >
          Live
          <span className="sr-only"> version of {title}</span>
          <ArrowUpRight className="size-4 transition-transform duration-300 ease-out-expo group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" aria-hidden />
        </Link>
      )}
      {githubLink && (
        <Link
          href={githubLink}
          className={cn(linkClass, 'border border-foreground/30 hover:border-foreground/60 hover:bg-accent')}
          {...newTab(githubLink)}
        >
          <SiGithub className="size-4" aria-hidden />
          Code
          <span className="sr-only"> for {title}</span>
        </Link>
      )}
    </div>
  )
}
