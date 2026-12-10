import type { SVGProps } from 'react';

/** Hand-drawn 20px stroke icons: the handful the interface needs, no icon library. */
const PATHS = {
  sun: 'M10 3v1.5M10 15.5V17M3 10h1.5M15.5 10H17M5.05 5.05l1.06 1.06M13.89 13.89l1.06 1.06M5.05 14.95l1.06-1.06M13.89 6.11l1.06-1.06M13 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  moon: 'M16 11.5A6.5 6.5 0 0 1 8.5 4a6.5 6.5 0 1 0 7.5 7.5Z',
  download: 'M10 3.5v9M6 9l4 4 4-4M4 16h12',
  up: 'M10 15V5M5.5 9.5 10 5l4.5 4.5',
  down: 'M10 5v10M5.5 10.5 10 15l4.5-4.5',
  flat: 'M4.5 10h11',
  back: 'M8.5 5.5 4 10l4.5 4.5M4.5 10H16',
  table: 'M3.5 4.5h13v11h-13zM3.5 8.5h13M3.5 12h13M8 8.5v7',
  chart: 'M3.5 15.5 8 10l3 3 5.5-7',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, ...props }: { readonly name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
