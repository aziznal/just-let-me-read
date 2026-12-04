import { iconSizePx, type JlmrIcon } from "./type.ts";

/** A page inside the screen: zoom back to the page column, centered. Drawn on lucide's 24 px grid and 2 px stroke, so it sits with the other icons. */
export const JlmrIconCenter: JlmrIcon = ({ size = "body" }) => {
  const px = iconSizePx[size];
  return (
    <svg width={px} height={px} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <rect x="9" y="7" width="6" height="10" rx="1" />
    </svg>
  );
};
