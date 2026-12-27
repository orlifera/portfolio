"use client"

import { useState } from "react"
import { getImageProps } from "next/image"
import Link from "next/link"
import { Download } from "lucide-react"
import { IconBrandInstagram, IconBrandLinkedin } from "@tabler/icons-react"
import { HeroType } from "@/types"
import { Button } from "./ui/button"
import CVDownloadModal from "./CVDownloadModal"

const socials = [
    { href: "https://instagram.com/oferazzani125", label: "Instagram", icon: IconBrandInstagram },
    { href: "https://www.linkedin.com/in/orlando-v-m-ferazzani/", label: "LinkedIn", icon: IconBrandLinkedin },
]

/** The same photo with more open water: beside the diver on wide screens, below on tall ones. */
function Portrait({ alt }: { alt: string }) {
    const common = { alt, sizes: "100vw", loading: "eager" as const, fetchPriority: "high" as const }
    const { props: { srcSet: wide } } = getImageProps({ ...common, src: "/look/diver-wide.webp", width: 2660, height: 1528 })
    const { props: { srcSet: tall, ...rest } } = getImageProps({ ...common, src: "/look/diver-tall.webp", width: 1060, height: 2308 })
    return (
        <picture>
            <source media="(min-width: 48rem) and (orientation: landscape)" srcSet={wide} sizes="100vw" />
            <source srcSet={tall} sizes="100vw" />
            <img {...rest} alt={alt} className="hero-picture absolute inset-0 h-full w-full object-cover object-top md:landscape:object-[70%_45%]" />
        </picture>
    )
}

export default function Hero(obj: HeroType) {
    const [isModalOpen, setIsModalOpen] = useState(false)

    return (
        <section
            aria-label="Introduction"
            className="relative flex h-svh min-h-[40rem] items-end overflow-hidden bg-[#024a86] px-[clamp(0.75rem,5vw,4.5rem)] pb-28 pt-6 md:pb-30 md:landscape:items-center md:landscape:pt-30"
        >
            <Portrait alt="Orlando scuba diving in open blue water, throwing two shaka signs at the camera" />
            <div data-lens className="hero-panel glass w-full max-w-[37rem] rounded-[2rem] p-6 sm:rounded-[2.4rem] sm:p-9 lg:p-10">
                <p className="text-base sm:text-lg">Hello 🤙🏽 I&apos;m</p>
                <h1 className="display mt-1 text-[clamp(2.5rem,5.2vw,4.5rem)] max-[359px]:text-[1.9rem]">{obj.title.replace("V. M.", "V.\u00a0M.")}</h1>
                <p className="mt-4 max-w-[32em] leading-relaxed sm:mt-5 sm:text-lg">{obj.subtitle}</p>
                <div className="mt-6 flex flex-wrap items-center gap-2 sm:gap-3">
                    {obj.button1 && (
                        <Button size="lg" asChild>
                            <Link href={obj.button1.link}>{obj.button1.text}</Link>
                        </Button>
                    )}
                    {obj.button2 && (
                        <Button variant="secondary" size="lg" onClick={() => setIsModalOpen(true)}>
                            {obj.button2.text}
                            <Download />
                        </Button>
                    )}
                    {obj.socials && (
                        <ul className="flex items-center">
                            {socials.map(({ href, label, icon: Icon }) => (
                                <li key={href}>
                                    <a
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={label}
                                        className="flex size-11 items-center justify-center rounded-full transition-colors duration-200 hover:bg-accent"
                                    >
                                        <Icon className="size-5" />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>

            <CVDownloadModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        </section>
    )
}
