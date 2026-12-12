"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { isPaused, nextPet, petArt } from "@/lib/pet-art";

export function PetVaxLoading({ label, large = false }: { label: string; large?: boolean }) {
  const [art, setArt] = useState<{ src: string; still: string }>();
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
    const freeze = () => setArt(current => current && { ...current, src: current.still });
    // Fast requests neither fetch artwork nor advance the rotation.
    const start = window.setTimeout(() => {
      const { animation, still } = petArt(nextPet());
      const stationary = motion.matches || connection?.saveData || document.hidden || isPaused();
      setArt({ src: stationary ? still : animation, still });
      motion.addEventListener("change", freeze);
      document.addEventListener("visibilitychange", freeze);
      connection?.addEventListener?.("change", freeze);
    }, 300);
    const stop = window.setTimeout(freeze, 4500);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(stop);
      motion.removeEventListener("change", freeze);
      document.removeEventListener("visibilitychange", freeze);
      connection?.removeEventListener?.("change", freeze);
    };
  }, []);

  return (
    <span role="status" className={large ? "flex flex-col items-center gap-3 py-12" : "inline-flex items-center justify-center gap-2"}>
      <span aria-hidden="true" className={large ? "h-[120px] w-40" : "h-6 w-8 shrink-0"}>
        {art && <Image key={art.src} unoptimized alt="" width={160} height={120} className="h-full w-full rounded object-contain" referrerPolicy="no-referrer"
          src={art.src} onError={() => setArt(art.src === art.still ? undefined : { ...art, src: art.still })} />}
      </span>
      {label}
    </span>
  );
}
