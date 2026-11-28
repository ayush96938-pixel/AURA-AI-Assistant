"use client";
import Image from "next/image";

interface AuraLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  showText?: boolean;
  tagline?: string;
}

export default function AuraLogo({
  size = "md",
  className = "",
  showText = true,
  tagline,
}: AuraLogoProps) {
  const sizeMap = {
    sm: { box: "w-8 h-8", img: 32, text: "text-lg", radius: "rounded-lg" },
    md: { box: "w-10 h-10", img: 40, text: "text-2xl", radius: "rounded-xl" },
    lg: { box: "w-16 h-16", img: 64, text: "text-4xl", radius: "rounded-2xl" },
    xl: { box: "w-24 h-24", img: 96, text: "text-5xl", radius: "rounded-3xl" },
  };

  const current = sizeMap[size];

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div
        className={`${current.box} ${current.radius} relative overflow-hidden ring-2 ring-blue-500/40 shadow-lg shadow-orange-500/20 bg-slate-900 flex-shrink-0 flex items-center justify-center`}
      >
        <Image
          src="/logo.jpg"
          alt="AURA Meme Mascot"
          width={current.img}
          height={current.img}
          className="w-full h-full object-cover object-center"
          priority
        />
      </div>
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className={`${current.text} font-black tracking-tight gradient-text`}>
              AURA
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-gradient-to-r from-orange-500/20 to-red-500/20 text-orange-400 border border-orange-500/30">
              +10,000 aura
            </span>
          </div>
          {tagline && (
            <span className="text-xs text-gray-400 -mt-0.5">{tagline}</span>
          )}
        </div>
      )}
    </div>
  );
}
