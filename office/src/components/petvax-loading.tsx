"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import animations from "@/lib/animations.json";

export function PetVaxLoading({ label, large = false }: { label: string; large?: boolean }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const still = () => setSrc("/visit.svg");
    // Short actions need only the label. Stop motion even when a request stalls.
    const start = window.setTimeout(() => {
      setSrc(motion.matches ? "/visit.svg" : animations.main);
      motion.addEventListener("change", still);
    }, 300);
    const stop = window.setTimeout(still, 4500);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(stop);
      motion.removeEventListener("change", still);
    };
  }, []);

  return (
    <span role="status" className={large ? "flex flex-col items-center gap-3 py-12" : "inline-flex items-center justify-center gap-2"}>
      <span className={large ? "h-[90px] w-40" : "h-[18px] w-8 shrink-0"}>
        {src && <Image unoptimized alt="" width={160} height={90} className="h-full w-full rounded" referrerPolicy="no-referrer"
          src={src} onError={() => setSrc(src === animations.main ? "/visit.svg" : undefined)} />}
      </span>
      {label}
    </span>
  );
}
