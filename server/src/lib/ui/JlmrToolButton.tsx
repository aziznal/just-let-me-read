import type { ReactNode } from "react";

import { constants_toolbar } from "./constants.ts";

type JlmrToolButtonProps = {
  /** A 20 px icon for a button with no label, a 16 px icon beside a label. */
  icon: ReactNode;
  /** The button's name. Screen readers read the name, and a hover shows the name as a tooltip. */
  label: string;
  /** Draws the label beside the icon. */
  showLabel?: boolean;
  /** Draws the button as on, such as a chosen mode. */
  pressed?: boolean;
  onClick: () => void;
};

/** A button in the toolbar style (`constants_toolbar`). Sits inside a group with `constants_toolbar.GROUP`. */
export function JlmrToolButton({ icon, label, showLabel = false, pressed, onClick }: JlmrToolButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={showLabel ? undefined : label}
      title={showLabel ? undefined : label}
      className={`${constants_toolbar.BUTTON} ${pressed === true ? constants_toolbar.PRESSED : ""}`}
    >
      {icon}
      {showLabel && <span>{label}</span>}
    </button>
  );
}
