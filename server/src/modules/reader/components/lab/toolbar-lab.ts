// The reader toolbar lab (card 07). Deleted once the owner picks a design.
import type { ReactNode } from "react";

import type { SaveSpotStatus } from "#/modules/tracking/hooks/use-save-spot.ts";
import type { ReaderTheme } from "@jlmr/shared/modules/reader/types/reader-theme";

/** Every action the reader has, handed to each toolbar variant, so the variants differ only in design. */
export type ToolbarLabActions = {
  title: string;
  /** Zero-based. */
  currentPage: number;
  pageCount: number;
  /** Takes a zero-based page index. */
  goToPage: (pageIndex: number) => void;
  zoom: number;
  /** Glides the zoom by `factor`, keeping the middle of the screen in place. */
  zoomBy: (factor: number) => void;
  fitWidth: () => void;
  fitMargins: () => void;
  center: () => void;
  scrollStep: number | null;
  setScrollStep: (scrollStep: number | null) => void;
  saveSpotStatus: SaveSpotStatus;
  saveSpot: () => void;
  showDevices: () => void;
  showSettings: () => void;
  /** The page theme as set: light, dark, or the system's. */
  theme: ReaderTheme;
  setTheme: (theme: ReaderTheme) => void;
  /** Whether the pages show dark right now. */
  dark: boolean;
  toggleDark: () => void;
  /** For an action the reader does not have yet, such as chapters (card 29) or search (card 25). */
  notBuilt: (action: string) => void;
};

export type ToolbarLabVariantProps = {
  actions: ToolbarLabActions;
  /** Whether the toolbar is in view. A center click on the pages flips the value. */
  visible: boolean;
};

export type ToolbarLabVariant = {
  id: string;
  /** The variant's id on card 07, such as V12. */
  code: string;
  name: string;
  /** The app the variant is modelled on, or the idea behind the variant. */
  from: string;
  description: string;
  render: (props: ToolbarLabVariantProps) => ReactNode;
};
