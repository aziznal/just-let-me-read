// Design 5 of the library lab: a real bookshelf, spines out, that expands into a cover grid (card 11 LM3).
import { Select } from "@base-ui/react/select";
import { Toggle } from "@base-ui/react/toggle";
import { Tooltip } from "@base-ui/react/tooltip";
import { type ReactNode, useContext, useLayoutEffect, useRef, useState } from "react";

import { JlmrIconCheck } from "#/lib/design-tokens/icons/JlmrIconCheck.tsx";
import { JlmrIconChevronDown } from "#/lib/design-tokens/icons/JlmrIconChevronDown.tsx";
import { JlmrIconCollapse } from "#/lib/design-tokens/icons/JlmrIconCollapse.tsx";
import { JlmrIconExpand } from "#/lib/design-tokens/icons/JlmrIconExpand.tsx";

import { AppBar, lab_matches, type VariantProps } from "./lab-chrome.tsx";
import {
  LabBookLink,
  LabBookMenu,
  LabContextMenu,
  LabCover,
  LabSpine,
  LabStatus,
  LookContext,
  type LabBook,
  lab_byRecent,
  lab_byTitle,
  lab_hue,
  lab_spineSize,
  lab_transitionName,
  lab_withViewTransition,
} from "./lab-parts.tsx";

type Order = "title" | "recent" | "color" | "size";
const ORDERS: Record<Order, string> = { title: "Title A–Z", recent: "Recently read", color: "Color", size: "Thickness" };

const SPINE_GAP = 2;

export function Bookshelf({ books, actions }: VariantProps) {
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<Order>("title");
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <AppBar search={{ value: query, onChange: setQuery }}>
        <Select.Root items={ORDERS} value={order} onValueChange={(value) => value !== null && lab_withViewTransition(() => setOrder(value))}>
          <Select.Trigger className="flex h-control-sm cursor-pointer items-center gap-1.5 rounded-sm px-2 text-small hover:bg-(--lab-ink)/8">
            <span className="hidden text-muted lg:inline">Order:</span>
            <Select.Value />
            <JlmrIconChevronDown size="small" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner className="z-note" sideOffset={4} alignItemWithTrigger={false} align="end">
              <Select.Popup className="min-w-44 rounded-md border border-border bg-(--lab-panel) p-1 text-(--lab-ink) shadow-lg">
                {Object.entries(ORDERS).map(([value, label]) => (
                  <Select.Item
                    key={value}
                    value={value}
                    className="flex cursor-default items-center gap-2 rounded-sm px-3 py-2 text-small outline-none data-highlighted:bg-(--lab-ink)/8"
                  >
                    <span className="w-4">
                      <Select.ItemIndicator>
                        <JlmrIconCheck size="small" />
                      </Select.ItemIndicator>
                    </span>
                    <Select.ItemText>{label}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
        <Toggle
          pressed={expanded}
          onPressedChange={(pressed) => lab_withViewTransition(() => setExpanded(pressed))}
          className="flex h-control-sm cursor-pointer items-center gap-1.5 rounded-sm px-2.5 text-small hover:bg-(--lab-ink)/8 data-pressed:bg-(--lab-accent-soft)"
        >
          {expanded ? <JlmrIconCollapse size="small" /> : <JlmrIconExpand size="small" />}
          {expanded ? "Shelf" : "Expand"}
        </Toggle>
      </AppBar>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <BookshelfView books={books} actions={actions} order={order} expanded={expanded} query={query} />
      </main>
    </>
  );
}

export function lab_orderBooks(books: LabBook[], order: Order): LabBook[] {
  const sorted = [...books];
  if (order === "title") return sorted.sort(lab_byTitle);
  if (order === "recent") return sorted.sort(lab_byRecent);
  if (order === "color") return sorted.sort((a, b) => lab_hue(a) - lab_hue(b));
  return sorted.sort((a, b) => b.pageCount - a.pageCount);
}

/**
 * The shelf itself, without the app bar, so the look studio can show the shelf in its preview.
 * `onPick` replaces opening a book, as the studio opens the edit dialog instead.
 */
export function BookshelfView({
  books,
  actions,
  order = "title",
  expanded,
  query = "",
  onPick,
}: VariantProps & { order?: Order; expanded: boolean; query?: string; onPick?: (book: LabBook) => void }) {
  const look = useContext(LookContext);
  const ordered = lab_orderBooks(books, order);
  const searching = query.trim() !== "";

  if (expanded) {
    return (
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-x-5 gap-y-7">
        {ordered.map((book) => (
          <li key={book.key} className={`group flex flex-col gap-2 transition-opacity ${searching && !lab_matches(book, query) ? "opacity-20" : ""}`}>
            <LabContextMenu book={book} actions={actions}>
              <div style={{ viewTransitionName: lab_transitionName(book) }}>
                <Hit book={book} onPick={onPick} className="block transition-transform duration-normal group-hover:-translate-y-1">
                  <LabCover book={book} />
                </Hit>
              </div>
            </LabContextMenu>
            <div className="flex items-start">
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-small leading-snug font-medium">{book.title}</p>
                <LabStatus book={book} />
              </div>
              <LabBookMenu book={book} actions={actions} className="-mt-1 -mr-2" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return <Shelves books={ordered} actions={actions} query={query} onPick={onPick} scale={look.bookScale} />;
}

/** Packs the spines into shelves as wide as the bookcase, the way books fill a real shelf. */
function Shelves({ books, actions, query, onPick, scale }: VariantProps & { query: string; onPick?: (book: LabBook) => void; scale: number }) {
  const look = useContext(LookContext);
  const caseRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const element = caseRef.current;
    if (element === null) return;
    const observer = new ResizeObserver(([entry]) => entry !== undefined && setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const rows: LabBook[][] = [];
  let row: LabBook[] = [];
  let used = 0;
  for (const book of books) {
    const spine = lab_spineSize(book, look, scale).width + SPINE_GAP;
    if (row.length > 0 && used + spine > width - 24) {
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push(book);
    used += spine;
  }
  if (row.length > 0) rows.push(row);
  const searching = query.trim() !== "";

  return (
    <Tooltip.Provider delay={250}>
      <div
        ref={caseRef}
        className="rounded-md border-x-[14px] border-t-[14px] border-(--lab-wood-dark) bg-(--lab-shelf-back) shadow-[inset_0_8px_24px_rgba(0,0,0,0.25)]"
      >
        {width > 0 &&
          rows.map((shelf, index) => (
            <div key={index}>
              <div className="flex items-end gap-[2px] px-3 pt-6" style={{ minHeight: 230 * scale }}>
                {shelf.map((book) => (
                  <SpineOnShelf key={book.key} book={book} actions={actions} onPick={onPick} scale={scale} dim={searching && !lab_matches(book, query)} />
                ))}
              </div>
              {/* The board: a lit front edge and a shadow cast on the shelf below. */}
              <div className="relative h-4 bg-(--lab-wood) shadow-[0_6px_10px_-2px_rgba(0,0,0,0.4)]">
                <span className="absolute inset-x-0 top-0 h-px bg-white/25" />
              </div>
            </div>
          ))}
      </div>
    </Tooltip.Provider>
  );
}

function SpineOnShelf({
  book,
  actions,
  onPick,
  scale,
  dim,
}: {
  book: LabBook;
  actions: VariantProps["actions"];
  onPick?: (book: LabBook) => void;
  scale: number;
  dim: boolean;
}) {
  return (
    <LabContextMenu book={book} actions={actions}>
      <div
        className={`transition-[translate,opacity] duration-normal hover:-translate-y-2.5 ${dim ? "opacity-15" : ""}`}
        style={{ viewTransitionName: lab_transitionName(book) }}
      >
        <Tooltip.Root>
          <Tooltip.Trigger render={<div />}>
            <Hit book={book} onPick={onPick} className="block">
              <LabSpine book={book} scale={scale} />
            </Hit>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={10} className="z-note">
              <Tooltip.Popup className="flex max-w-64 origin-(--transform-origin) flex-col gap-1 rounded-md bg-(--lab-ink) px-3 py-2 text-(--lab-canvas) shadow-lg transition-[opacity,scale] duration-fast data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
                <span className="text-small font-semibold">{book.title}</span>
                <LabStatus book={book} className="!text-(--lab-canvas)/75" />
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
      </div>
    </LabContextMenu>
  );
}

/** Opens the book, or hands it to `onPick` when one is given. */
export function Hit({ book, onPick, className, children }: { book: LabBook; onPick?: (book: LabBook) => void; className: string; children: ReactNode }) {
  if (onPick === undefined) return <LabBookLink book={book} className={className}>{children}</LabBookLink>;
  return (
    <button type="button" onClick={() => onPick(book)} className={`${className} cursor-pointer text-left`}>
      {children}
    </button>
  );
}
