import { Slider } from "@base-ui/react/slider";

/** Picks a number in a range, on Base UI Slider. */
export function JlmrSlider({
  value,
  onChange,
  min,
  max,
  step,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  label: string;
}) {
  return (
    <Slider.Root value={value} onValueChange={onChange} min={min} max={max} step={step} className="w-full">
      <Slider.Control className="flex h-6 w-full touch-none items-center select-none">
        <Slider.Track className="h-1 w-full rounded-full bg-border">
          <Slider.Indicator className="rounded-full bg-accent" />
          <Slider.Thumb
            aria-label={label}
            className="size-4 rounded-full border border-border-strong bg-raised shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
          />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}
