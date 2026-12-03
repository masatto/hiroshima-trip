/** 線のアイコン（1.6px・角丸）。装飾なので aria-hidden */
type P = { className?: string };
const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  viewBox: "0 0 24 24",
};

export const IconTrip = ({ className = "h-6 w-6" }: P) => (
  <svg {...base} className={className}>
    <rect x="4" y="5" width="16" height="15" rx="3" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </svg>
);
export const IconMap = ({ className = "h-6 w-6" }: P) => (
  <svg {...base} className={className}>
    <path d="M9 5 4 7v12l5-2 6 2 5-2V5l-5 2-6-2Z" />
    <path d="M9 5v12M15 7v12" />
  </svg>
);
export const IconGuide = ({ className = "h-6 w-6" }: P) => (
  <svg {...base} className={className}>
    <path d="M5 4.5h9.5A4.5 4.5 0 0 1 19 9v10.5H9.5A4.5 4.5 0 0 1 5 15V4.5Z" />
    <path d="M9 9h6M9 13h4" />
  </svg>
);
export const IconStay = ({ className = "h-6 w-6" }: P) => (
  <svg {...base} className={className}>
    <path d="M3 19V9.5L12 4l9 5.5V19" />
    <path d="M7 19v-5h10v5M3 19h18" />
  </svg>
);
export const IconHomeTab = ({ className = "h-6 w-6" }: P) => (
  <svg {...base} className={className}>
    <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
  </svg>
);
export const IconPlus = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconMinus = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M5 12h14" />
  </svg>
);
/** 全体表示（四隅） */
export const IconFit = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4" />
  </svg>
);
export const IconRoute = ({ className = "h-4 w-4" }: P) => (
  <svg {...base} className={className}>
    <circle cx="6" cy="18" r="2" />
    <circle cx="18" cy="6" r="2" />
    <path d="M8 18h7.5a3.5 3.5 0 0 0 0-7h-7a3.5 3.5 0 0 1 0-7H16" />
  </svg>
);
export const IconArrow = ({ className = "h-4 w-4" }: P) => (
  <svg {...base} className={className}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
export const IconExternal = ({ className = "h-3.5 w-3.5" }: P) => (
  <svg {...base} className={className}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
);
export const IconTram = ({ className = "h-3.5 w-3.5" }: P) => (
  <svg {...base} className={className}>
    <rect x="6" y="5" width="12" height="12" rx="3" />
    <path d="M6 11h12M9 20l1.5-3M15 20l-1.5-3M10 2h4" />
  </svg>
);
export const IconWalk = ({ className = "h-3.5 w-3.5" }: P) => (
  <svg {...base} className={className}>
    <circle cx="13" cy="4.5" r="1.6" />
    <path d="m9 21 2.5-6.5L14 17v4M11.5 14.5 12.5 9l-3 1.5L8 13M12.5 9l2.5 2.5 2.5.5" />
  </svg>
);
export const IconFerry = ({ className = "h-3.5 w-3.5" }: P) => (
  <svg {...base} className={className}>
    <path d="M3 17c1.5 1.2 3 1.2 4.5 0s3-1.2 4.5 0 3 1.2 4.5 0 3-1.2 4.5 0" />
    <path d="M5 14.5 4 11h16l-1.5 3.5M8 11V7h7l2 4" />
  </svg>
);
export const IconTrain = IconTram;
export const IconTaxi = ({ className = "h-3.5 w-3.5" }: P) => (
  <svg {...base} className={className}>
    <path d="M5 16v-4l2-5h10l2 5v4M5 16h14M5 16v2M19 16v2M10 4h4" />
    <circle cx="8" cy="13.5" r=".6" />
    <circle cx="16" cy="13.5" r=".6" />
  </svg>
);
export const IconClose = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const IconTide = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M3 15c2 0 2-1.5 4.5-1.5S10 15 12 15s2-1.5 4.5-1.5S19 15 21 15" />
    <path d="M3 19c2 0 2-1.5 4.5-1.5S10 19 12 19s2-1.5 4.5-1.5S19 19 21 19" />
    <path d="M7 4h10M8 6.5h8M9.5 6.5V12M14.5 6.5V12" />
  </svg>
);
export const IconLocate = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="3.5" />
    <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
    <circle cx="12" cy="12" r="7" />
  </svg>
);
export const IconSearch = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <circle cx="11" cy="11" r="6" />
    <path d="m20 20-4.5-4.5" />
  </svg>
);
export const IconHome = ({ className = "h-5 w-5" }: P) => (
  <svg {...base} className={className}>
    <path d="M4 11.5 12 5l8 6.5V20H4v-8.5Z" />
    <path d="M10 20v-5h4v5" />
  </svg>
);
export const IconClock = ({ className = "h-4 w-4" }: P) => (
  <svg {...base} className={className}>
    <circle cx="12" cy="12" r="8" />
    <path d="M12 8v4.5l3 2" />
  </svg>
);
export const IconOffline = ({ className = "h-4 w-4" }: P) => (
  <svg {...base} className={className}>
    <path d="M2.5 8.5a14 14 0 0 1 6-3.2M21.5 8.5a14 14 0 0 0-8.6-3.9M5.5 12a9.5 9.5 0 0 1 3.3-2M18.5 12a9.5 9.5 0 0 0-3-1.8M9 15.5a4.5 4.5 0 0 1 6 0" />
    <path d="M3 3l18 18" />
    <circle cx="12" cy="19" r=".6" />
  </svg>
);
export const IconSunset = ({ className = "h-4 w-4" }: P) => (
  <svg {...base} className={className}>
    <path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 6v3M5.6 10.6l1.6 1.6M18.4 10.6l-1.6 1.6" />
  </svg>
);

/** 天気（WMO コードの種類ごと） */
export function IconSky({ sky, className = "h-6 w-6" }: { sky: import("@/lib/weather").Sky; className?: string }) {
  const sun = (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
    </>
  );
  const cloud = <path d="M7.5 18.5h9a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.3A2.9 2.9 0 0 0 7.5 18.5Z" />;
  return (
    <svg {...base} className={className}>
      {sky === "clear" && sun}
      {sky === "partly" && (
        <>
          <path d="M8 3.5v1.5M3.5 8H5M4.8 4.8l1 1M11.2 4.8l-1 1" />
          <path d="M5.6 10.4A3 3 0 0 1 10.6 6.6" />
          {cloud}
        </>
      )}
      {(sky === "cloudy" || sky === "fog") && cloud}
      {sky === "fog" && <path d="M5 21h14" />}
      {(sky === "drizzle" || sky === "rain" || sky === "thunder" || sky === "snow") && (
        <path d="M7.5 15.5h9a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.3A2.9 2.9 0 0 0 7.5 15.5Z" />
      )}
      {sky === "drizzle" && <path d="M9 19v.5M13 19v.5M17 19v.5" />}
      {sky === "rain" && <path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5" />}
      {sky === "snow" && <path d="M9 19.5h.01M13 19.5h.01M17 19.5h.01M11 21.5h.01M15 21.5h.01" />}
      {sky === "thunder" && <path d="m12.5 16.5-2 3h3l-2 3" />}
    </svg>
  );
}
