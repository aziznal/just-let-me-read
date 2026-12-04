import type { ButtonHTMLAttributes } from "react";

import { constants_button } from "./constants.ts";

const variantClasses = {
  primary: constants_button.PRIMARY,
  accent: constants_button.ACCENT,
  danger: constants_button.DANGER,
  outline: constants_button.TONAL,
  text: constants_button.TEXT,
};

const sizeClasses = {
  sm: constants_button.SM,
  md: constants_button.MD,
  lg: constants_button.LG,
};

type JlmrButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variantClasses;
  size?: keyof typeof sizeClasses;
  /** Draws the button as selected, such as the chosen pan mode. */
  selected?: boolean;
};

export function JlmrButton({
  variant = "outline",
  size = "md",
  selected = false,
  className = "",
  type = "button",
  ...props
}: JlmrButtonProps) {
  const selectedClasses = selected ? "bg-accent text-accent-fg hover:bg-accent" : "";
  return (
    <button
      type={type}
      className={`${constants_button.SHAPE} ${variantClasses[variant]} ${sizeClasses[size]} ${selectedClasses} ${className}`}
      {...props}
    />
  );
}
