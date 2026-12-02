import { z } from "zod";

import { CoverFonts, getCoverFonts } from "../types/cover-font";
import { CoverPalettes, getCoverPalettes } from "../types/cover-palette";
import { CoverStyles, getCoverStyles } from "../types/cover-style";
import { CoverTitlePositions, getCoverTitlePositions } from "../types/cover-title-position";
import { getSpineTitleDirections, SpineTitleDirections } from "../types/spine-title-direction";
import { getSpineWidths, SpineWidths } from "../types/spine-width";

/** How the reader's library looks, the same on every device. A missing or invalid value takes its default. */
export const schema_libraryLook = z.object({
  coverStyle: z.enum(getCoverStyles()).catch(CoverStyles.Cloth),
  titlePosition: z.enum(getCoverTitlePositions()).catch(CoverTitlePositions.Top),
  font: z.enum(getCoverFonts()).catch(CoverFonts.Serif),
  palette: z.enum(getCoverPalettes()).catch(CoverPalettes.Varied),
  /** In px. */
  cornerRadius: z.int().min(0).max(12).catch(4),
  /** Spines on the shelf grow or shrink by this factor. */
  bookScale: z.number().min(0.7).max(1.4).catch(1),
  spineWidth: z.enum(getSpineWidths()).catch(SpineWidths.Pages),
  spineTitleDirection: z.enum(getSpineTitleDirections()).catch(SpineTitleDirections.Down),
  /** A ribbon marks books in progress. */
  showRibbon: z.boolean().catch(true),
  /** How many books the "Recently read" shelf holds. */
  recentCount: z.int().min(1).max(20).catch(6),
});
export type Schema_LibraryLook = z.infer<typeof schema_libraryLook>;

export const schema_saveLibraryLook = schema_libraryLook;
export type Schema_SaveLibraryLook = z.infer<typeof schema_saveLibraryLook>;
