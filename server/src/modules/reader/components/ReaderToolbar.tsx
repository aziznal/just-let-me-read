import { readerTheme_label, type ReaderTheme, ReaderThemes } from "@jlmr/shared/modules/reader/types/reader-theme";
import { Link } from "@tanstack/react-router";
import { type FormEvent, type ReactNode, useState } from "react";

import { JlmrIconCenter } from "#/lib/design-tokens/icons/JlmrIconCenter.tsx";
import { JlmrIconChevronLeft } from "#/lib/design-tokens/icons/JlmrIconChevronLeft.tsx";
import { JlmrIconChevronRight } from "#/lib/design-tokens/icons/JlmrIconChevronRight.tsx";
import { JlmrIconDarkMode } from "#/lib/design-tokens/icons/JlmrIconDarkMode.tsx";
import { JlmrIconDevices } from "#/lib/design-tokens/icons/JlmrIconDevices.tsx";
import { JlmrIconExitFullscreen } from "#/lib/design-tokens/icons/JlmrIconExitFullscreen.tsx";
import { JlmrIconFitMargins } from "#/lib/design-tokens/icons/JlmrIconFitMargins.tsx";
import { JlmrIconFitWidth } from "#/lib/design-tokens/icons/JlmrIconFitWidth.tsx";
import { JlmrIconFullscreen } from "#/lib/design-tokens/icons/JlmrIconFullscreen.tsx";
import { JlmrIconLightMode } from "#/lib/design-tokens/icons/JlmrIconLightMode.tsx";
import { JlmrIconSaveSpot } from "#/lib/design-tokens/icons/JlmrIconSaveSpot.tsx";
import { JlmrIconSettings } from "#/lib/design-tokens/icons/JlmrIconSettings.tsx";
import { JlmrIconSystemMode } from "#/lib/design-tokens/icons/JlmrIconSystemMode.tsx";
import { JlmrIconZoomIn } from "#/lib/design-tokens/icons/JlmrIconZoomIn.tsx";
import { JlmrIconZoomOut } from "#/lib/design-tokens/icons/JlmrIconZoomOut.tsx";
import { constants_toolbar } from "#/lib/ui/constants.ts";
import { JlmrToolButton } from "#/lib/ui/JlmrToolButton.tsx";
import { constants_readerToolbar, constants_readerZoom } from "#/modules/reader/constants.ts";
import { useFullscreen } from "#/modules/reader/hooks/use-fullscreen.ts";
import { type SaveSpotStatus, saveSpotStatus_label } from "#/modules/tracking/hooks/use-save-spot.ts";

type ReaderToolbarProps = {
  /** Whether the bars are on screen. Hidden bars slide out of view. */
  visible: boolean;
  title: string;
  /** Zero-based index of the page at the top of the box. */
  currentPage: number;
  pageCount: number;
  /** Called with a zero-based page index. */
  onGoToPage: (pageIndex: number) => void;
  /** Settled zoom. 1 fits the page to the page column. */
  zoom: number;
  /** Glides the zoom by a factor, around the middle of the screen. */
  onZoomBy: (factor: number) => void;
  onFitWidth: () => void;
  onFitMargins: () => void;
  onCenter: () => void;
  theme: ReaderTheme;
  onThemeChange: (theme: ReaderTheme) => void;
  onShowDevices: () => void;
  onShowSettings: () => void;
  saveSpotStatus: SaveSpotStatus;
  /** Sends the current spot to the server now. */
  onSaveSpot: () => void;
};

/**
 * The reader's toolbar, V45 from the toolbar lab (card 07): two ink bars over the pages. The top bar
 * holds the way back to the library, the zoom tools, and the screen tools. The bottom bar holds the
 * book's title, the page, the spot, other devices and settings.
 */
export function ReaderToolbar(props: ReaderToolbarProps) {
  const bar = `absolute inset-x-0 z-toolbar ${constants_toolbar.BAR} ${constants_readerToolbar.SLIDE}`;
  // A bar that scrolls sideways on a narrow screen, with no scrollbar drawn.
  const scrollRow = "overflow-x-auto [scrollbar-width:none]";
  return (
    <>
      <div className={`${bar} top-0 shadow-lg ${props.visible ? "" : constants_readerToolbar.HIDDEN_UP}`}>
        <div className={`flex min-h-12 items-center gap-3 px-2 py-1.5 lg:grid lg:grid-cols-[1fr_auto_1fr] ${scrollRow}`}>
          <div className="flex justify-self-start">
            <BackToLibrary />
          </div>
          <ZoomTools {...props} />
          <div className="flex justify-self-end">
            <ScreenTools {...props} />
          </div>
        </div>
      </div>
      <div className={`${bar} bottom-0 ${props.visible ? "" : constants_readerToolbar.HIDDEN_DOWN}`}>
        <StatusBar {...props} className={scrollRow} />
      </div>
    </>
  );
}

/** Leaves the book. Drawn as a back link, apart from the tools, because the link changes screens. */
function BackToLibrary() {
  return (
    <Link
      to="/"
      className={`flex h-8 shrink-0 items-center gap-0.5 rounded-md pr-2 pl-1 text-small opacity-80 hover:opacity-100 ${constants_toolbar.HOVER}`}
    >
      <JlmrIconChevronLeft size="small" />
      Library
    </Link>
  );
}

/** Zoom out, the zoom, zoom in, then the three fits. */
function ZoomTools({ zoom, onZoomBy, onFitWidth, onFitMargins, onCenter }: ReaderToolbarProps) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <div className={constants_toolbar.GROUP}>
        <JlmrToolButton icon={<JlmrIconZoomOut />} label="Zoom out" onClick={() => onZoomBy(1 / constants_readerZoom.BUTTON_STEP)} />
        <span className="flex h-8 w-12 shrink-0 items-center justify-center text-small tabular-nums">{Math.round(zoom * 100)}%</span>
        <JlmrToolButton icon={<JlmrIconZoomIn />} label="Zoom in" onClick={() => onZoomBy(constants_readerZoom.BUTTON_STEP)} />
      </div>
      <div className={constants_toolbar.GROUP}>
        <JlmrToolButton icon={<JlmrIconFitWidth />} label="Fit width" onClick={onFitWidth} />
        <JlmrToolButton icon={<JlmrIconFitMargins />} label="Fit margins" onClick={onFitMargins} />
        <JlmrToolButton icon={<JlmrIconCenter />} label="Center page" onClick={onCenter} />
      </div>
    </div>
  );
}

const THEME_ICONS: Record<ReaderTheme, ReactNode> = {
  [ReaderThemes.Light]: <JlmrIconLightMode />,
  [ReaderThemes.Dark]: <JlmrIconDarkMode />,
  [ReaderThemes.System]: <JlmrIconSystemMode />,
};

/** The page theme and full screen. The theme button shows the current theme's icon and moves to the next theme. */
function ScreenTools({ theme, onThemeChange }: ReaderToolbarProps) {
  const { fullscreen, toggleFullscreen } = useFullscreen();
  return (
    <div className={constants_toolbar.GROUP}>
      <JlmrToolButton
        icon={THEME_ICONS[theme]}
        label={`Theme: ${readerTheme_label(theme)}`}
        onClick={() => onThemeChange(constants_readerToolbar.NEXT_THEME[theme])}
      />
      <JlmrToolButton
        icon={fullscreen ? <JlmrIconExitFullscreen /> : <JlmrIconFullscreen />}
        label={fullscreen ? "Exit full screen" : "Full screen"}
        onClick={toggleFullscreen}
      />
    </div>
  );
}

/** The bottom bar: the book on the left, then the spot, other devices and settings on the right. */
function StatusBar({ title, currentPage, pageCount, onGoToPage, saveSpotStatus, onSaveSpot, onShowDevices, onShowSettings, className }: ReaderToolbarProps & { className: string }) {
  const item = `flex h-full shrink-0 cursor-pointer items-center gap-1 px-2 whitespace-nowrap ${constants_toolbar.HOVER}`;
  const arrow = `flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full ${constants_toolbar.HOVER}`;
  const percent = Math.round(((currentPage + 1) / Math.max(pageCount, 1)) * 100);
  return (
    <div className={`flex h-8 items-stretch text-[0.75rem] ${className}`}>
      <h1 className="flex min-w-0 shrink items-center truncate px-2 font-semibold" title={title}>
        {title}
      </h1>
      <span className="flex shrink-0 items-center gap-0.5 px-1">
        <button type="button" aria-label="Previous page" className={arrow} onClick={() => onGoToPage(Math.max(currentPage - 1, 0))}>
          <JlmrIconChevronLeft size="small" />
        </button>
        <PageField currentPage={currentPage} pageCount={pageCount} onGoToPage={onGoToPage} />
        <button type="button" aria-label="Next page" className={arrow} onClick={() => onGoToPage(Math.min(currentPage + 1, pageCount - 1))}>
          <JlmrIconChevronRight size="small" />
        </button>
      </span>
      <span className="flex shrink-0 items-center px-2 tabular-nums opacity-60">{percent}%</span>
      <span className="min-w-2 flex-1" />
      {/* aria-live reads the label out as the save moves from saving to saved. */}
      <button type="button" className={item} onClick={onSaveSpot} aria-live="polite">
        <JlmrIconSaveSpot size="small" />
        {saveSpotStatus_label(saveSpotStatus)}
      </button>
      <button type="button" className={`${item} opacity-70`} onClick={onShowDevices}>
        <JlmrIconDevices size="small" />
        Devices
      </button>
      <button type="button" className={item} onClick={onShowSettings}>
        <JlmrIconSettings size="small" />
        Settings
      </button>
    </div>
  );
}

/** A page field: type a page number and press Enter. The field shows the current page until then. */
function PageField({ currentPage, pageCount, onGoToPage }: Pick<ReaderToolbarProps, "currentPage" | "pageCount" | "onGoToPage">) {
  const [text, setText] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const pageNumber = Number.parseInt(text, 10);
    setText("");
    if (Number.isNaN(pageNumber)) return;
    // The reader types 1-based page numbers. The list uses 0-based indexes.
    onGoToPage(Math.min(Math.max(pageNumber, 1), pageCount) - 1);
  }

  return (
    <form onSubmit={submit} className="flex shrink-0 items-center gap-1.5 tabular-nums">
      <input
        inputMode="numeric"
        aria-label="Go to page"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={String(currentPage + 1)}
        className={`h-5 w-12 text-center ${constants_toolbar.FIELD} placeholder:text-background/70`}
      />
      <span className="whitespace-nowrap">/ {pageCount}</span>
    </form>
  );
}
