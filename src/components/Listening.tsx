"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { SiSpotify } from "react-icons/si";
import SectionHeader from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { progressOf, useListening } from "@/lib/use-listening";
import type { Listening as Heard } from "@/lib/listening";

// The deck is drawn 752 by 700, like the Turntable scene of Vinyl.
const DECK = { width: 752, height: 700 };
const RECORD = { x: 328, y: 350, radius: 285 };
const PIVOT = { x: 670, y: 107 };

// The tonearm, in degrees from straight down, turning towards the record.
const ARM = { rest: 7.6, first: 18.4, last: 40.4 };
// Vinyl's own timings: 33⅓ turns a minute, a platter that eases up and coasts down,
// and an arm that lifts, swings and sets down.
const SPEED = 200; // degrees a second
const SPIN_UP = 800;
const SPIN_DOWN = 1200;
const ARM_MOVE = 1700;
const ARM_LIFT = 12;
const BIG_MOVE = 4.6;

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const percent = (part: number, whole: number) => `${(100 * part) / whole}%`;

function clock(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function ago(date: string) {
  const minutes = Math.max(1, Math.round((Date.now() - Date.parse(date)) / 60_000));
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (minutes < 60) return format.format(-minutes, "minute");
  if (minutes < 60 * 24) return format.format(-Math.round(minutes / 60), "hour");
  return format.format(-Math.round(minutes / 60 / 24), "day");
}

/** Turns the record and moves the arm, without rendering: it writes straight to the two elements. */
function useTurntable(heard: Heard | null, visible: boolean) {
  const disc = useRef<HTMLDivElement>(null);
  const arm = useRef<SVGGElement>(null);
  const latest = useRef(heard);
  const motion = useRef({
    angle: 0,
    velocity: 0,
    ramp: null as { from: number; to: number; start: number; duration: number } | null,
    arm: ARM.rest,
    move: null as { from: number; start: number } | null,
    wasPlaying: false,
  });

  useEffect(() => {
    latest.current = heard;
  }, [heard]);

  useEffect(() => {
    const state = motion.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const armTarget = () => {
      const now = latest.current;
      if (now?.state !== "playing") return ARM.rest;
      const through = now.track.durationMs ? progressOf(now) / now.track.durationMs : 0;
      return ARM.first + (ARM.last - ARM.first) * clamp(through);
    };
    const place = (lift = 0) => {
      if (disc.current) disc.current.style.transform = `rotate(${state.angle}deg)`;
      arm.current?.setAttribute("transform", `rotate(${state.arm})`);
      arm.current?.style.setProperty("--lift", String(lift));
    };

    if (still) {
      // No turning: the arm is simply where the song is.
      state.arm = armTarget();
      place();
      const follow = setInterval(() => {
        state.arm = armTarget();
        place();
      }, 5000);
      return () => clearInterval(follow);
    }
    if (!visible) return;

    let frame = 0;
    let before = performance.now();
    const tick = (time: number) => {
      const elapsed = Math.min(100, time - before);
      before = time;
      const playing = latest.current?.state === "playing";

      if (playing !== state.wasPlaying) {
        state.wasPlaying = playing;
        state.ramp = { from: state.velocity, to: playing ? SPEED : 0, start: time, duration: playing ? SPIN_UP : SPIN_DOWN };
      }
      if (state.ramp) {
        const through = clamp((time - state.ramp.start) / state.ramp.duration);
        const velocity = state.ramp.from + (state.ramp.to - state.ramp.from) * smooth(through);
        state.angle += (0.5 * (state.velocity + velocity) * elapsed) / 1000;
        state.velocity = velocity;
        if (through >= 1) state.ramp = null;
      } else {
        state.angle += (state.velocity * elapsed) / 1000;
      }
      state.angle %= 360;

      // Following the song is a small move. Anything bigger lifts the arm first.
      const target = armTarget();
      let lift = 0;
      if (!state.move && Math.abs(target - state.arm) > BIG_MOVE) state.move = { from: state.arm, start: time };
      if (state.move) {
        const through = clamp((time - state.move.start) / ARM_MOVE);
        const swing = smooth(clamp((through - 0.18) / 0.64));
        const up = through < 0.18 ? through / 0.18 : through > 0.82 ? (1 - through) / 0.18 : 1;
        state.arm = state.move.from + (target - state.move.from) * swing;
        lift = ARM_LIFT * smooth(up);
        if (through >= 1) state.move = null;
      } else {
        state.arm = target;
      }

      place(lift);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  return { disc, arm };
}

function Turntable({ heard, visible }: { heard: Heard | null; visible: boolean }) {
  const { disc, arm } = useTurntable(heard, visible);
  const cover = heard && heard.state !== "off" ? heard.track.cover : undefined;

  return (
    <div aria-hidden className="relative aspect-[1150/760] select-none">
      {/* The sleeve, lying next to the deck. */}
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element -- Spotify's covers come from many hosts
        <img
          key={cover}
          src={cover}
          alt=""
          className="absolute left-[2%] top-[22%] w-[35%] -rotate-[10deg] animate-in fade-in rounded-[1.5%] object-cover shadow-[0.4cqw_0.8cqw_1.6cqw_rgb(0_0_0/0.45)] duration-700 aspect-square"
        />
      )}

      <div
        className="absolute right-0 top-[4%] h-[92%] rounded-[4.5%] bg-[linear-gradient(150deg,#e4dfd2,#cfc9ba_55%,#c4bdad)] shadow-[inset_0_1px_0_rgb(255_255_255/0.7),inset_0_-2px_3px_rgb(0_0_0/0.18),0_1.2cqw_2.6cqw_rgb(0_0_0/0.5)]"
        style={{ aspectRatio: `${DECK.width} / ${DECK.height}` }}
      >
        {/* Platter, a rim wider than the record. */}
        <div
          className="absolute aspect-square rounded-full bg-[linear-gradient(140deg,#f1efe9,#8f8c84)] shadow-[0_0.5cqw_1cqw_rgb(0_0_0/0.35)]"
          style={{
            left: percent(RECORD.x - RECORD.radius - 8, DECK.width),
            top: percent(RECORD.y - RECORD.radius - 8, DECK.height),
            width: percent(2 * RECORD.radius + 16, DECK.width),
          }}
        />
        <div
          className="absolute aspect-square"
          style={{
            left: percent(RECORD.x - RECORD.radius, DECK.width),
            top: percent(RECORD.y - RECORD.radius, DECK.height),
            width: percent(2 * RECORD.radius, DECK.width),
          }}
        >
          <div
            ref={disc}
            className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle,#161616_0,#161616_1.1%,#1f1f1f_1.3%,#131313_1.6%)] will-change-transform"
          >
            {/* Three quiet bands between the songs. */}
            <div className="absolute inset-[14%] rounded-full border border-black/50" />
            <div className="absolute inset-[23%] rounded-full border border-black/50" />
            {/* eslint-disable-next-line @next/next/no-img-element -- Spotify's covers come from many hosts */}
            <img
              key={cover ?? "label"}
              src={cover ?? "/look/label.webp"}
              alt=""
              className="absolute inset-[33.5%] size-[33%] animate-in fade-in rounded-full object-cover duration-700"
            />
          </div>
          {/* The light does not turn with the record. */}
          <div className="absolute inset-[1.5%] rounded-full bg-[conic-gradient(from_-60deg,transparent_0_3%,rgb(255_255_255/0.14)_10%,transparent_22%_50%,rgb(255_255_255/0.1)_60%,transparent_72%)] [mask:radial-gradient(closest-side,transparent_35%,#000_36%)]" />
          <div className="absolute left-1/2 top-1/2 size-[4.4%] -translate-1/2 rounded-full bg-[radial-gradient(circle_at_35%_32%,#fff,#9e9e9e_60%,#595959)] shadow-[1px_2px_2px_rgb(0_0_0/0.5)]" />
        </div>

        {/* The brass plate and the speed knob. */}
        <div className="display absolute bottom-[4.2%] left-[7.5%] flex h-[4.2%] w-[14.5%] items-center justify-center rounded-[8%] bg-[linear-gradient(#c9b47c,#a8925a)] text-[1.35cqw] tracking-[0.32em] text-[#5b4a22] shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_1px_1px_rgb(0_0_0/0.25)]">
          <span className="translate-x-[0.16em]">VINYL</span>
        </div>
        <div className="absolute bottom-[5%] right-[5.2%] aspect-square w-[7%] rounded-full bg-[radial-gradient(circle_at_40%_35%,#efe2b4,#c2a765_60%,#8a6f38)] shadow-[0_0_0_0.35cqw_#6e5526,0_0.4cqw_0.6cqw_rgb(0_0_0/0.4)]">
          <span className="absolute left-1/2 top-[12%] h-[34%] w-[6%] origin-[50%_112%] -translate-x-1/2 -rotate-[35deg] rounded-full bg-[#4b3a17]" />
        </div>

        <svg viewBox={`0 0 ${DECK.width} ${DECK.height}`} className="absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id="tube" x1="0" x2="1">
              <stop offset="0" stopColor="#8f8f8f" />
              <stop offset="0.4" stopColor="#f6f6f6" />
              <stop offset="1" stopColor="#7c7c7c" />
            </linearGradient>
            <linearGradient id="weight" x1="0" x2="1">
              <stop offset="0" stopColor="#7d7d7d" />
              <stop offset="0.35" stopColor="#e9e9e9" />
              <stop offset="1" stopColor="#6a6a6a" />
            </linearGradient>
          </defs>
          {/* Where the arm rests. */}
          <rect x="661" y="392" width="30" height="20" rx="4" fill="#b9b3a4" stroke="#8d8778" />
          <g transform={`translate(${PIVOT.x} ${PIVOT.y})`}>
            <circle r="38" fill="#d9d6ce" stroke="#a9a59b" strokeWidth="2" />
            <g ref={arm} transform={`rotate(${ARM.rest})`} className="arm">
              <rect x="-17" y="-98" width="34" height="62" rx="7" fill="url(#weight)" />
              {[-86, -76, -66, -56, -46].map((y) => (
                <line key={y} x1="-17" x2="17" y1={y} y2={y} stroke="#000" strokeOpacity="0.14" />
              ))}
              <path
                d="M0-36V0C0 120 34 250 30 330 27 385 10 405 2 425"
                fill="none"
                stroke="url(#tube)"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <circle r="19" fill="#efefef" stroke="#9b9b9b" strokeWidth="2" />
              <circle r="8" fill="#bdbdbd" />
              <g transform="rotate(-9 0 436)">
                <rect x="-14" y="414" width="28" height="46" rx="4" fill="#1d1d1d" />
                <rect x="-2" y="446" width="4" height="26" rx="2" fill="#e8e8e8" />
              </g>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}

function Progress({ heard }: { heard: Extract<Heard, { state: "playing" | "paused" }> }) {
  const [, setSecond] = useState(0);
  useEffect(() => {
    if (heard.state !== "playing") return;
    const second = setInterval(() => setSecond((count) => count + 1), 1000);
    return () => clearInterval(second);
  }, [heard.state]);

  const at = progressOf(heard);
  const length = heard.track.durationMs;
  return (
    <div className="mt-6 flex items-center gap-3 font-mono text-sm tabular-nums text-muted-foreground">
      <span>{clock(at)}</span>
      <div
        role="progressbar"
        aria-label="How far into the song"
        aria-valuemin={0}
        aria-valuemax={Math.round(length / 1000)}
        aria-valuenow={Math.round(at / 1000)}
        aria-valuetext={`${clock(at)} of ${clock(length)}`}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full origin-left rounded-full bg-signal transition-transform duration-1000 ease-linear motion-reduce:transition-none"
          style={{ transform: `scaleX(${length ? at / length : 0})` }}
        />
      </div>
      <span>{clock(length)}</span>
    </div>
  );
}

const status = (heard: Heard) =>
  heard.state === "playing" ? "Playing now"
  : heard.state === "paused" ? "Paused"
  : heard.state === "last" ? `Last played ${ago(heard.playedAt)}`
  : "Nothing on right now";

/** The turntable of Vinyl, playing along with my Spotify. */
export default function Listening() {
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const heard = useListening(near);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    // Ask Spotify a little before the section shows, and turn the record only while it does.
    const coming = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "600px 0px" });
    const here = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    coming.observe(el);
    here.observe(el);
    return () => {
      coming.disconnect();
      here.disconnect();
    };
  }, []);

  const track = heard && heard.state !== "off" ? heard.track : null;

  return (
    <section ref={section} id="listening" className="gallery [--picture:url(/look/walnut.webp)]">
      <div className="shell relative grid items-center gap-8 py-[clamp(4rem,9vw,8rem)] lg:grid-cols-12">
        <div data-lens className="glass min-w-0 rounded-[2rem] p-6 sm:p-8 lg:col-span-5">
          <SectionHeader lead="Meanwhile, at my desk" title="On the turntable" />

          <p className="mt-8 flex items-center gap-2.5 text-sm font-semibold text-signal">
            <span className="relative flex size-2.5">
              {heard?.state === "playing" && (
                <span className="absolute inset-0 animate-ping rounded-full bg-signal opacity-70 motion-reduce:hidden" />
              )}
              <span className={`relative size-2.5 rounded-full ${heard?.state === "playing" ? "bg-signal" : "border-2 border-signal"}`} />
            </span>
            {heard ? status(heard) : "Looking at the turntable…"}
          </p>

          {track ? (
            <>
              <h3 className="display mt-3 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-tight [overflow-wrap:anywhere]">{track.title}</h3>
              <p className="mt-2 text-lg [overflow-wrap:anywhere]">{track.artists}</p>
              {track.album && track.album !== track.title && (
                <p className="text-base text-muted-foreground [overflow-wrap:anywhere]">{track.album}</p>
              )}
            </>
          ) : (
            heard && <p className="mt-3 text-lg">The platter is still. Come by later, there is usually something on.</p>
          )}

          {heard && (heard.state === "playing" || heard.state === "paused") && <Progress heard={heard} />}

          <div className="mt-8 flex flex-wrap gap-3">
            {track?.url && (
              <Button asChild size="lg">
                <a href={track.url} target="_blank" rel="noopener noreferrer">
                  <SiSpotify aria-hidden /> Open in Spotify
                </a>
              </Button>
            )}
            <Button asChild size="lg" variant="outline">
              <a href="https://vinyl-desktop.netlify.app" target="_blank" rel="noopener noreferrer">
                Get the turntable <ArrowUpRight aria-hidden />
              </a>
            </Button>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            This is Vinyl, the turntable I built for my desktop. Here it plays along with my Spotify.
          </p>
        </div>

        <div className="min-w-0 [container-type:inline-size] lg:col-span-7 lg:-mr-[clamp(0rem,9vw,11rem)]">
          <Turntable heard={heard} visible={visible} />
        </div>
      </div>
    </section>
  );
}
