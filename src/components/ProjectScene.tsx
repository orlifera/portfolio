"use client"

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { ProjectCardType } from '@/types'
import { ProjectLinks, ProjectTags, WipBadge } from '@/components/ProjectDetails'
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from '@/components/ui/carousel'
import { cn } from '@/lib/utils'

const panelSide = {
  left: 'lg:bottom-6 lg:left-6',
  'right-top': 'lg:right-6 lg:top-6',
  'left-raised': 'lg:bottom-[18%] lg:left-6',
}

/**
 * A lead project, shown the way Cornice shows itself: its own screen edge to edge,
 * the words on glass in front, and numbered desktops to slide between.
 */
export default function ProjectScene(
  { image, title, description, tags, githubLink, demoLink, panel = 'left', wip }: ProjectCardType
) {
  const ref = useRef<HTMLElement>(null)
  const reduceMotion = useReducedMotion()
  const [api, setApi] = useState<CarouselApi>()
  const [desktop, setDesktop] = useState(0)

  // Comes up to full size as it scrolls in, like a window opening. Reduced motion is
  // handled in CSS, so the server and the browser render the same markup.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 25%'] })
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1])
  const panelY = useTransform(scrollYProgress, [0.35, 1], [56, 0])

  useEffect(() => {
    if (!api) return
    const onSelect = () => setDesktop(api.selectedScrollSnap())
    api.on('select', onSelect)
    return () => { api.off('select', onSelect) }
  }, [api])

  return (
    <motion.article
      ref={ref}
      style={{ scale }}
      aria-label={title}
      className="scene-width motion-reduce:transform-none! relative isolate overflow-hidden rounded-[1.75rem] shadow-[0_30px_80px_-30px_oklch(0.05_0.03_265/0.9)] sm:rounded-[2.25rem]"
    >
      {/* On small screens the panel sits below the screenshot, over a blurred copy of it. */}
      <Image
        src={image[desktop]}
        alt=""
        fill
        sizes="(min-width: 1024px) 1px, 40vw"
        className="-z-10 scale-125 object-cover blur-2xl lg:hidden"
      />

      <Carousel opts={{ loop: true }} setApi={setApi} aria-label={`${title} screenshots`}>
        <CarouselContent className="ml-0">
          {image.map((src, index) => (
            <CarouselItem
              key={src}
              aria-label={`${index + 1} of ${image.length}`}
              aria-hidden={index !== desktop}
              className="relative aspect-16/10 pl-0"
            >
              <Image
                src={src}
                alt={`${title} screenshot ${index + 1}`}
                fill
                sizes="(min-width: 1440px) 1200px, 96vw"
                className="object-cover"
              />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>

      <motion.div
        style={{ y: panelY }}
        className={cn(
          'glass [--tint:oklch(0.17_0.055_263/0.64)] motion-reduce:transform-none! m-2.5 flex flex-col gap-4 rounded-[1.35rem] p-5 sm:m-4 sm:p-7 lg:absolute lg:m-0 lg:w-[25rem] lg:rounded-[1.75rem]',
          panelSide[panel]
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 translate="no" className="display text-4xl sm:text-5xl">{title}</h3>
          {wip && <WipBadge />}
        </div>
        <p className="leading-relaxed text-foreground">{description}</p>
        <ProjectTags tags={tags} />

        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <ProjectLinks title={title} githubLink={githubLink} demoLink={demoLink} />
          {image.length > 1 && (
            <div role="group" aria-label={`${title} screenshots`} className="flex rounded-full bg-foreground/12 p-0.5">
              {image.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  aria-label={`Show screenshot ${index + 1} of ${image.length}`}
                  aria-pressed={index === desktop}
                  onClick={() => api?.scrollTo(index, !!reduceMotion)}
                  className={cn(
                    'relative size-10 rounded-full text-sm font-semibold tabular-nums transition-colors duration-300',
                    index === desktop ? 'text-signal-foreground' : 'text-foreground hover:bg-foreground/12'
                  )}
                >
                  {index === desktop && (
                    <motion.span
                      layoutId={`desktop-${title}`}
                      className="absolute inset-0 rounded-full bg-foreground"
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    />
                  )}
                  <span className="relative">{index + 1}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.article>
  )
}
