"use client";

import { useEffect } from "react";

const NS = "http://www.w3.org/2000/svg";

/** Red and green say how far each point of the glass looks sideways and down. */
function lensMap(w: number, h: number, r: number, rim: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const image = context.createImageData(w, h);
  const d = image.data;
  for (let j = 0, k = 0; j < h; j++) {
    for (let i = 0; i < w; i++, k += 4) {
      const px = i + 0.5 - w / 2;
      const py = j + 0.5 - h / 2;
      const qx = Math.abs(px) - w / 2 + r;
      const qy = Math.abs(py) - h / 2 + r;
      let nx = 0;
      let ny = 0;
      let distance: number;
      if (qx > 0 && qy > 0) {
        const l = Math.hypot(qx, qy);
        distance = r - l;
        nx = qx / l;
        ny = qy / l;
      } else if (qx > qy) {
        distance = r - qx;
        nx = 1;
      } else {
        distance = r - qy;
        ny = 1;
      }
      const t = Math.max(0, Math.min(1, 1 - distance / rim));
      const bend = 1 - Math.sqrt(1 - t * t); // a round edge
      d[k] = 127.5 - (px < 0 ? -nx : nx) * bend * 127;
      d[k + 1] = 127.5 - (py < 0 ? -ny : ny) * bend * 127;
      d[k + 2] = 128;
      d[k + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

/**
 * Mensola's lens: bends the page behind the rim of every [data-lens] element.
 * Only Chromium can do this with a backdrop; elsewhere the CSS blur stays.
 */
export default function GlassLens() {
  // The light on the rim follows the pointer (see .glass::before).
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const glass = (event.target as Element).closest?.<HTMLElement>(".glass");
      if (!glass) return;
      const rect = glass.getBoundingClientRect();
      glass.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      glass.style.setProperty("--my", `${event.clientY - rect.top}px`);
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => document.removeEventListener("pointermove", onMove);
  }, []);

  useEffect(() => {
    if (!("chrome" in window) || !CSS.supports("backdrop-filter", "url(#a)")) return;
    if (window.matchMedia("(prefers-reduced-transparency: reduce)").matches) return;

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.style.cssText = "position:absolute;width:0;height:0";
    document.body.append(svg);

    const filters = new Map<HTMLElement, { filter: SVGFilterElement; size: string }>();
    let count = 0;
    const bend = (el: HTMLElement) => {
      if (!el.isConnected) {
        observer.unobserve(el);
        filters.get(el)?.filter.remove();
        filters.delete(el);
        return;
      }
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      const size = `${w}x${h}`;
      if (!w || !h || filters.get(el)?.size === size) return;

      let filter = filters.get(el)?.filter;
      if (!filter) {
        filter = document.createElementNS(NS, "filter");
        filter.id = `lens-${++count}`;
        svg.append(filter);
      }
      filters.set(el, { filter, size });

      const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
      const attributes = { filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB", x: 0, y: 0, width: w, height: h };
      for (const [name, value] of Object.entries(attributes)) filter.setAttribute(name, String(value));
      filter.innerHTML =
        `<feImage href="${lensMap(w, h, r, Math.min(34, h / 2.2))}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>` +
        `<feDisplacementMap in="SourceGraphic" in2="m" scale="${Math.min(150, h * 1.3)}" xChannelSelector="R" yChannelSelector="G" result="d"/>` +
        `<feGaussianBlur in="d" stdDeviation="${h > 120 ? 5.5 : 3.2}" edgeMode="duplicate"/>`;
      el.style.backdropFilter = `url(#${filter.id}) saturate(1.6) brightness(var(--dim))`;
    };

    const observer = new ResizeObserver((entries) => entries.forEach((entry) => bend(entry.target as HTMLElement)));
    const findGlass = () => document.querySelectorAll<HTMLElement>("[data-lens]").forEach((el) => {
      if (!filters.has(el)) observer.observe(el);
    });
    findGlass();
    // Glass that turns up later, like the other tab of offers.
    const mutations = new MutationObserver(findGlass);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer.disconnect();
      filters.forEach((_, el) => { el.style.backdropFilter = ""; });
      svg.remove();
    };
  }, []);

  return null;
}
