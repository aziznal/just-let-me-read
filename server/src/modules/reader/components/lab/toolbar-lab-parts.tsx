// Parts the toolbar lab variants share (card 07).
import { Link } from "@tanstack/react-router";
import { type FormEvent, type ReactNode, useState } from "react";

import { JlmrIconCenter } from "#/lib/design-tokens/icons/JlmrIconCenter.tsx";
import { JlmrIconChapters } from "#/lib/design-tokens/icons/JlmrIconChapters.tsx";
import { JlmrIconDarkMode } from "#/lib/design-tokens/icons/JlmrIconDarkMode.tsx";
import { JlmrIconDevices } from "#/lib/design-tokens/icons/JlmrIconDevices.tsx";
import { JlmrIconExitFullscreen } from "#/lib/design-tokens/icons/JlmrIconExitFullscreen.tsx";
import { JlmrIconFitMargins } from "#/lib/design-tokens/icons/JlmrIconFitMargins.tsx";
import { JlmrIconFitWidth } from "#/lib/design-tokens/icons/JlmrIconFitWidth.tsx";
import { JlmrIconFullscreen } from "#/lib/design-tokens/icons/JlmrIconFullscreen.tsx";
import { JlmrIconLibrary } from "#/lib/design-tokens/icons/JlmrIconLibrary.tsx";
import { JlmrIconLightMode } from "#/lib/design-tokens/icons/JlmrIconLightMode.tsx";
import { JlmrIconSaveSpot } from "#/lib/design-tokens/icons/JlmrIconSaveSpot.tsx";
import { JlmrIconScrollStep } from "#/lib/design-tokens/icons/JlmrIconScrollStep.tsx";
import { JlmrIconSearch } from "#/lib/design-tokens/icons/JlmrIconSearch.tsx";
import { JlmrIconSettings } from "#/lib/design-tokens/icons/JlmrIconSettings.tsx";
import type { JlmrIconSize } from "#/lib/design-tokens/icons/type.ts";
import { useFullscreen } from "#/modules/reader/hooks/use-fullscreen.ts";
import { saveSpotStatus_label } from "#/modules/tracking/hooks/use-save-spot.ts";

import type { ToolbarLabActions } from "./toolbar-lab.ts";

export const constants_toolbarLab = {
  // A bar slides out of view the way it came in. Opacity covers the floating parts.
  SLIDE: "motion-safe:transition-[translate,opacity] motion-safe:duration-200",
  HIDDEN_UP: "-translate-y-[calc(100%+1.5rem)] opacity-0 pointer-events-none",
  HIDDEN_DOWN: "translate-y-[calc(100%+1.5rem)] opacity-0 pointer-events-none",
};

export type LabAction = {
  id: string;
  label: string;
  icon: ReactNode;
  run: () => void;
  /** A label for the current state, such as "Saved" or "On". */
  state?: string;
};

/** Every reader action as a flat list, for menus, palettes and tool grids, with icons at one size step. */
export function useLabActionList(actions: ToolbarLabActions, iconSize: JlmrIconSize = "small"): LabAction[] {
  const { fullscreen, toggleFullscreen } = useFullscreen();
  return [
    { id: "chapters", label: "Chapters", icon: <JlmrIconChapters size={iconSize} />, run: () => actions.notBuilt("Chapters (card 29)") },
    { id: "search", label: "Search in book", icon: <JlmrIconSearch size={iconSize} />, run: () => actions.notBuilt("Search (card 25)") },
    { id: "fit-width", label: "Fit width", icon: <JlmrIconFitWidth size={iconSize} />, run: actions.fitWidth },
    { id: "fit-margins", label: "Fit margins", icon: <JlmrIconFitMargins size={iconSize} />, run: actions.fitMargins },
    { id: "center", label: "Center page", icon: <JlmrIconCenter size={iconSize} />, run: actions.center },
    {
      id: "dark",
      label: actions.dark ? "Light pages" : "Dark pages",
      icon: actions.dark ? <JlmrIconLightMode size={iconSize} /> : <JlmrIconDarkMode size={iconSize} />,
      run: actions.toggleDark,
    },
    {
      id: "save-spot",
      label: "Save spot",
      icon: <JlmrIconSaveSpot size={iconSize} />,
      run: actions.saveSpot,
      state: saveSpotStatus_label(actions.saveSpotStatus),
    },
    { id: "devices", label: "Other devices", icon: <JlmrIconDevices size={iconSize} />, run: actions.showDevices },
    {
      id: "fullscreen",
      label: fullscreen ? "Exit fullscreen" : "Fullscreen",
      icon: fullscreen ? <JlmrIconExitFullscreen size={iconSize} /> : <JlmrIconFullscreen size={iconSize} />,
      run: toggleFullscreen,
    },
    {
      id: "scroll-step",
      label: "Scroll step",
      icon: <JlmrIconScrollStep size={iconSize} />,
      run: actions.showSettings,
      state: actions.scrollStep === null ? "Auto" : `${actions.scrollStep} px`,
    },
    { id: "settings", label: "Settings", icon: <JlmrIconSettings size={iconSize} />, run: actions.showSettings },
  ];
}

export function LabBackLink({ className, children }: { className: string; children?: ReactNode }) {
  return (
    <Link to="/" className={className} aria-label="Back to the library">
      {children ?? <JlmrIconLibrary size="small" />}
    </Link>
  );
}

/** A page field: type a page number and press Enter. The field shows the current page until then. */
export function LabPageJump({ actions, inputClassName, className = "" }: { actions: ToolbarLabActions; inputClassName: string; className?: string }) {
  const [text, setText] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    const page = Number.parseInt(text, 10);
    setText("");
    if (Number.isNaN(page)) return;
    actions.goToPage(Math.min(Math.max(page, 1), actions.pageCount) - 1);
  }
  return (
    <form onSubmit={submit} className={`flex shrink-0 items-center gap-1.5 tabular-nums ${className}`}>
      <input
        inputMode="numeric"
        aria-label="Go to page"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={String(actions.currentPage + 1)}
        className={`h-7 w-12 rounded-sm text-center ${inputClassName}`}
      />
      <span className="whitespace-nowrap">/ {actions.pageCount}</span>
    </form>
  );
}

export function labPercent(actions: ToolbarLabActions): string {
  return `${Math.round(((actions.currentPage + 1) / Math.max(actions.pageCount, 1)) * 100)}%`;
}
