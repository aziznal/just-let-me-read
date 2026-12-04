import { jlmrDate_timeAgo } from "@jlmr/shared/date-and-time/time-ago";
import type { StoppedAt } from "@jlmr/shared/modules/tracking/opening-spot";
import { Popover } from "@base-ui/react/popover";
import { useRef, useState } from "react";

import { JlmrButton } from "#/lib/ui/JlmrButton.tsx";

import type { HorizontalBand } from "../content-bounds.ts";
import type { PageRect } from "./PageList.tsx";

// Every ribbon size is a fraction of the page width, so the ribbon grows and shrinks with the page
// like a part of the page. A size in fixed px would let the margin check pick another margin partway
// through a zoom, and the ribbon would jump across the page.
// The ribbon's width.
const RIBBON_WIDTH_FRACTION = 0.07;
// How far the ribbon starts above the page top, as if tucked into the binding.
const RIBBON_TUCK_FRACTION = 0.015;
// The shortest ribbon, about three ribbon widths, so the ribbon reads as cloth and not as a tab.
const RIBBON_MIN_LENGTH_FRACTION = 0.2;
// The gap between the ribbon and the card, in CSS px.
const CARD_GAP_PX = 10;
// The depth of the V notch cut from the ribbon's tail, as a fraction of the ribbon width.
const NOTCH_FRACTION = 0.45;

// Cloth drawn in CSS: a dark fold at the top, a fine weave, and a satin sheen across the width.
const CLOTH = [
  "linear-gradient(180deg, rgba(0,0,0,0.38) 0px, rgba(0,0,0,0) 16px)",
  "repeating-linear-gradient(90deg, rgba(255,255,255,0.07) 0px, rgba(255,255,255,0.07) 1px, rgba(0,0,0,0.07) 1px, rgba(0,0,0,0.07) 2px)",
  "repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 3px)",
  "linear-gradient(90deg, #4f101b 0%, #7e1f2d 22%, #9c2a3a 48%, #a83142 52%, #7e1f2d 78%, #4f101b 100%)",
].join(", ");

type BookmarkRibbonProps = {
  stoppedAt: StoppedAt;
  page: PageRect;
  /** The page's text band, as fractions of the page width. Null until the scan finishes. */
  textBand: HorizontalBand | null;
  onHide: () => void;
};

/**
 * A cloth ribbon hanging from the top of the page where the reader last stopped. The notched tail
 * ends at the saved line. The ribbon sits in the right margin beside the text. A click opens a card
 * beside the ribbon, at the height of the click, with when and where the reader stopped and a button
 * to hide the ribbon.
 */
export function BookmarkRibbon({ stoppedAt, page, textBand, onHide }: BookmarkRibbonProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  // How far down the ribbon the last press landed, in CSS px. The card opens at that height.
  const pressY = useRef(0);
  // The scrolling box of pages. The card stays inside the box, so the card never slides under the
  // toolbar. Floating UI would otherwise keep the card inside the whole window.
  const [boundary, setBoundary] = useState<Element | null>(null);

  const width = page.width * RIBBON_WIDTH_FRACTION;
  const tuck = page.width * RIBBON_TUCK_FRACTION;
  const left = page.left + ribbonCenter(page.width, width, textBand) - width / 2;
  // The tail always ends at the saved line. A line near the page top would leave a stub, so there the
  // ribbon starts higher, hanging over the gap above the page, until the ribbon reaches its shortest length.
  const tailY = page.top + stoppedAt.location.pageY * page.height;
  const top = Math.min(page.top - tuck, tailY - page.width * RIBBON_MIN_LENGTH_FRACTION);
  const height = tailY - top;
  const notch = width * NOTCH_FRACTION;
  // The card opens on the ribbon's side nearer the middle of the page.
  const cardSide = left > page.left + page.width / 2 ? "left" : "right";

  // A zero-height box on the ribbon at the press height. Floating UI reads the box on every scroll,
  // so the card stays on the ribbon. Docs: https://base-ui.com/react/components/popover
  function anchor() {
    const element = button.current;
    if (element === null) return null;
    return {
      contextElement: element,
      getBoundingClientRect: () => {
        const rect = element.getBoundingClientRect();
        return DOMRect.fromRect({ x: rect.left, y: rect.top + pressY.current, width: rect.width, height: 0 });
      },
    };
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      {/* On hover the ribbon dips a little and its shadow deepens, as if tugged. */}
      <div
        className="absolute transition-[translate,filter] duration-150 ease-out [filter:drop-shadow(2px_3px_2px_rgba(40,10,14,0.35))] hover:[filter:drop-shadow(3px_5px_3px_rgba(40,10,14,0.45))_brightness(1.12)] motion-safe:hover:translate-y-1"
        style={{ left, top, width, height }}
      >
        {/* clip-path cuts the notch and would clip a box-shadow too, so the shadow sits on the wrapper. */}
        <Popover.Trigger
          ref={button}
          aria-label="Bookmark: where you last stopped"
          className="relative block h-full w-full cursor-pointer border-0 p-0"
          style={{
            background: CLOTH,
            clipPath: `polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - ${notch}px), 0 100%)`,
          }}
          // The page list starts a drag on pointer down, so the ribbon keeps its own presses.
          onPointerDown={(event) => {
            event.stopPropagation();
            pressY.current = event.clientY - event.currentTarget.getBoundingClientRect().top;
            setBoundary(event.currentTarget.closest("[data-reader-pages]"));
          }}
        >
          <span aria-hidden className="absolute top-3.5 bottom-2.5 left-1 border-l border-dashed border-[rgba(255,214,196,0.38)]" />
          <span aria-hidden className="absolute top-3.5 right-1 bottom-2.5 border-l border-dashed border-[rgba(255,214,196,0.38)]" />
        </Popover.Trigger>
      </div>
      <Popover.Portal>
        <Popover.Positioner className="z-note" anchor={anchor}
          collisionBoundary={boundary ?? "clipping-ancestors"}
          collisionPadding={CARD_GAP_PX}
          side={cardSide} align="center" sideOffset={CARD_GAP_PX}>
          <Popover.Popup
            className="flex w-64 origin-(--transform-origin) flex-col gap-3 rounded-md bg-background p-4 shadow-lg transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
            // React passes events up through a portal, so the page list would start a drag here too.
            onPointerDown={(event) => event.stopPropagation()}
          >
            <div className="flex flex-col gap-1">
              <Popover.Title className="font-semibold">Last stopped here</Popover.Title>
              <Popover.Description className="text-small text-muted">
                {jlmrDate_timeAgo(stoppedAt.at)} · {stoppedAt.deviceName ?? "this browser"}
                <br />
                Page {stoppedAt.location.page + 1}
              </Popover.Description>
            </div>
            <div className="flex gap-2">
              <JlmrButton size="sm" className="flex-1" onClick={onHide}>
                Hide this mark
              </JlmrButton>
              <Popover.Close render={<JlmrButton size="sm" />}>Close</Popover.Close>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Where the ribbon's middle goes, in CSS px from the page's left edge. */
function ribbonCenter(pageWidth: number, ribbonWidth: number, textBand: HorizontalBand | null) {
  const band = textBand ?? { left: 0, right: 1 };
  const leftMargin = band.left * pageWidth;
  const rightMargin = (1 - band.right) * pageWidth;
  // The right margin takes the ribbon, centred in the margin, as in a printed book. The left margin
  // is the fallback. A ribbon wider than both margins sits inside the right page edge, over the text.
  if (rightMargin >= ribbonWidth) return band.right * pageWidth + rightMargin / 2;
  if (leftMargin >= ribbonWidth) return leftMargin / 2;
  return pageWidth - ribbonWidth / 2;
}
