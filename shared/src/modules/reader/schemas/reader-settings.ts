import { z } from "zod";

import { AxisModes, getAxisModes } from "../types/axis-mode";
import { BlockedAreaLooks } from "../types/blocked-area-look";
import { schema_blockedAreas } from "./blocked-areas";
import { getReaderThemes, ReaderThemes } from "../types/reader-theme";

/** Reader choices that carry over from book to book. A missing or invalid value takes its default. */
export const schema_readerSettings = z.object({
  axisMode: z.enum(getAxisModes()).catch(AxisModes.Auto),
  theme: z.enum(getReaderThemes()).catch(ReaderThemes.System),
  blockedAreas: schema_blockedAreas.catch({ enabled: false, areas: [], look: BlockedAreaLooks.Off }),
});
export type Schema_ReaderSettings = z.infer<typeof schema_readerSettings>;
