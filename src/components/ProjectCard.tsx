"use client"

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { ProjectCardType } from '@/types'
import { ProjectLinks, ProjectTags, WipBadge } from '@/components/ProjectDetails'
import TorchCard from '@/components/TorchCard'
import { Carousel, CarouselContent, CarouselNext, CarouselItem, CarouselPrevious, type CarouselApi } from '@/components/ui/carousel'
import { cn } from '@/lib/utils'

const arrowClass =
  'glass absolute size-11 border-0 bg-(--tint) text-foreground transition-opacity duration-300 hover:bg-(--tint) hover:text-foreground [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/media:opacity-100 [@media(hover:hover)]:group-focus-within/media:opacity-100'

function Screenshots({ image, title, wide }: { image: string[]; title: string; wide: boolean }) {
  const [api, setApi] = useState<CarouselApi>()
  const [slide, setSlide] = useState(0)

  useEffect(() => {
    if (!api) return
    const onSelect = () => setSlide(api.selectedScrollSnap())
    api.on('select', onSelect)
    return () => { api.off('select', onSelect) }
  }, [api])

  return (
    <Carousel className="group/media relative" opts={{ loop: true }} setApi={setApi} aria-label={`${title} screenshots`}>
      <CarouselContent className="ml-0">
        {image.map((src, index) => (
          <CarouselItem
            key={src}
            aria-label={`${index + 1} of ${image.length}`}
            aria-hidden={index !== slide}
            className={cn('torch-media relative overflow-hidden bg-abyss/50 pl-0', wide ? 'aspect-[1.9]' : 'aspect-16/10')}
          >
            <Image
              src={src}
              fill
              sizes={wide ? '(min-width: 1024px) 640px, 92vw' : '(min-width: 1024px) 360px, (min-width: 640px) 46vw, 92vw'}
              alt={`${title} screenshot ${index + 1}`}
              className="object-cover object-top"
            />
          </CarouselItem>
        ))}
      </CarouselContent>

      {image.length > 1 && (
        <>
          <CarouselPrevious variant="ghost" className={cn(arrowClass, 'left-3')} />
          <CarouselNext variant="ghost" className={cn(arrowClass, 'right-3')} />
          <p aria-hidden className="glass absolute bottom-3 right-3 rounded-full px-2.5 py-1 text-xs tabular-nums">
            {slide + 1} / {image.length}
          </p>
        </>
      )}
    </Carousel>
  )
}

/** Portrait app screens, side by side on a phone and overlapping where the card is tall. */
function Phones({ image, title }: { image: string[]; title: string }) {
  return (
    <div className="relative aspect-[5/6] overflow-hidden sm:aspect-[4/3] lg:aspect-auto lg:min-h-[34rem] lg:flex-1">
      {image.slice(0, 2).map((src, index) => (
        <Image
          key={src}
          src={src}
          width={1170}
          height={2532}
          sizes="(min-width: 1024px) 260px, 45vw"
          alt={`${title} screenshot ${index + 1}`}
          className={cn(
            'absolute h-auto w-[43%] rounded-[1.5rem] border border-foreground/20 shadow-[0_24px_50px_-16px_oklch(0.05_0.03_265/0.9)] transition-[translate] duration-700 ease-out-expo sm:w-[34%] lg:w-[56%]',
            index === 0
              ? 'left-[5%] top-6 sm:left-[13%] lg:left-[6%] lg:group-hover/phones:-translate-y-2'
              : 'right-[5%] top-14 sm:right-[13%] lg:bottom-6 lg:right-[6%] lg:top-auto lg:group-hover/phones:translate-y-2'
          )}
        />
      ))}
    </div>
  )
}

export default function ProjectCard(
  { image, title, description, tags, githubLink, demoLink, layout, wip }: ProjectCardType
) {
  const large = layout === 'wide' || layout === 'phones'

  return (
    <TorchCard className={cn('flex h-full flex-col', layout === 'phones' && 'group/phones')}>
      {layout === 'phones'
        ? <Phones image={image} title={title} />
        : <Screenshots image={image} title={title} wide={layout === 'wide'} />}

      <div className={cn('flex flex-col gap-4 p-5 sm:p-7', layout !== 'phones' && 'flex-1')}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h3 translate="no" className={cn('font-bold leading-tight', large ? 'text-2xl sm:text-3xl' : 'text-xl')}>{title}</h3>
          {wip && <WipBadge />}
        </div>
        <p className={cn('leading-relaxed text-muted-foreground', !large && 'text-sm')}>{description}</p>
        <ProjectTags tags={tags} />
        <ProjectLinks title={title} githubLink={githubLink} demoLink={demoLink} className="mt-auto pt-2" />
      </div>
    </TorchCard>
  )
}
