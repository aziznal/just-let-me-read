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
      {/* A Material 3 slider: a thick track and a slim upright handle. The ring in the dialog color
          cuts a gap between the handle and the track. */}
      <Slider.Control className="flex h-11 w-full touch-none items-center select-none">
        <Slider.Track className="h-4 w-full rounded-full bg-foreground/10">
          <Slider.Indicator className="rounded-full bg-accent" />
          <Slider.Thumb
            aria-label={label}
            className="h-11 w-1 rounded-full bg-accent ring-[6px] ring-raised outline-none focus-visible:w-1.5"
          />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}
