"use client";

import { useEffect, useRef, useState } from "react";

import { cartoon, cartoonScene, cartoonStill } from "@/lib/links";

/** A cartoon of the site's owner, from their own site, standing in a rosette like the portrait on a banknote. */
export function Portrait({ clip }: { clip: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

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
    if (v?.paused) v.play().catch(() => {});
    else v?.pause();
  };

  return (
    <div className="portrait">
      <span className="portrait-scene" aria-hidden="true" style={{ backgroundImage: `url(${cartoonScene})` }} />
      <span className="portrait-ring" aria-hidden="true" />
      <video
        ref={video}
        poster={cartoonStill(clip)}
        width={690}
        height={768}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button type="button" onClick={toggle} aria-label={playing ? "עצירת ההנפשה" : "הפעלת ההנפשה"}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d={playing ? "M2 1h3v10H2zM7 1h3v10H7z" : "M2 1l9 5-9 5z"} />
        </svg>
      </button>
    </div>
  );
}
