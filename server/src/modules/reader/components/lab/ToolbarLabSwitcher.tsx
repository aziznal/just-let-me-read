// Flips between toolbar lab variants without leaving the book (card 07).
import { Link } from "@tanstack/react-router";

import { JlmrIconChevronDown } from "#/lib/design-tokens/icons/JlmrIconChevronDown.tsx";
import { JlmrIconChevronUp } from "#/lib/design-tokens/icons/JlmrIconChevronUp.tsx";
import { JlmrIconLayers } from "#/lib/design-tokens/icons/JlmrIconLayers.tsx";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";

import { toolbarLab_variants } from "./toolbar-lab-variants.tsx";

/** A small tab on the right edge: the variant's number, the previous and next variants, and the lab page. */
export function ToolbarLabSwitcher({ contentHash, variantId }: { contentHash: Schema_Book["contentHash"]; variantId: string }) {
  const index = toolbarLab_variants.findIndex((variant) => variant.id === variantId);
  const count = toolbarLab_variants.length;
  const previous = toolbarLab_variants[(index - 1 + count) % count];
  const next = toolbarLab_variants[(index + 1) % count];
  const variant = toolbarLab_variants[index];
  if (variant === undefined || previous === undefined || next === undefined) return null;
  const button = "flex size-8 items-center justify-center rounded-md hover:bg-overlay-fg/15";
  return (
    <div className="absolute top-1/2 right-0 z-note flex -translate-y-1/2 flex-col items-center gap-0.5 rounded-l-md bg-overlay/85 p-1 text-overlay-fg shadow-lg">
      <Link to="/reader/$contentHash" params={{ contentHash }} search={{ toolbar: previous.id }} className={button} aria-label={`Previous variant: ${previous.name}`}>
        <JlmrIconChevronUp size="small" />
      </Link>
      <span className="text-[0.6875rem] font-semibold tabular-nums">
        {variant.code}
      </span>
      <Link to="/reader/$contentHash" params={{ contentHash }} search={{ toolbar: next.id }} className={button} aria-label={`Next variant: ${next.name}`}>
        <JlmrIconChevronDown size="small" />
      </Link>
      <Link to="/lab/toolbar" search={{ book: contentHash }} className={button} aria-label="All toolbar variants">
        <JlmrIconLayers size="small" />
      </Link>
    </div>
  );
}
