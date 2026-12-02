import type { ButtonHTMLAttributes } from "react";

const variantClasses = {
  /** The main action of a screen. */
  primary: "bg-primary text-primary-fg hover:opacity-90",
  /** A secondary action, drawn as an outline. */
  outline: "border border-border-strong text-foreground hover:bg-surface",
  /** An action that reads as a link, such as a header action. */
  text: "text-foreground hover:underline",
};

const sizeClasses = {
  sm: "h-control-sm px-3 text-small",
  md: "h-control-md px-4 text-body",
  lg: "h-control-lg px-4 text-body",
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
  const selectedClasses = selected ? "bg-primary text-primary-fg hover:bg-primary" : "";
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-sm whitespace-nowrap transition-colors duration-fast disabled:cursor-default disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${selectedClasses} ${className}`}
      {...props}
    />
  );
}
