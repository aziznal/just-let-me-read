import { Switch } from "@base-ui/react/switch";

/** An on/off switch on Base UI Switch. */
export function JlmrSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
}) {
  return (
    <Switch.Root
      checked={checked}
      onCheckedChange={onChange}
      aria-label={label}
      className="relative flex h-6 w-10 shrink-0 cursor-pointer rounded-full bg-border-strong p-0.5 transition-colors duration-fast data-checked:bg-accent"
    >
      <Switch.Thumb className="size-5 rounded-full bg-raised shadow-sm transition-transform duration-fast data-checked:translate-x-4" />
    </Switch.Root>
  );
}
