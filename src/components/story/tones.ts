import type { Tone } from "@/data/trip";

/** 章・時間帯ごとの色。日ごとに空気が変わるように（1日目＝紙、追悼＝石、2日目＝海→夜、3日目＝余韻） */
export const TONES: Record<
  Tone,
  { bg: string; text: string; sub: string; line: string; chip: string; dark: boolean }
> = {
  home: {
    bg: "bg-paper",
    text: "text-night",
    sub: "text-graphite",
    line: "border-night/12",
    chip: "border-night/25",
    dark: false,
  },
  memorial: {
    bg: "bg-stone",
    text: "text-[#2f2b28]",
    sub: "text-[#5b5550]",
    line: "border-[#2f2b28]/12",
    chip: "border-[#2f2b28]/25",
    dark: false,
  },
  sea: {
    bg: "bg-sea",
    text: "text-[#14313a]",
    sub: "text-sea-ink",
    line: "border-sea-ink/15",
    chip: "border-sea-ink/30",
    dark: false,
  },
  night: {
    bg: "bg-navy",
    text: "text-[#f2ede4]",
    sub: "text-[#b9c1cf]",
    line: "border-white/12",
    chip: "border-white/30",
    dark: true,
  },
  linger: {
    bg: "bg-linger",
    text: "text-night",
    sub: "text-[#5e5650]",
    line: "border-night/12",
    chip: "border-night/25",
    dark: false,
  },
};
