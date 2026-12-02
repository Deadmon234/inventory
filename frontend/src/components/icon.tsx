import type { ReactNode } from "react";

export type IconName =
  | "grid"
  | "box"
  | "assignment"
  | "warning"
  | "tools"
  | "users"
  | "settings"
  | "search"
  | "calendar"
  | "arrow"
  | "clock"
  | "pin"
  | "plus"
  | "filter"
  | "download"
  | "chevron"
  | "bell"
  | "chart";

export function Icon({
  name,
  size = 18,
}: {
  name: IconName;
  size?: number;
}) {
  const paths: Record<IconName, ReactNode> = {
    grid: (
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </>
    ),
    box: (
      <>
        <path d="m12 3 8.5 4.5v9L12 21l-8.5-4.5v-9L12 3Z" />
        <path d="m3.8 7.7 8.2 4.5 8.2-4.5M12 12.2V21" />
      </>
    ),
    assignment: (
      <>
        <path d="M8 5H5.5A1.5 1.5 0 0 0 4 6.5v13A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V6.5A1.5 1.5 0 0 0 18.5 5H16" />
        <rect x="8" y="3" width="8" height="4" rx="1.5" />
        <path d="m8 13 2.2 2.2L16.5 9" />
      </>
    ),
    warning: (
      <>
        <path d="M10.3 4.8 2.9 18a2 2 0 0 0 1.8 3h14.6a2 2 0 0 0 1.8-3L13.7 4.8a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4.5m0 3h.01" />
      </>
    ),
    tools: (
      <path d="M14.7 6.3a5 5 0 0 0-6.4 6.4l-5.1 5.1a2.1 2.1 0 0 0 3 3l5.1-5.1a5 5 0 0 0 6.4-6.4l-3.1 3.1-3-3 3.1-3.1Z" />
    ),
    users: (
      <>
        <path d="M16 20v-1.5a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4V20" />
        <circle cx="9.5" cy="7" r="4" />
        <path d="M17 11a4 4 0 0 0 0-8m4 17v-1.5a4 4 0 0 0-3-3.9" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.3 1-1.4 2.4-1.6-.6a7.9 7.9 0 0 1-1.8 1l-.3 1.7h-2.8l-.3-1.7a7.9 7.9 0 0 1-1.8-1l-1.6.6-1.4-2.4 1.3-1a7.1 7.1 0 0 1 0-2l-1.3-1 1.4-2.4 1.6.6a7.9 7.9 0 0 1 1.8-1l.3-1.7h2.8l.3 1.7a7.9 7.9 0 0 1 1.8 1l1.6-.6 1.4 2.4-1.3 1a7.1 7.1 0 0 1 0 2Z" />
      </>
    ),
    search: (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 4.5 4.5" />
      </>
    ),
    calendar: (
      <>
        <rect x="3.5" y="5" width="17" height="16" rx="2" />
        <path d="M7.5 3v4m9-4v4M3.5 9.5h17" />
      </>
    ),
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </>
    ),
    pin: (
      <>
        <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
        <circle cx="12" cy="10" r="2.2" />
      </>
    ),
    plus: <path d="M12 5v14m-7-7h14" />,
    filter: (
      <>
        <path d="M4 7h16M7 12h10m-7 5h4" />
        <circle cx="8" cy="7" r="1.5" fill="currentColor" stroke="none" />
        <circle cx="15" cy="12" r="1.5" fill="currentColor" stroke="none" />
        <circle cx="11" cy="17" r="1.5" fill="currentColor" stroke="none" />
      </>
    ),
    download: (
      <>
        <path d="M12 3v12m-5-5 5 5 5-5" />
        <path d="M5 17v3h14v-3" />
      </>
    ),
    chevron: <path d="m7 10 5 5 5-5" />,
    bell: (
      <>
        <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5L19.5 19h-15L6 16.5Z" />
        <path d="M10 19a2 2 0 0 0 4 0" />
      </>
    ),
    chart: (
      <>
        <path d="M4 19V5" />
        <path d="M4 19h16" />
        <path d="M8 15V9m4 6V7m4 8v-4" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
