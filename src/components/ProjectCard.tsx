"use client"

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { ProjectCardType } from '@/types'
import { ProjectLinks, ProjectTags, WipBadge } from '@/components/ProjectDetails'
import { Carousel, CarouselContent, CarouselNext, CarouselItem, CarouselPrevious, type CarouselApi } from '@/components/ui/carousel'
import { cn } from '@/lib/utils'

const arrowClass =
  'glass absolute top-[42%] size-11 border-0 bg-(--tint) text-foreground transition-opacity duration-300 hover:bg-(--tint) hover:text-foreground [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:group-focus-within/card:opacity-100'

const sizes = '(min-width: 1280px) 440px, (min-width: 768px) 48vw, 96vw'

/** Portrait app screens, side by side in the same frame as everyone else's screenshots. */
function Phones({ image, title }: { image: string[]; title: string }) {
  return (
    <div className="flex aspect-16/10 items-start justify-center gap-[6%] overflow-hidden pt-[6%]">
      {image.slice(0, 2).map((src, index) => (
        <Image
          key={src}
          src={src}
          width={1170}
          height={2532}
          sizes="200px"
          alt={`${title} screenshot ${index + 1}`}
          className={cn(
            'h-auto w-[34%] rounded-[1.1rem] border border-white/25 shadow-[0_20px_40px_-12px_rgb(0_0_0/0.7)] transition-[translate] duration-700 ease-out-expo',
            index ? 'mt-[7%] group-hover/card:-translate-y-2' : 'group-hover/card:translate-y-2'
          )}
        />
      ))}
    </div>
  )
}

/**
 * Every project gets the same card: its own screenshot on top, the same picture
 * blurred as the ground, and the words on a sheet of glass that overlaps both.
 */
export default function ProjectCard({ image, title, description, tags, githubLink, demoLink, phones, wip, version }: ProjectCardType) {
  const [api, setApi] = useState<CarouselApi>()
  const [slide, setSlide] = useState(0)

  useEffect(() => {
    if (!api) return
    const onSelect = () => setSlide(api.selectedScrollSnap())
    api.on('select', onSelect)
    return () => { api.off('select', onSelect) }
  }, [api])

  return (
    <article
      aria-label={title}
      className="lift group/card relative isolate flex h-full flex-col overflow-hidden rounded-[2rem] shadow-[0_24px_60px_-28px_rgb(0_0_0/0.65)]"
    >
      <Image src={image[slide]} alt="" fill sizes="200px" className="-z-10 scale-150 object-cover blur-2xl saturate-150" />

      {phones ? <Phones image={image} title={title} /> : (
        <Carousel opts={{ loop: true }} setApi={setApi} aria-label={`${title} screenshots`}>
          <CarouselContent className="ml-0">
            {image.map((src, index) => (
              <CarouselItem
                key={src}
                aria-label={`${index + 1} of ${image.length}`}
                aria-hidden={index !== slide}
                className="relative aspect-16/10 overflow-hidden pl-0"
              >
                <Image
                  src={src}
                  fill
                  sizes={sizes}
                  alt={`${title} screenshot ${index + 1}`}
                  className="object-cover object-top transition-[scale] duration-900 ease-out-expo group-hover/card:scale-[1.04]"
                />
              </CarouselItem>
            ))}
          </CarouselContent>
          {image.length > 1 && (
            <>
              <CarouselPrevious variant="ghost" className={cn(arrowClass, 'left-3')} />
              <CarouselNext variant="ghost" className={cn(arrowClass, 'right-3')} />
              <p aria-hidden className="glass absolute! right-3 top-3 rounded-full px-2.5 py-1 text-xs tabular-nums">
                {slide + 1} / {image.length}
              </p>
            </>
          )}
        </Carousel>
      )}

      <div data-lens className="glass [--tint:rgb(22_20_18/0.42)] m-2.5 -mt-10 flex flex-1 flex-col gap-4 rounded-[1.5rem] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 translate="no" className="display text-3xl">{title}</h4>
          {version && (
            <p className="rounded-full border border-foreground/30 px-2.5 py-1 text-xs font-medium tabular-nums">
              <span className="sr-only">Version </span><span aria-hidden>v</span>{version}
            </p>
          )}
          {wip && <WipBadge />}
        </div>
        <p className="text-[0.9375rem] leading-relaxed text-foreground">{description}</p>
        <ProjectTags tags={tags} />
        <ProjectLinks title={title} githubLink={githubLink} demoLink={demoLink} className="mt-auto pt-1" />
      </div>
    </article>
  )
}
