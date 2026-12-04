// Toolbar lab variants from round four on (card 07): one layout, after V19, in several button styles.
import { createContext, type ReactNode, useContext } from "react";

import { JlmrIconChapters } from "#/lib/design-tokens/icons/JlmrIconChapters.tsx";
import { JlmrIconChevronLeft } from "#/lib/design-tokens/icons/JlmrIconChevronLeft.tsx";
import { JlmrIconChevronRight } from "#/lib/design-tokens/icons/JlmrIconChevronRight.tsx";
import { JlmrIconCommand } from "#/lib/design-tokens/icons/JlmrIconCommand.tsx";
import { JlmrIconDarkMode } from "#/lib/design-tokens/icons/JlmrIconDarkMode.tsx";
import { JlmrIconLightMode } from "#/lib/design-tokens/icons/JlmrIconLightMode.tsx";
import { JlmrIconSearch } from "#/lib/design-tokens/icons/JlmrIconSearch.tsx";
import { JlmrIconSystemMode } from "#/lib/design-tokens/icons/JlmrIconSystemMode.tsx";
import { JlmrIconZoomIn } from "#/lib/design-tokens/icons/JlmrIconZoomIn.tsx";
import { JlmrIconZoomOut } from "#/lib/design-tokens/icons/JlmrIconZoomOut.tsx";
import { constants_readerZoom } from "#/modules/reader/constants.ts";
import { saveSpotStatus_label } from "#/modules/tracking/hooks/use-save-spot.ts";
import { type ReaderTheme, ReaderThemes, readerTheme_label } from "@jlmr/shared/modules/reader/types/reader-theme";

import type { ToolbarLabActions, ToolbarLabVariantProps } from "./toolbar-lab.ts";
import { LabPageJump, constants_toolbarLab, LabBackLink, labPercent, useLabActionList } from "./toolbar-lab-parts.tsx";

export const LabButtonStyles = {
  KeyTray: "key-tray",
} as const;

export type LabButtonStyle = (typeof LabButtonStyles)[keyof typeof LabButtonStyles];

type ButtonRecipe = {
  /** The bar behind the buttons. */
  bar: string;
  /** The hover tint for plain controls on the bar, such as the back link and the status bar. */
  hover: string;
  /** Wraps each group of buttons. */
  group: string;
  button: string;
  /** Added to a button whose tool is on. */
  pressed: string;
  /** The zoom readout between zoom out and zoom in, drawn to match the buttons beside it. */
  readout: string;
  field: string;
  /** Draws both bars as floating pills, inset from the edges, the way a Material 3 floating toolbar sits. */
  floating?: boolean;
};

const BASE = "flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none";
const INK = "bg-foreground text-background";
const INK_HOVER = "hover:bg-background/12";

// A keycap: a thick bottom edge that a press pushes down, so the key sinks.
const KEY_PRESS = "transition-[translate,border] duration-75 active:translate-y-[3px] active:border-b";
const KEYCAP = `${BASE} h-8 gap-1.5 rounded-md border border-b-4 border-background/25 border-b-background/45 bg-background/10 px-2.5 font-mono text-[0.75rem] hover:bg-background/16 ${KEY_PRESS}`;
const KEY_FIELD = "rounded-md border border-background/25 bg-background/10 font-mono";
export const constants_labButtonStyle: Record<LabButtonStyle, ButtonRecipe> = {
  "key-tray": {
    bar: INK,
    hover: INK_HOVER,
    group: "flex items-center gap-1 rounded-md bg-[rgb(0_0_0/0.25)] p-1 shadow-[inset_0_1px_3px_rgb(0_0_0/0.45)]",
    button: KEYCAP,
    pressed: "bg-background/30",
    readout: "",
    field: KEY_FIELD,
  },
};

const LabButtonStyleContext = createContext<LabButtonStyle>(LabButtonStyles.KeyTray);

function useRecipe() {
  return constants_labButtonStyle[useContext(LabButtonStyleContext)];
}

// A bar that scrolls sideways on a narrow screen, with no scrollbar drawn.
const SCROLL_ROW = "overflow-x-auto [scrollbar-width:none]";

function StyledButton({
  icon,
  label,
  onClick,
  pressed,
  iconOnly = false,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  pressed?: boolean;
  iconOnly?: boolean;
}) {
  const recipe = useRecipe();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      aria-label={iconOnly ? label : undefined}
      className={`${recipe.button} ${pressed === true ? recipe.pressed : ""}`}
    >
      {icon}
      {!iconOnly && <span>{label}</span>}
    </button>
  );
}

function StyledGroup({ children }: { children: ReactNode }) {
  return <div className={`shrink-0 ${useRecipe().group}`}>{children}</div>;
}

/** Leaves the book. Drawn as a back link, apart from the tools, because the link changes screens. */
function BackToLibrary() {
  const recipe = useRecipe();
  return (
    <LabBackLink className={`flex h-8 shrink-0 items-center gap-0.5 rounded-md pr-2 pl-1 text-small opacity-80 hover:opacity-100 ${recipe.hover}`}>
      <JlmrIconChevronLeft size="small" />
      Library
    </LabBackLink>
  );
}

// A 16 px icon beside a label, a 20 px icon on a button with no label. Material 3's 20 px and
// 24 px drew too large on this bar.
const ICON_WITH_LABEL = "small";
const ICON_ALONE = "body";

function useTools(actions: ToolbarLabActions) {
  const list = useLabActionList(actions, ICON_WITH_LABEL);
  const alone = useLabActionList(actions, ICON_ALONE);
  const find = (id: string) => {
    const action = list.find((each) => each.id === id);
    if (action === undefined) throw new Error(`No lab action ${id}`);
    return action;
  };
  return {
    fits: alone.filter((action) => ["fit-width", "fit-margins", "center"].includes(action.id)),
    fullscreen: alone.find((action) => action.id === "fullscreen") ?? find("fullscreen"),
    spot: find("save-spot"),
    devices: find("devices"),
    settings: find("settings"),
  };
}

/** Leaving the book, then finding a place in it: Chapters and Search, each on its own. */
function FindTools({ actions }: { actions: ToolbarLabActions }) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <BackToLibrary />
      <StyledGroup>
        <StyledButton icon={<JlmrIconChapters size={ICON_WITH_LABEL} />} label="Chapters" onClick={() => actions.notBuilt("Chapters (card 29)")} />
      </StyledGroup>
      <StyledGroup>
        <StyledButton icon={<JlmrIconSearch size={ICON_WITH_LABEL} />} label="Search" onClick={() => actions.notBuilt("Search (card 25)")} />
      </StyledGroup>
    </div>
  );
}

const THEME_ICONS: Record<ReaderTheme, ReactNode> = {
  [ReaderThemes.Light]: <JlmrIconLightMode size={ICON_ALONE} />,
  [ReaderThemes.Dark]: <JlmrIconDarkMode size={ICON_ALONE} />,
  [ReaderThemes.System]: <JlmrIconSystemMode size={ICON_ALONE} />,
};

// A press moves to the next theme in this order.
const NEXT_THEME: Record<ReaderTheme, ReaderTheme> = {
  [ReaderThemes.Light]: ReaderThemes.Dark,
  [ReaderThemes.Dark]: ReaderThemes.System,
  [ReaderThemes.System]: ReaderThemes.Light,
};

/** Zoom out, the zoom, zoom in, then the fits. */
function ZoomTools({ actions }: { actions: ToolbarLabActions }) {
  const recipe = useRecipe();
  const tools = useTools(actions);
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <StyledGroup>
        <StyledButton icon={<JlmrIconZoomOut size={ICON_ALONE} />} label="Zoom out" iconOnly onClick={() => actions.zoomBy(1 / constants_readerZoom.BUTTON_STEP)} />
        <span className={`flex shrink-0 items-center justify-center text-small tabular-nums ${recipe.readout === "" ? "h-8 w-12" : recipe.readout}`}>{Math.round(actions.zoom * 100)}%</span>
        <StyledButton icon={<JlmrIconZoomIn size={ICON_ALONE} />} label="Zoom in" iconOnly onClick={() => actions.zoomBy(constants_readerZoom.BUTTON_STEP)} />
      </StyledGroup>
      <StyledGroup>
        {tools.fits.map((fit) => (
          <StyledButton key={fit.id} icon={fit.icon} label={fit.label} iconOnly onClick={fit.run} />
        ))}
      </StyledGroup>
    </div>
  );
}

/** Settings for the screen and the app: the page theme, full screen, and the command menu. The theme button shows the current theme's icon and moves to the next one. */
function ScreenTools({ actions }: { actions: ToolbarLabActions }) {
  const tools = useTools(actions);
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <StyledGroup>
        <StyledButton
          icon={THEME_ICONS[actions.theme]}
          label={`Theme: ${readerTheme_label(actions.theme)}`}
          iconOnly
          onClick={() => actions.setTheme(NEXT_THEME[actions.theme])}
        />
        <StyledButton icon={tools.fullscreen.icon} label={tools.fullscreen.label} iconOnly onClick={tools.fullscreen.run} />
      </StyledGroup>
      <StyledGroup>
        <StyledButton icon={<JlmrIconCommand size={ICON_WITH_LABEL} />} label="Ctrl K" onClick={() => actions.notBuilt("The command menu (card 31)")} />
      </StyledGroup>
    </div>
  );
}

/** V19's status bar: the book on the left, then the spot, other devices and settings on the right. */
function StatusBar({ actions }: { actions: ToolbarLabActions }) {
  const recipe = useRecipe();
  const tools = useTools(actions);
  const item = `flex h-full shrink-0 cursor-pointer items-center gap-1 px-2 whitespace-nowrap ${recipe.hover}`;
  const arrow = `flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm ${recipe.hover}`;
  return (
    <div className={`flex h-8 items-stretch text-[0.75rem] ${SCROLL_ROW}`}>
      <span className="flex min-w-0 shrink items-center truncate px-2 font-semibold">{actions.title}</span>
      <span className="flex shrink-0 items-center gap-0.5 px-1">
        <button type="button" aria-label="Previous page" className={arrow} onClick={() => actions.goToPage(Math.max(actions.currentPage - 1, 0))}>
          <JlmrIconChevronLeft size={ICON_WITH_LABEL} />
        </button>
        <LabPageJump actions={actions} inputClassName={`h-5 ${recipe.field}`} />
        <button
          type="button"
          aria-label="Next page"
          className={arrow}
          onClick={() => actions.goToPage(Math.min(actions.currentPage + 1, actions.pageCount - 1))}
        >
          <JlmrIconChevronRight size={ICON_WITH_LABEL} />
        </button>
      </span>
      <span className="flex shrink-0 items-center px-2 tabular-nums opacity-60">{labPercent(actions)}</span>
      <span className="min-w-2 flex-1" />
      <button type="button" className={item} onClick={tools.spot.run}>
        {tools.spot.icon}
        {saveSpotStatus_label(actions.saveSpotStatus)}
      </button>
      <button type="button" className={`${item} opacity-70`} onClick={tools.devices.run}>
        {tools.devices.icon}
        Devices
      </button>
      <button type="button" className={item} onClick={tools.settings.run}>
        {tools.settings.icon}
        Settings
      </button>
    </div>
  );
}

function StyledBars({ actions, visible }: ToolbarLabVariantProps) {
  const recipe = useRecipe();
  // A floating bar sits 16 px in from the edges, as a pill with a deep shadow. The top bar is 64 px
  // high with 8 px ends and 4 px between groups, from Material's floating toolbar.
  const place = recipe.floating === true ? "inset-x-4 overflow-hidden rounded-full shadow-xl" : "inset-x-0";
  const bar = `absolute z-toolbar ${place} ${recipe.bar} ${constants_toolbarLab.SLIDE}`;
  const topRow = recipe.floating === true ? "min-h-16 gap-1 px-2" : "min-h-12 gap-3 px-2 py-1.5";
  return (
    <>
      <div className={`${bar} ${recipe.floating === true ? "top-4" : "top-0 shadow-lg"} ${visible ? "" : constants_toolbarLab.HIDDEN_UP}`}>
        <div className={`flex items-center lg:grid lg:grid-cols-[1fr_auto_1fr] ${topRow} ${SCROLL_ROW}`}>
          <div className="flex justify-self-start">
            <FindTools actions={actions} />
          </div>
          <ZoomTools actions={actions} />
          <div className="flex justify-self-end">
            <ScreenTools actions={actions} />
          </div>
        </div>
      </div>
      <div className={`${bar} ${recipe.floating === true ? "bottom-4 px-3" : "bottom-0"} ${visible ? "" : constants_toolbarLab.HIDDEN_DOWN}`}>
        <StatusBar actions={actions} />
      </div>
    </>
  );
}

/** V19's layout, reworked in round four, in one of the button styles. */
export function ToolbarButtonStyle({ buttonStyle, ...props }: ToolbarLabVariantProps & { buttonStyle: LabButtonStyle }) {
  return (
    <LabButtonStyleContext value={buttonStyle}>
      <StyledBars {...props} />
    </LabButtonStyleContext>
  );
}
