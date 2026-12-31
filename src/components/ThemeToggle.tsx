"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";

const subscribe = () => () => { };

export default function ThemeToggle({ className }: { className?: string }) {
    const { resolvedTheme, setTheme } = useTheme();
    // The theme is only known on the client; render a stable placeholder until then.
    const mounted = useSyncExternalStore(subscribe, () => true, () => false);

    const isDark = mounted && resolvedTheme === "dark";
    const next = isDark ? "light" : "dark";

    const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!document.startViewTransition || reduceMotion) {
            setTheme(next);
            return;
        }

        // The new theme spreads out from the toggle, like a torch switching on.
        const rect = event.currentTarget.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

        // Keep this callback synchronous. The browser pauses rendering while it runs, so
        // waiting for a frame in here stalls the page until the transition times out.
        const transition = document.startViewTransition(() => {
            flushSync(() => setTheme(next));
        });

        transition.ready.then(() => {
            document.documentElement.animate(
                { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
                { duration: 650, easing: "cubic-bezier(0.25, 1, 0.5, 1)", pseudoElement: "::view-transition-new(root)" }
            );
        }).catch(() => { });
    };

    return (
        <button
            type="button"
            onClick={toggle}
            className={className}
            aria-label={mounted ? `${isDark ? "Dark" : "Light"} mode is on. Switch to ${next} mode` : "Switch between light and dark"}
        >
            {isDark ? <Moon aria-hidden className="size-5" /> : <Sun aria-hidden className="size-5" />}
            <small>{isDark ? "Dark" : "Light"}</small>
        </button>
    );
}
