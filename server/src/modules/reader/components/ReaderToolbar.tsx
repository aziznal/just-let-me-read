import { Link } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";

import { JlmrIconSettings } from "#/lib/design-tokens/icons/JlmrIconSettings.tsx";
import { JlmrButton } from "#/lib/ui/JlmrButton.tsx";
import { useFullscreen } from "#/modules/reader/hooks/use-fullscreen.ts";
import { type SaveSpotStatus, saveSpotStatus_label } from "#/modules/tracking/hooks/use-save-spot.ts";

type ReaderToolbarProps = {
  title: string;
  /** Zero-based index of the page at the top of the box. */
  currentPage: number;
  pageCount: number;
  /** Called with a zero-based page index. */
  onGoToPage: (pageIndex: number) => void;
  /** Settled zoom. 1 fits the page to the page column. */
  zoom: number;
  onFitWidth: () => void;
  onFitMargins: () => void;
  onCenter: () => void;
  /** One mouse wheel notch or arrow key, in CSS px. Null keeps the browser's own step. */
  scrollStep: number | null;
  onScrollStepChange: (scrollStep: number | null) => void;
  onShowDevices: () => void;
  onShowSettings: () => void;
  saveSpotStatus: SaveSpotStatus;
  /** Sends the current spot to the server now. */
  onSaveSpot: () => void;
};

export function ReaderToolbar({
  title,
  currentPage,
  pageCount,
  onGoToPage,
  zoom,
  onFitWidth,
  onFitMargins,
  onCenter,
  scrollStep,
  onScrollStepChange,
  onShowDevices,
  onShowSettings,
  saveSpotStatus,
  onSaveSpot,
}: ReaderToolbarProps) {
  const [pageInput, setPageInput] = useState("");
  const [stepInput, setStepInput] = useState(scrollStep === null ? "" : String(scrollStep));
  const { fullscreen, toggleFullscreen } = useFullscreen();

  function changeStep(text: string) {
    setStepInput(text);
    if (text.trim() === "") {
      onScrollStepChange(null);
      return;
    }
    const step = Number(text);
    // A half-typed or invalid value keeps the last good step.
    if (Number.isInteger(step) && step > 0) onScrollStepChange(step);
  }

  function submitPage(event: FormEvent) {
    event.preventDefault();
    const pageNumber = Number.parseInt(pageInput, 10);
    setPageInput("");
    if (Number.isNaN(pageNumber)) return;
    // The reader types 1-based page numbers. The list uses 0-based indexes.
    onGoToPage(Math.min(Math.max(pageNumber, 1), pageCount) - 1);
  }

  return (
    <header className="z-toolbar flex items-center gap-2 overflow-x-auto border-b border-border-strong bg-background px-4 py-2">
      <Link to="/" className="shrink-0 hover:underline">
        Library
      </Link>
      <h1 className="min-w-24 flex-1 truncate font-semibold" title={title}>
        {title}
      </h1>


      <form className="ml-4 flex shrink-0 items-center gap-2" onSubmit={submitPage}>
        <label htmlFor="reader-page" className="font-semibold">
          Page
        </label>
        <input
          id="reader-page"
          inputMode="numeric"
          className="h-control-sm w-16 rounded-sm border border-border-strong bg-background text-center"
          value={pageInput}
          onChange={(event) => setPageInput(event.target.value)}
          placeholder={String(currentPage + 1)}
        />
        <span>/ {pageCount}</span>
      </form>

      <span className="ml-4 shrink-0 font-semibold">Zoom</span>
      <JlmrButton size="sm" onClick={onCenter}>
        Center
      </JlmrButton>
      <JlmrButton size="sm" onClick={onFitWidth}>
        Fit
      </JlmrButton>
      <JlmrButton size="sm" onClick={onFitMargins}>
        Margins
      </JlmrButton>
      <span className="w-12 shrink-0 tabular-nums">{Math.round(zoom * 100)}%</span>

      <label htmlFor="reader-step" className="ml-4 shrink-0 font-semibold">
        Step
      </label>
      <input
        id="reader-step"
        type="number"
        min={1}
        className="h-control-sm w-20 shrink-0 rounded-sm border border-border-strong bg-background text-center"
        value={stepInput}
        onChange={(event) => changeStep(event.target.value)}
        placeholder="Auto"
      />
      <span className="shrink-0">px</span>

      {/* Wide enough for the longest label, so the toolbar does not shift while the label changes. */}
      <JlmrButton size="sm" className="ml-4 min-w-24" onClick={onSaveSpot} aria-live="polite">
        {saveSpotStatus_label(saveSpotStatus)}
      </JlmrButton>
      <JlmrButton size="sm" onClick={onShowDevices}>
        Devices
      </JlmrButton>
      {/* Wide enough for the longer label, so the toolbar does not shift when the label changes. */}
      <JlmrButton size="sm" className="min-w-28" onClick={toggleFullscreen}>
        {fullscreen ? "Exit fullscreen" : "Fullscreen"}
      </JlmrButton>
      <JlmrButton size="sm" aria-label="Settings" title="Settings" onClick={onShowSettings}>
        <JlmrIconSettings />
      </JlmrButton>
    </header>
  );
}
