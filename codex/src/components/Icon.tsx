import type { ReactNode } from "react";

export type IconName =
  | "learn"
  | "practice"
  | "play"
  | "analyze"
  | "profile"
  | "arrow"
  | "back"
  | "check"
  | "close"
  | "clock"
  | "flame"
  | "target"
  | "spark"
  | "trophy"
  | "sun"
  | "moon"
  | "sound"
  | "vibrate"
  | "download"
  | "upload"
  | "rotate"
  | "undo"
  | "redo"
  | "settings"
  | "chevron"
  | "menu"
  | "bookmark"
  | "book"
  | "compass"
  | "trend"
  | "lock";

const paths: Record<IconName, ReactNode> = {
  learn: <><path d="M3.5 5.5A2.5 2.5 0 0 1 6 3h12a2.5 2.5 0 0 1 2.5 2.5V20H6a2.5 2.5 0 0 0-2.5 2z" /><path d="M3.5 18A2.5 2.5 0 0 1 6 15.5h14.5M8 7h8M8 10.5h6" /></>,
  practice: <><circle cx="11" cy="11" r="7.5" /><path d="m16.5 16.5 4 4M11 7.5v7M7.5 11h7" /></>,
  play: <><path d="M6 4.5h8l4 4v11H6z" /><path d="M14 4.5v4h4M10 12l4 2.5-4 2.5z" /></>,
  analyze: <><path d="M3 20.5h18M5.5 17l4.2-5 3.1 2 5.7-7" /><path d="M15.8 7H19v3.2" /></>,
  profile: <><circle cx="12" cy="8" r="3.5" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>,
  arrow: <><path d="M4 12h15M13 5l7 7-7 7" /></>,
  back: <><path d="M19 12H5M11 18l-6-6 6-6" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  flame: <><path d="M12 22c4.2 0 7-2.8 7-6.4 0-3.2-2.3-5-3.8-6.6-.4 2-1.5 3.1-2.4 3.8C12.4 9 10 5.8 8.1 3.5 8.3 7.9 5 10 5 15.1 5 19.1 7.8 22 12 22Z" /><path d="M12 22c-1.8 0-2.9-1.1-2.9-2.7 0-1.3.9-2.3 2.2-3.5.5 1.2 1.2 1.7 1.9 2.3.6 1.8 0 3.9-1.2 3.9Z" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
  spark: <><path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z" /></>,
  trophy: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 7H4v2a4 4 0 0 0 4 4M17 7h3v2a4 4 0 0 1-4 4" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M20.5 15.2A8.5 8.5 0 0 1 8.8 3.5 8.7 8.7 0 1 0 20.5 15.2Z" />,
  sound: <><path d="M4 10v4h4l5 4V6l-5 4z" /><path d="M16 9a5 5 0 0 1 0 6M18.5 6.5a9 9 0 0 1 0 11" /></>,
  vibrate: <><path d="M8 4h8v16H8zM4 8v8M1.5 10v4M20 8v8m2.5-6v4" /></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 20h16" /></>,
  upload: <><path d="M12 16V4m-5 5 5-5 5 5M4 20h16" /></>,
  rotate: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.8 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.2-3" /></>,
  undo: <><path d="M9 14 4 9l5-5" /><path d="M4 9h9a7 7 0 0 1 0 14h-2" /></>,
  redo: <><path d="m15 14 5-5-5-5" /><path d="M20 9h-9a7 7 0 0 0 0 14h2" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.4.8l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.4-.8l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.6l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.4-.8l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.4.8l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 1.6Z" transform="translate(-2 -2)" /></>,
  chevron: <path d="m8 10 4 4 4-4" />,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  bookmark: <path d="M6 4h12v17l-6-4-6 4z" />,
  book: <><path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z" /><path d="M4 5v16M8 6h8M8 10h8" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z" /></>,
  trend: <><path d="M3 18 9 12l4 4 8-9" /><path d="M15 7h6v6" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 1 1 8 0v3" /></>,
};

export function Icon({ name, size = 20, strokeWidth = 1.8 }: { name: IconName; size?: number; strokeWidth?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}