import { z } from "zod";

/**
 * Where the reader is in a book, independent of screen size (PROJECT.md D9). Every field is
 * relative to the page, so a location taken on the tablet means the same spot on a screen of
 * another width or orientation.
 */
export const schema_readingLocation = z.object({
  /** Zero-based index of the page under the reading line, which sits a fixed fraction down the screen. */
  page: z.int().nonnegative(),
  /** How far down that page the reading line sits, from 0 (page top) to 1 (row bottom, gap included). */
  pageY: z.number().min(0).max(1),
  /** 1 means the page width fills the screen width. */
  zoom: z.number().positive(),
  /** The point of the page width at the screen's horizontal center, 0 at the left edge and 1 at the right edge. */
  centerX: z.number(),
});
export type Schema_ReadingLocation = z.infer<typeof schema_readingLocation>;
