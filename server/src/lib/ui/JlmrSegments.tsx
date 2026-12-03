import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { ReactNode } from "react";

/** Picks one of a few options, drawn side by side, on Base UI ToggleGroup. */
export function JlmrSegments<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: ReactNode; ariaLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}) {
  return (
    <ToggleGroup
      value={[value]}
      // A click on the chosen option sends an empty list. Ignoring it keeps one option chosen.
      onValueChange={(next: T[]) => next[0] !== undefined && onChange(next[0])}
      aria-label={label}
      className="flex max-w-full shrink-0 flex-wrap rounded-md bg-foreground/6 p-0.5"
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          aria-label={option.ariaLabel}
          className="flex h-7 cursor-pointer items-center gap-1.5 rounded-sm px-2.5 text-small text-muted hover:text-foreground data-pressed:bg-raised data-pressed:text-foreground data-pressed:shadow-sm"
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
