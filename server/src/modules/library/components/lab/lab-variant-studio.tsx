// Design 6 of the library lab: the look studio. Controls on the left, a live preview of the library
// on the right, drawn at a real screen size and scaled to fit (card 11 LM3).
import { Slider } from "@base-ui/react/slider";
import { Switch } from "@base-ui/react/switch";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

import { JlmrIconChevronLeft } from "#/lib/design-tokens/icons/JlmrIconChevronLeft.tsx";
import { JlmrIconMonitor } from "#/lib/design-tokens/icons/JlmrIconMonitor.tsx";
import { JlmrIconPalette } from "#/lib/design-tokens/icons/JlmrIconPalette.tsx";
import { JlmrIconPencil } from "#/lib/design-tokens/icons/JlmrIconPencil.tsx";
import { JlmrIconPhone } from "#/lib/design-tokens/icons/JlmrIconPhone.tsx";
import { JlmrIconReset } from "#/lib/design-tokens/icons/JlmrIconReset.tsx";
import { JlmrIconTablet } from "#/lib/design-tokens/icons/JlmrIconTablet.tsx";

import { AppBar, type VariantProps } from "./lab-chrome.tsx";
import { DEFAULT_LOOK, type CoverLook, LookContext, LabCover } from "./lab-parts.tsx";
import { BookshelfView } from "./lab-variant-bookshelf.tsx";

type Device = "screen" | "tablet" | "phone";

function deviceSize(device: Device): { width: number; height: number } {
  if (device === "tablet") return { width: 1280, height: 800 };
  if (device === "phone") return { width: 412, height: 915 };
  return { width: window.screen.width, height: window.screen.height - 120 };
}

export function LookStudio({ books, actions, look, setLook }: VariantProps & { look: CoverLook; setLook: (look: CoverLook) => void }) {
  const [device, setDevice] = useState<Device>("screen");
  const [view, setView] = useState<"shelf" | "covers">("shelf");
  const set = <K extends keyof CoverLook>(key: K, value: CoverLook[K]) => setLook({ ...look, [key]: value });
  const sample = books[0];

  return (
    <div className="grid h-[calc(100vh-32px)] grid-cols-1 lg:grid-cols-[340px_1fr]">
      <aside className="flex min-h-0 flex-col border-r border-(--lab-ink)/10 bg-(--lab-panel)">
        <header className="flex h-14 items-center gap-2 border-b border-(--lab-ink)/10 px-4">
          <Link to="/lab/library" search={(previous) => ({ samples: previous.samples ?? true, v: 5 })} className="grid size-control-sm place-items-center rounded-sm hover:bg-(--lab-ink)/8" aria-label="Back">
            <JlmrIconChevronLeft size="small" />
          </Link>
          <span className="text-(--lab-accent)">
            <JlmrIconPalette />
          </span>
          <h1 className="flex-1 font-serif text-heading3">Look</h1>
          <button type="button" onClick={() => setLook(DEFAULT_LOOK)} className="flex items-center gap-1 rounded-sm px-2 py-1 text-small text-muted hover:bg-(--lab-ink)/8">
            <JlmrIconReset size="small" /> Reset
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
          {sample !== undefined && (
            <div className="flex justify-center gap-3 rounded-lg bg-(--lab-canvas) py-4">
              {books.slice(0, 3).map((book) => (
                <div key={book.key} className="w-20">
                  <LabCover book={book} />
                </div>
              ))}
            </div>
          )}

          <Group title="Cover">
            <Segmented
              label="Style"
              value={look.style}
              onChange={(value) => set("style", value)}
              options={[
                ["cloth", "Cloth"],
                ["band", "Band"],
                ["minimal", "Minimal"],
                ["frame", "Frame"],
              ]}
            />
            <Segmented
              label="Title"
              value={look.titlePosition}
              onChange={(value) => set("titlePosition", value)}
              options={[
                ["top", "Top"],
                ["center", "Center"],
                ["bottom", "Bottom"],
              ]}
            />
            <Segmented
              label="Typeface"
              value={look.font}
              onChange={(value) => set("font", value)}
              options={[
                ["serif", <span key="serif" className="font-serif">Serif</span>],
                ["sans", <span key="sans" className="font-sans">Sans</span>],
                ["mono", <span key="mono" className="font-mono">Mono</span>],
              ]}
            />
            <Segmented
              label="Colors"
              value={look.palette}
              onChange={(value) => set("palette", value)}
              options={[
                ["varied", <Swatches key="varied" colors={["oklch(0.42 0.09 30)", "oklch(0.88 0.04 200)", "oklch(0.42 0.09 280)"]} label="Varied" />],
                ["deep", <Swatches key="deep" colors={["oklch(0.38 0.1 20)", "oklch(0.38 0.1 150)", "oklch(0.38 0.1 260)"]} label="Deep" />],
                ["pastel", <Swatches key="pastel" colors={["oklch(0.86 0.06 20)", "oklch(0.86 0.06 150)", "oklch(0.86 0.06 260)"]} label="Pastel" />],
                ["mono", <Swatches key="mono" colors={["oklch(0.26 0.01 0)", "oklch(0.38 0.01 0)", "oklch(0.88 0.01 0)"]} label="Mono" />],
              ]}
            />
            <Range label="Corners" value={look.radius} min={0} max={12} step={1} format={(value) => `${value} px`} onChange={(value) => set("radius", value)} />
          </Group>

          <Group title="Shelf">
            <Range label="Book size" value={look.bookScale} min={0.7} max={1.4} step={0.05} format={(value) => `${Math.round(value * 100)}%`} onChange={(value) => set("bookScale", value)} />
            <Segmented
              label="Thickness"
              value={look.spineWidth}
              onChange={(value) => set("spineWidth", value)}
              options={[
                ["pages", "By pages"],
                ["even", "Even"],
              ]}
            />
            <Segmented
              label="Spine text"
              value={look.spineTitle}
              onChange={(value) => set("spineTitle", value)}
              options={[
                ["down", "Top → bottom"],
                ["up", "Bottom → top"],
              ]}
            />
            <label className="flex items-center justify-between text-small">
              <span>Ribbon on books in progress</span>
              <Switch.Root
                checked={look.showRibbon}
                onCheckedChange={(checked) => set("showRibbon", checked)}
                className="relative flex h-6 w-10 cursor-pointer rounded-full bg-(--lab-ink)/20 p-0.5 transition-colors data-checked:bg-(--lab-accent)"
              >
                <Switch.Thumb className="size-5 rounded-full bg-white shadow transition-transform data-checked:translate-x-4" />
              </Switch.Root>
            </label>
          </Group>

          <p className="flex items-start gap-2 rounded-md bg-(--lab-accent-soft) p-3 text-small">
            <JlmrIconPencil size="small" />
            Click any book in the preview to change its title or color.
          </p>
        </div>
      </aside>

      <section className="flex min-h-0 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleGroup value={[device]} onValueChange={(value) => value[0] !== undefined && setDevice(value[0] as Device)} className="flex rounded-md bg-(--lab-ink)/6 p-0.5">
            {(
              [
                ["screen", <JlmrIconMonitor key="s" size="small" />, "This screen"],
                ["tablet", <JlmrIconTablet key="t" size="small" />, "Tablet"],
                ["phone", <JlmrIconPhone key="p" size="small" />, "Phone"],
              ] as const
            ).map(([value, icon, label]) => (
              <Toggle key={value} value={value} className={SEGMENT}>
                {icon} {label}
              </Toggle>
            ))}
          </ToggleGroup>
          <ToggleGroup value={[view]} onValueChange={(value) => value[0] !== undefined && setView(value[0] as "shelf" | "covers")} className="flex rounded-md bg-(--lab-ink)/6 p-0.5">
            <Toggle value="shelf" className={SEGMENT}>
              Shelf
            </Toggle>
            <Toggle value="covers" className={SEGMENT}>
              Covers
            </Toggle>
          </ToggleGroup>
          <span className="ml-auto text-small text-muted tabular-nums">
            {deviceSize(device).width} × {deviceSize(device).height}
          </span>
        </div>
        <ScaledScreen size={deviceSize(device)}>
          <LookContext.Provider value={look}>
            <AppBar />
            <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
              <BookshelfView books={books} actions={actions} expanded={view === "covers"} onPick={actions.onEdit} />
            </div>
          </LookContext.Provider>
        </ScaledScreen>
      </section>
    </div>
  );
}

/** Lays the content out at a real screen size, then scales the result down to fit the pane. */
function ScaledScreen({ size, children }: { size: { width: number; height: number }; children: ReactNode }) {
  const pane = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const element = pane.current;
    if (element === null) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return;
      setScale(Math.min(entry.contentRect.width / size.width, entry.contentRect.height / size.height, 1));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [size.width, size.height]);

  return (
    <div ref={pane} className="flex min-h-0 flex-1 items-start justify-center">
      <div
        className="overflow-hidden rounded-lg ring-8 ring-(--lab-ink)/85 shadow-2xl"
        style={{ width: size.width * scale, height: size.height * scale }}
      >
        <div
          className="overflow-y-auto bg-(--lab-canvas)"
          style={{ width: size.width, height: size.height, transform: `scale(${scale})`, transformOrigin: "top left" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

const SEGMENT =
  "flex h-control-sm flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-2.5 text-small whitespace-nowrap text-muted hover:text-(--lab-ink) data-pressed:bg-(--lab-panel) data-pressed:text-(--lab-ink) data-pressed:shadow-sm";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-small font-semibold tracking-wide text-muted uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Segmented<V extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: V;
  onChange: (value: V) => void;
  options: [V, ReactNode][];
}) {
  return (
    <div className="flex flex-col gap-1.5 text-small">
      <span>{label}</span>
      <ToggleGroup value={[value]} onValueChange={(next) => next[0] !== undefined && onChange(next[0] as V)} className="flex rounded-md bg-(--lab-ink)/6 p-0.5">
        {options.map(([option, content]) => (
          <Toggle key={option} value={option} className={SEGMENT}>
            {content}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}

function Swatches({ colors, label }: { colors: string[]; label: string }) {
  return (
    <span className="flex flex-col items-center gap-0.5" title={label}>
      <span className="flex">
        {colors.map((color) => (
          <span key={color} className="-ml-1 size-3 rounded-full ring-1 ring-(--lab-panel) first:ml-0" style={{ background: color }} />
        ))}
      </span>
    </span>
  );
}

function Range({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
}) {
  return (
    <Slider.Root value={value} min={min} max={max} step={step} onValueChange={(next) => onChange(next as number)} className="flex flex-col gap-2 text-small">
      <div className="flex justify-between">
        <span>{label}</span>
        <span className="text-muted tabular-nums">{format(value)}</span>
      </div>
      <Slider.Control className="flex h-5 cursor-pointer items-center">
        <Slider.Track className="h-1 w-full rounded-full bg-(--lab-ink)/12">
          <Slider.Indicator className="rounded-full bg-(--lab-accent)" />
          <Slider.Thumb className="size-4 rounded-full bg-white shadow ring-2 ring-(--lab-accent) outline-none focus-visible:ring-4" />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  );
}

