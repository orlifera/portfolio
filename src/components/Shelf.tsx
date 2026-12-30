"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUp, ArrowUpRight, BriefcaseBusiness, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain, CloudSnow, CloudSun, LayoutGrid, Mail, Moon, Phone, Sun, UserRound, Wrench, X } from "lucide-react";
import { BsWhatsapp } from "react-icons/bs";
import ThemeToggle from "@/components/ThemeToggle";
import { projectGroups, projects } from "@/data";
import type { Here } from "@/lib/here";
import { useHere } from "@/lib/use-here";
import { cn } from "@/lib/utils";

const sectionIds = ["projects", "about", "services", "experience", "contatti"];

const clock = (timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }).format(new Date());

/** WMO weather codes, in words and as an icon. */
function describe({ code, isDay }: NonNullable<Here["weather"]>) {
  if (code <= 1) return { words: "Clear sky", Icon: isDay ? Sun : Moon };
  if (code === 2) return { words: "Partly cloudy", Icon: isDay ? CloudSun : CloudMoon };
  if (code === 3) return { words: "Overcast", Icon: Cloud };
  if (code <= 48) return { words: "Fog", Icon: CloudFog };
  if (code <= 57) return { words: "Drizzle", Icon: CloudDrizzle };
  if (code <= 67) return { words: "Rain", Icon: CloudRain };
  if (code <= 77) return { words: "Snow", Icon: CloudSnow };
  if (code <= 82) return { words: "Showers", Icon: CloudRain };
  if (code <= 86) return { words: "Snow showers", Icon: CloudSnow };
  return { words: "Thunderstorm", Icon: CloudLightning };
}
const everySecond = (tick: () => void) => {
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
};

const reachMe = [
  { href: "mailto:orlandovm.ferazzani@gmail.com", label: "Email", icon: Mail },
  { href: "https://wa.me/393927958165", label: "WhatsApp", icon: BsWhatsapp },
  { href: "tel:+393927958165", label: "Call", icon: Phone },
];

/** The section currently crossing the middle of the viewport, if any. */
function useActiveSection() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const sections = sectionIds.flatMap((id) => document.getElementById(id) ?? []);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const { id } = entry.target;
          if (entry.isIntersecting) setActive(id);
          else setActive((current) => (current === id ? null : current));
        }
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return active;
}

function Card({ id, title, open, onClose, className, children }: {
  id: string; title: string; open: boolean; onClose: () => void; className?: string; children: ReactNode;
}) {
  return (
    <div
      id={id}
      data-lens
      role="group"
      aria-label={title}
      hidden={!open}
      className={cn("shelf-card glass [--tint:rgb(22_20_20/0.74)] absolute bottom-full mb-3 w-76 max-w-full rounded-[1.65rem] text-[0.9375rem]", className)}
    >
      <div className="flex items-center justify-between border-b py-2 pl-5 pr-2">
        <p className="font-semibold">{title}</p>
        <button type="button" onClick={onClose} aria-label={`Close ${title}`} className="flex size-10 items-center justify-center rounded-full hover:bg-white/15">
          <X className="size-4" />
        </button>
      </div>
      <div className="p-2">{children}</div>
    </div>
  );
}

const row = "flex min-h-10 items-center justify-between gap-3 rounded-xl px-3 py-1.5 hover:bg-white/15";

type CardId = "now" | "projects" | "contatti";

/** The site's menu, as Mensola's shelf: a bar of tiles that stays put whatever goes by behind it. */
export default function Shelf() {
  const ref = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<CardId | null>(null);
  const active = useActiveSection();
  const here = useHere();
  const time = useSyncExternalStore(everySecond, () => (here ? clock(here.timeZone) : "--:--"), () => "--:--");
  const sky = here?.weather && describe(here.weather);
  const close = () => setOpen(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(null);
      ref.current?.querySelector<HTMLElement>(`[aria-controls="card-${open}"]`)?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const link = (id: string, label: string, icon: ReactNode) => (
    <Link href={`/#${id}`} onClick={close} aria-current={active === id ? "location" : undefined} className="tile">
      {icon}
      <small>{label}</small>
    </Link>
  );
  const button = (id: CardId, label: string, icon: ReactNode) => (
    <button
      type="button"
      aria-expanded={open === id}
      aria-controls={`card-${id}`}
      data-active={active === id}
      onClick={() => setOpen(open === id ? null : id)}
      className="tile"
    >
      {icon}
      <small>{label}</small>
    </button>
  );

  return (
    <nav ref={ref} aria-label="Main" className="shelf-in fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-nav mx-auto w-fit max-w-[calc(100%-1rem)] sm:bottom-4">
      <Card id="card-now" title={here ? `Right now in ${here.city}` : "Right now"} open={open === "now"} onClose={close} className="left-0">
        <div className="flex items-center justify-between gap-4 px-3 py-2">
          <p className="text-4xl font-bold tabular-nums tracking-tight">{time}</p>
          {here?.weather && sky && (
            <p className="flex items-center gap-3 text-right">
              <span>
                <b className="block text-xl leading-tight">{here.weather.temperature}°{here.weather.unit}</b>
                {sky.words}
              </span>
              <sky.Icon aria-hidden className="size-8 text-[#ffe27a]" />
            </p>
          )}
        </div>
        <p className="px-3 pb-2 pt-1 text-[0.8125rem] leading-snug text-white/90">
          <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Weather data by Open-Meteo.com</a>
        </p>
        <Link href="/" onClick={() => { close(); window.scrollTo({ top: 0 }); }} className="mt-1 flex h-11 items-center justify-center gap-2 rounded-full bg-white font-semibold text-[#1b1916]">
          <ArrowUp aria-hidden className="size-4" /> Back to the top
        </Link>
      </Card>

      <Card id="card-projects" title="Projects" open={open === "projects"} onClose={close} className="left-0 md:left-28">
        <ul className="max-h-[min(26rem,55svh)] overflow-y-auto">
          {projectGroups.flatMap((group) => projects.filter((project) => project.group === group.id)).map((project) => {
            const href = project.demoLink?.startsWith("http") ? project.demoLink : project.githubLink?.startsWith("http") ? project.githubLink : "/no";
            return (
              <li key={project.title}>
                <Link href={href} className={row} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
                  <span translate="no">{project.title}</span>
                  <ArrowUpRight aria-hidden className="size-4 shrink-0 opacity-75" />
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/#projects" onClick={close} className="mt-2 flex h-11 items-center justify-center rounded-full bg-white font-semibold text-[#1b1916]">See them all</Link>
      </Card>

      <Card id="card-contatti" title="Get in touch" open={open === "contatti"} onClose={close} className="right-0">
        <ul>
          {reachMe.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <a href={href} className={row}>
                <span className="flex items-center gap-3"><Icon aria-hidden className="size-4" />{label}</span>
                <ArrowUpRight aria-hidden className="size-4 opacity-75" />
              </a>
            </li>
          ))}
        </ul>
        <Link href="/#contatti" onClick={close} className="mt-2 flex h-11 items-center justify-center rounded-full bg-white font-semibold text-[#1b1916]">Write me a message</Link>
      </Card>

      {!open && (
        <a
          href="https://mensola.netlify.app"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="I made this bar. It's called Mensola: see it live"
          className="sticker absolute right-1 -top-7.5 z-10 flex h-8 items-center gap-1.5 rounded-full pl-1 pr-3 text-[0.8125rem] font-bold text-[#1b1916] after:absolute after:-inset-1.5 sm:right-2 sm:-top-7 sm:h-10 sm:pl-1.5 sm:pr-3.5 sm:text-sm lg:-right-7 lg:-top-6"
        >
          <Image src="/look/mensola-icon.webp" alt="" width={28} height={28} className="size-6 sm:size-7" />
          I made this!
        </a>
      )}

      <div data-lens className="shelf glass [--tint:rgb(22_20_20/0.62)] flex gap-1.5 rounded-[1.6rem] p-1.5 sm:gap-2 sm:rounded-[1.75rem] sm:p-2">
        <button
          type="button"
          aria-expanded={open === "now"}
          aria-controls="card-now"
          onClick={() => setOpen(open === "now" ? null : "now")}
          className="tile shrink-0 max-[359px]:hidden"
        >
          <span className="flex items-center gap-2.5">
            <b className="tabular-nums max-sm:text-base">{time}</b>
            {here?.weather && sky && (
              <span className="flex items-center gap-1 text-[0.9375rem] font-semibold max-sm:hidden">
                <sky.Icon aria-hidden className="size-5! text-[#ffe27a]" />{here.weather.temperature}°
              </span>
            )}
          </span>
          {/* Phones have room for one line: the weather, and the place is in the card. */}
          {here?.weather && sky && (
            <small className="flex items-center gap-0.5 sm:hidden"><sky.Icon aria-hidden className="size-3.5! text-[#ffe27a]" />{here.weather.temperature}°</small>
          )}
          <small className={cn("max-w-32 truncate", here?.weather && "max-sm:hidden")}>{here?.city ?? "Right here"}</small>
        </button>
        {button("projects", "Projects", <LayoutGrid aria-hidden className="text-[#7cc0ff]" />)}
        {link("about", "About", <UserRound aria-hidden className="text-[#6fe39a]" />)}
        {link("services", "Services", <Wrench aria-hidden className="text-[#ffe27a]" />)}
        {link("experience", "Experience", <BriefcaseBusiness aria-hidden className="text-[#ffab7a]" />)}
        {button("contatti", "Contact", <Mail aria-hidden className="text-[#c3b5ff]" />)}
        <ThemeToggle className="tile max-md:hidden" />
      </div>
    </nav>
  );
}
