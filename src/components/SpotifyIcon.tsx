import type { SVGProps } from "react";

const SpotifyIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false" {...props}>
    <path d="M5 8.8c4.7-1.4 10.3-.9 14.2 1.5" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    <path d="M6 12c3.9-1.1 8.6-.6 11.7 1.3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
    <path d="M7 15.1c3.1-.8 6.5-.4 9.1 1.2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
  </svg>
);

export default SpotifyIcon;
