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
