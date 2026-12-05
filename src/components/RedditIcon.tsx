import type { SVGProps } from "react";

const RedditIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...props}>
    <path d="m13.2 5.5.82-3.06 2.2.48" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.35" />
    <circle cx="16.35" cy="2.45" r="1.15" fill="currentColor" />
    <circle cx="12" cy="12.75" r="7.15" fill="currentColor" />
    <circle cx="4.85" cy="12.75" r="1.35" fill="currentColor" />
    <circle cx="19.15" cy="12.75" r="1.35" fill="currentColor" />
    <circle cx="9.4" cy="12.25" r=".7" fill="#FF4500" />
    <circle cx="14.6" cy="12.25" r=".7" fill="#FF4500" />
    <path d="M9.4 15.1c1.4 1.2 3.8 1.2 5.2 0" fill="none" stroke="#FF4500" strokeLinecap="round" strokeWidth="1.1" />
  </svg>
);

export default RedditIcon;
