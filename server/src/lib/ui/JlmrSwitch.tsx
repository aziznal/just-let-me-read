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
    // A Material 3 switch: a 52 by 32 px track. The handle is small while off and grows while on.
    <Switch.Root
      checked={checked}
      onCheckedChange={onChange}
      aria-label={label}
      className="flex h-8 w-13 shrink-0 cursor-pointer items-center rounded-full border-2 border-border-strong bg-foreground/6 transition-colors duration-fast outline-none focus-visible:ring-2 focus-visible:ring-accent data-checked:border-accent data-checked:bg-accent"
    >
      <Switch.Thumb className="ml-1.5 size-4 rounded-full bg-border-strong transition-[margin,width,height,background-color] duration-fast data-checked:ml-5.5 data-checked:size-6 data-checked:bg-accent-fg" />
    </Switch.Root>
  );
}
