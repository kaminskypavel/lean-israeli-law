"use client";

import { useEffect, useRef } from "react";

import { cartoon, cartoonStill } from "@/lib/links";

/** A cartoon of the site's owner, from their own site, standing in a rosette like the portrait on a banknote. */
export function Portrait({ clip, label, scene }: { clip: "geek" | "reader"; label: string; scene?: string }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    // WebKit plays VP9 without its transparency, so Safari and iPhones get the HEVC copy
    v.src = cartoon(clip, navigator.vendor.startsWith("Apple") ? "hevca.mov" : "vp9a.webm");
    // refused on a phone saving battery: the still stays
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) v.play().catch(() => {});
  }, [clip]);

  const toggle = () => {
    const v = video.current;
    if (!v?.src) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <button type="button" className="portrait" onClick={toggle} aria-label={`${label}. לחיצה עוצרת או מפעילה את ההנפשה`}>
      <span className="portrait-ring" aria-hidden="true" />
      <span className="portrait-scene" aria-hidden="true" style={scene ? { backgroundImage: `url(${scene})` } : undefined} />
      <video ref={video} poster={cartoonStill(clip)} width={690} height={768} muted loop playsInline preload="none" aria-hidden="true" />
    </button>
  );
}
