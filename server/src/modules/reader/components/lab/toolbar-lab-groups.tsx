// Grouped, labelled tools for the second round of toolbar lab variants (card 07).
import { createContext, type ReactNode, useContext, useState } from "react";

import { JlmrIconChevronLeft } from "#/lib/design-tokens/icons/JlmrIconChevronLeft.tsx";
import { JlmrIconChevronRight } from "#/lib/design-tokens/icons/JlmrIconChevronRight.tsx";
import { JlmrIconCommand } from "#/lib/design-tokens/icons/JlmrIconCommand.tsx";
import { JlmrIconMinus } from "#/lib/design-tokens/icons/JlmrIconMinus.tsx";
import { JlmrIconPlus } from "#/lib/design-tokens/icons/JlmrIconPlus.tsx";
import { constants_readerZoom } from "#/modules/reader/constants.ts";

import type { ToolbarLabActions } from "./toolbar-lab.ts";
import { LabPageJump, useLabActionList } from "./toolbar-lab-parts.tsx";

/** The toolbar colors. The ink tone inverts the app's colors, so the toolbar stands apart from the pages in light and in dark. */
export const LabTones = {
  Ink: "ink",
} as const;

export type LabTone = (typeof LabTones)[keyof typeof LabTones];

export const constants_labTone: Record<
  LabTone,
  { bar: string; hover: string; pressed: string; divider: string; caption: string; field: string }
> = {
  ink: {
    bar: "bg-foreground text-background",
    hover: "hover:bg-background/12",
    pressed: "bg-background/18",
    divider: "bg-background/20",
    caption: "text-background/55",
    field: "bg-background/12 placeholder:text-background/70",
  },
};

const LabToneContext = createContext<LabTone>(LabTones.Ink);

export function LabToneProvider({ tone, children }: { tone: LabTone; children: ReactNode }) {
  return <LabToneContext value={tone}>{children}</LabToneContext>;
}

export function useLabTone() {
  return constants_labTone[useContext(LabToneContext)];
}

/**
 * A tool with its name in view. `stack` puts the name under the icon, `row` beside it, and `text`
 * shows the name alone.
 */
export function LabTool({
  icon,
  label,
  onClick,
  pressed,
  layout,
  hideLabelOnPhone = false,
}: {
  icon?: ReactNode;
  label: string;
  onClick: () => void;
  pressed?: boolean;
  layout: "stack" | "row" | "text";
  hideLabelOnPhone?: boolean;
}) {
  const tone = useLabTone();
  const shape = {
    stack: "min-w-12 flex-col gap-0.5 px-1.5 py-1 text-[0.6875rem] leading-tight",
    row: "h-8 gap-1.5 px-2 text-small",
    text: "h-7 px-2 text-small",
  }[layout];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={hideLabelOnPhone ? label : undefined}
      className={`flex shrink-0 cursor-pointer items-center justify-center rounded-md whitespace-nowrap ${shape} ${tone.hover} ${pressed === true ? tone.pressed : ""}`}
    >
      {layout !== "text" && icon}
      <span className={hideLabelOnPhone ? "hidden sm:inline" : ""}>{label}</span>
    </button>
  );
}

export function LabDivider() {
  return <span className={`mx-1 w-px shrink-0 self-stretch ${useLabTone().divider}`} />;
}

/** Previous page, the page field and next page. */
export function LabPageNav({ actions }: { actions: ToolbarLabActions }) {
  const tone = useLabTone();
  const button = `flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md ${tone.hover}`;
  return (
    <div className="flex items-center gap-0.5">
      <button type="button" aria-label="Previous page" className={button} onClick={() => actions.goToPage(Math.max(actions.currentPage - 1, 0))}>
        <JlmrIconChevronLeft size="small" />
      </button>
      <LabPageJump actions={actions} inputClassName={tone.field} className="text-small" />
      <button
        type="button"
        aria-label="Next page"
        className={button}
        onClick={() => actions.goToPage(Math.min(actions.currentPage + 1, actions.pageCount - 1))}
      >
        <JlmrIconChevronRight size="small" />
      </button>
    </div>
  );
}

/** Zoom out, the zoom, zoom in, then the three fits. */
export function LabZoomTools({ actions, layout }: { actions: ToolbarLabActions; layout: "stack" | "row" | "text" }) {
  const tone = useLabTone();
  const list = useLabActionList(actions);
  const fits = list.filter((action) => ["fit-width", "fit-margins", "center"].includes(action.id));
  const step = `flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md ${tone.hover}`;
  return (
    <>
      <button type="button" aria-label="Zoom out" className={step} onClick={() => actions.zoomBy(1 / constants_readerZoom.BUTTON_STEP)}>
        <JlmrIconMinus size="small" />
      </button>
      <span className="w-11 shrink-0 text-center text-small tabular-nums">{Math.round(actions.zoom * 100)}%</span>
      <button type="button" aria-label="Zoom in" className={step} onClick={() => actions.zoomBy(constants_readerZoom.BUTTON_STEP)}>
        <JlmrIconPlus size="small" />
      </button>
      {fits.map((fit) => (
        <LabTool key={fit.id} icon={fit.icon} label={fit.label.replace("Fit ", "").replace(" page", "")} onClick={fit.run} layout={layout} />
      ))}
    </>
  );
}

/**
 * The book's scroll step in place: the pixels one wheel notch or arrow key moves. An empty field
 * means Auto, the browser's own step.
 */
export function LabStepField({ actions }: { actions: ToolbarLabActions }) {
  const tone = useLabTone();
  const [text, setText] = useState(actions.scrollStep === null ? "" : String(actions.scrollStep));
  function change(next: string) {
    setText(next);
    if (next.trim() === "") return actions.setScrollStep(null);
    const step = Number(next);
    if (Number.isInteger(step) && step > 0) actions.setScrollStep(step);
  }
  return (
    <label className="flex shrink-0 items-center gap-1 text-small">
      <input
        inputMode="numeric"
        aria-label="Scroll step in pixels"
        value={text}
        onChange={(event) => change(event.target.value)}
        placeholder="Auto"
        className={`h-7 w-14 rounded-sm text-center tabular-nums ${tone.field}`}
      />
      <span className={tone.caption}>px</span>
    </label>
  );
}

/** Opens the command menu, which card 31 builds. */
export function LabCommandButton({ actions, label }: { actions: ToolbarLabActions; label: string }) {
  const tone = useLabTone();
  return (
    <button
      type="button"
      onClick={() => actions.notBuilt("The command menu (card 31)")}
      className={`flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-small ${tone.hover}`}
    >
      <JlmrIconCommand size="small" />
      <span className="hidden md:inline">{label}</span>
      <kbd className={`rounded-sm px-1.5 text-[0.6875rem] ${tone.field}`}>Ctrl K</kbd>
    </button>
  );
}

