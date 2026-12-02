// Shared parts for the library design lab (card 11 LM3). Deleted with the lab once the owner picks a design.
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { ContextMenu } from "@base-ui/react/context-menu";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { Progress } from "@base-ui/react/progress";
import { jlmrDate_isoInstantNow, schema_jlmrDate_isoInstant } from "@jlmr/shared/date-and-time/iso-instant";
import { jlmrDate_timeAgo } from "@jlmr/shared/date-and-time/time-ago";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  createContext,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { JlmrIconBookmark } from "#/lib/design-tokens/icons/JlmrIconBookmark.tsx";
import { JlmrIconBookOpen } from "#/lib/design-tokens/icons/JlmrIconBookOpen.tsx";
import { JlmrIconCircleCheck } from "#/lib/design-tokens/icons/JlmrIconCircleCheck.tsx";
import { JlmrIconMore } from "#/lib/design-tokens/icons/JlmrIconMore.tsx";
import { JlmrIconPencil } from "#/lib/design-tokens/icons/JlmrIconPencil.tsx";
import { JlmrIconTrash } from "#/lib/design-tokens/icons/JlmrIconTrash.tsx";
import { clientFn_deleteBook, clientFn_getLastRead, clientFn_listBooks } from "#/modules/library/client-fn.ts";

// ---------------------------------------------------------------------------------------------
// Books

export type LabBook = {
  key: string;
  /** Null for a sample book, which has no PDF and opens nothing. */
  contentHash: Schema_Book["contentHash"] | null;
  /** The title the reader sees: the reader's own title when set, else the file's. */
  title: string;
  originalTitle: string;
  /** The reader's own cover hue. Null picks a hue from the original title. */
  hue: number | null;
  pageCount: number;
  furthestPage: number | null;
  lastReadAt: ReturnType<typeof jlmrDate_isoInstantNow> | null;
  uploaded: boolean;
  sample: boolean;
};

export type BookOverride = { title?: string; hue?: number };

export type Shelf = "reading" | "next" | "finished";

export function lab_progress(book: LabBook): number | null {
  return book.furthestPage === null ? null : Math.min((book.furthestPage + 1) / book.pageCount, 1);
}

export function lab_shelf(book: LabBook): Shelf {
  const progress = lab_progress(book);
  if (progress === null) return "next";
  return progress >= 0.98 ? "finished" : "reading";
}

export function lab_percent(book: LabBook): string {
  const progress = lab_progress(book);
  return progress === null ? "New" : `${Math.round(progress * 100)}%`;
}

export function lab_lastRead(book: LabBook): string | null {
  return book.lastReadAt === null ? null : jlmrDate_timeAgo(book.lastReadAt);
}

export function lab_pagesLeft(book: LabBook): number {
  return book.pageCount - (book.furthestPage === null ? 0 : book.furthestPage + 1);
}

export function lab_hue(book: LabBook): number {
  return book.hue ?? hashOf(book.originalTitle) % 360;
}

export function hashOf(text: string): number {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
}

// Made-up titles. [title, pages, furthest page or null, days since last read]
const SAMPLES: [string, number, number | null, number | null][] = [
  ["The Lighthouse Keeper's Ledger", 312, 141, 0.02],
  ["Notes on Quiet Machines", 228, 63, 1],
  ["A Field Guide to Small Rivers", 196, 12, 3],
  ["Salt, Smoke and Patience", 404, 377, 5],
  ["The Cartographer of Lost Afternoons", 288, 287, 9],
  ["Designing for the Second Read", 176, null, null],
  ["Atlas of Unbuilt Bridges", 352, null, null],
  ["How Ferns Remember", 144, 143, 21],
  ["Midnight at the Paper Mill", 268, 98, 12],
  ["Practical Stoicism for Commuters", 210, null, null],
  ["The Long Weekend of Ada Brenner", 330, 22, 40],
  ["Elements of Patient Software", 512, 201, 2],
  ["Letters from a Northern Kitchen", 190, null, null],
  ["Orchard Theory", 236, 235, 60],
  ["The Weight of Clear Water", 298, null, null],
  ["Small Gods of the Railway", 274, 130, 7],
  ["An Index of Rainy Towns", 158, null, null],
  ["The Museum of Ordinary Tools", 222, 221, 90],
  ["Strategy for Gardeners", 344, 30, 15],
  ["Copper, Glass and Thread", 262, null, null],
  ["The Second Shift at Observatory Nine", 386, 180, 4],
  ["Walking the Old Post Road", 214, null, null],
  ["Grammar of the Sea", 240, 239, 120],
  ["Everything the Owl Saw", 166, null, null],
  ["The Interval Between Trains", 302, 77, 28],
  ["Reading in the Dark Ages", 420, null, null],
  ["The Kind Engineer", 254, 253, 150],
  ["Winter Inventory", 132, 40, 33],
];

export function lab_sampleBooks(): LabBook[] {
  const now = Date.now();
  return SAMPLES.map(([title, pageCount, furthestPage, days], index) => ({
    key: `sample-${index}`,
    contentHash: null,
    title,
    originalTitle: title,
    hue: null,
    pageCount,
    furthestPage,
    lastReadAt:
      days === null ? null : schema_jlmrDate_isoInstant.parse(new Date(now - days * 86_400_000).toISOString()),
    uploaded: true,
    sample: true,
  }));
}

/** Most recently read first, then books nobody has opened. */
export function lab_byRecent(a: LabBook, b: LabBook): number {
  return (b.lastReadAt ?? "").localeCompare(a.lastReadAt ?? "");
}

export function lab_byTitle(a: LabBook, b: LabBook): number {
  return a.title.replace(/^(the|a|an) /i, "").localeCompare(b.title.replace(/^(the|a|an) /i, ""));
}

// ---------------------------------------------------------------------------------------------
// Colors and the reader's look settings

// The lab's own colors. A chosen design moves them into the shared design tokens.
export const LAB_STYLE = `
:root {
  --lab-accent: oklch(0.56 0.14 38);
  --lab-accent-fg: #fff;
  --lab-accent-soft: oklch(0.95 0.03 50);
  --lab-canvas: oklch(0.975 0.008 80);
  --lab-panel: #fff;
  --lab-ink: oklch(0.25 0.02 60);
  --lab-wood: oklch(0.52 0.07 60);
  --lab-wood-dark: oklch(0.36 0.05 55);
  --lab-shelf-back: oklch(0.9 0.02 75);
}
@media (prefers-color-scheme: dark) {
  :root {
    --lab-accent: oklch(0.74 0.13 45);
    --lab-accent-fg: oklch(0.2 0.02 45);
    --lab-accent-soft: oklch(0.32 0.05 45);
    --lab-canvas: oklch(0.17 0.006 60);
    --lab-panel: oklch(0.22 0.008 60);
    --lab-ink: oklch(0.93 0.01 80);
    --lab-wood: oklch(0.38 0.05 55);
    --lab-wood-dark: oklch(0.26 0.04 50);
    --lab-shelf-back: oklch(0.22 0.015 60);
  }
}
::view-transition-group(*) { animation-duration: 450ms; animation-timing-function: cubic-bezier(0.2, 0.8, 0.2, 1); }
`;

export type CoverLook = {
  style: "cloth" | "band" | "minimal" | "frame";
  titlePosition: "top" | "center" | "bottom";
  font: "serif" | "sans" | "mono";
  palette: "varied" | "deep" | "pastel" | "mono";
  radius: number;
  showRibbon: boolean;
  spineWidth: "pages" | "even";
  spineTitle: "down" | "up";
  /** Shelf spines grow or shrink by this factor. */
  bookScale: number;
};

export const DEFAULT_LOOK: CoverLook = {
  bookScale: 1,
  style: "cloth",
  titlePosition: "top",
  font: "serif",
  palette: "varied",
  radius: 4,
  showRibbon: true,
  spineWidth: "pages",
  spineTitle: "down",
};

export const LookContext = createContext<CoverLook>(DEFAULT_LOOK);

const FONTS = {
  serif: "ui-serif, Georgia, 'Iowan Old Style', serif",
  sans: "ui-sans-serif, system-ui, sans-serif",
  mono: "ui-monospace, 'SF Mono', Menlo, monospace",
};

/** The cloth, ink and spine colors of one book under the reader's palette. */
export function lab_bookColors(book: LabBook, look: CoverLook) {
  const hue = lab_hue(book);
  const seed = hashOf(book.originalTitle) % 3;
  const light =
    look.palette === "pastel" || (look.palette === "varied" && seed === 1) || (look.palette === "mono" && seed === 2);
  const [l, c] =
    look.palette === "mono"
      ? [light ? 0.88 : seed === 0 ? 0.26 : 0.38, 0.01]
      : look.palette === "pastel"
        ? [0.86, 0.06]
        : look.palette === "deep"
          ? [0.38, 0.1]
          : [light ? 0.88 : 0.42, light ? 0.04 : 0.09];
  return {
    cloth: `oklch(${l} ${c} ${hue})`,
    clothDark: `oklch(${l - 0.1} ${c} ${hue})`,
    ink: light ? `oklch(0.3 ${Math.max(c, 0.03)} ${hue})` : `oklch(0.96 0.02 ${hue})`,
    accent: light ? `oklch(0.45 0.09 ${hue})` : `oklch(0.82 0.1 85)`,
  };
}

// ---------------------------------------------------------------------------------------------
// Covers and spines

const JUSTIFY = { top: "justify-start", center: "justify-center", bottom: "justify-end" };

/**
 * A cover drawn from the title, like Calibre's generated covers, shaped by the reader's look
 * settings. The title scales with the cover's width through container query units.
 */
export function LabCover({ book, size = "md", className = "" }: { book: LabBook; size?: "xs" | "sm" | "md" | "lg"; className?: string }) {
  const look = useContext(LookContext);
  const colors = lab_bookColors(book, look);
  const reading = lab_shelf(book) === "reading";
  const widths = { xs: "w-9", sm: "w-14", md: "w-full", lg: "w-full" };

  const title = (
    <span
      className="line-clamp-5 font-semibold break-words"
      style={{ fontSize: "clamp(6px, 11cqw, 26px)", lineHeight: 1.15 }}
    >
      {book.title}
    </span>
  );

  return (
    <div
      className={`relative flex aspect-[2/3] shrink-0 flex-col overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.2),0_6px_16px_-6px_rgba(0,0,0,0.35)] ${widths[size]} ${book.uploaded ? "" : "opacity-40 grayscale"} ${className}`}
      style={{
        containerType: "inline-size",
        borderRadius: look.radius,
        fontFamily: FONTS[look.font],
        color: colors.ink,
        background:
          look.style === "cloth"
            ? `linear-gradient(90deg, ${colors.clothDark} 0 5%, rgba(255,255,255,0.12) 5% 6.5%, ${colors.cloth} 6.5%)`
            : colors.cloth,
      }}
    >
      {size !== "xs" && look.style === "cloth" && (
        <div className={`flex flex-1 flex-col gap-[6cqw] py-[9cqw] pr-[8cqw] pl-[13cqw] ${JUSTIFY[look.titlePosition]}`}>
          {title}
          <span className="h-px w-1/3 bg-current opacity-50" />
        </div>
      )}
      {size !== "xs" && look.style === "band" && (
        <div className={`flex flex-1 flex-col py-[12cqw] ${JUSTIFY[look.titlePosition]}`}>
          <div className="px-[9cqw] py-[7cqw]" style={{ background: colors.ink, color: colors.cloth }}>
            {title}
          </div>
        </div>
      )}
      {size !== "xs" && look.style === "minimal" && (
        <div className={`flex flex-1 flex-col p-[10cqw] ${JUSTIFY[look.titlePosition]}`}>
          <span className="line-clamp-4 break-words" style={{ fontSize: "clamp(5px, 9cqw, 20px)", lineHeight: 1.2 }}>
            {book.title}
          </span>
        </div>
      )}
      {size !== "xs" && look.style === "frame" && (
        <div
          className={`m-[7cqw] flex flex-1 flex-col items-center p-[7cqw] text-center ${JUSTIFY[look.titlePosition]}`}
          style={{ border: `1px solid ${colors.accent}`, outline: `1px solid ${colors.accent}`, outlineOffset: "-4cqw" }}
        >
          {title}
        </div>
      )}
      {look.showRibbon && reading && size !== "xs" && (
        <span
          aria-hidden
          className="absolute top-0 right-[12cqw] w-[9cqw]"
          style={{
            height: `${18 + (lab_progress(book) ?? 0) * 50}%`,
            background: "oklch(0.5 0.17 25)",
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 85%, 0 100%)",
          }}
        />
      )}
    </div>
  );
}

/** A spine's size in px: thickness from the page count, height varied a little per book. */
export function lab_spineSize(book: LabBook, look: CoverLook, scale = 1) {
  const width = look.spineWidth === "even" ? 34 : Math.min(Math.max(book.pageCount / 8, 22), 58);
  const height = 168 + (hashOf(book.originalTitle) % 6) * 9;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** A book seen spine out on a shelf. */
export function LabSpine({ book, scale = 1, style }: { book: LabBook; scale?: number; style?: CSSProperties }) {
  const look = useContext(LookContext);
  const colors = lab_bookColors(book, look);
  const { width, height } = lab_spineSize(book, look, scale);
  const shelf = lab_shelf(book);
  const bands = look.style === "cloth" || look.style === "frame";

  return (
    <div
      className="relative flex shrink-0 flex-col items-center overflow-visible"
      style={{
        width,
        height,
        borderRadius: Math.min(look.radius, 3),
        fontFamily: FONTS[look.font],
        color: colors.ink,
        background: `linear-gradient(90deg, ${colors.clothDark}, ${colors.cloth} 22%, ${colors.cloth} 70%, ${colors.clothDark})`,
        boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,0.25), 2px 0 3px -1px rgba(0,0,0,0.25)",
        opacity: book.uploaded ? 1 : 0.45,
        ...style,
      }}
    >
      {bands && (
        <>
          <span aria-hidden className="absolute inset-x-0 top-[7%] h-[3px] border-y" style={{ borderColor: colors.accent }} />
          <span aria-hidden className="absolute inset-x-0 bottom-[7%] h-[3px] border-y" style={{ borderColor: colors.accent }} />
        </>
      )}
      {look.style === "band" && (
        <span aria-hidden className="absolute inset-x-0 top-[12%] h-[16%]" style={{ background: colors.ink, opacity: 0.85 }} />
      )}
      <span
        className={`absolute inset-x-0 flex overflow-hidden px-[2px] font-semibold whitespace-nowrap ${{ top: "top-[14%] bottom-[14%] items-start", center: "top-[12%] bottom-[12%] items-center", bottom: "top-[14%] bottom-[14%] items-end" }[look.titlePosition]} justify-center`}
        style={{
          writingMode: "vertical-rl",
          transform: look.spineTitle === "up" ? "rotate(180deg)" : undefined,
          fontSize: Math.max(Math.min(width * 0.42, 15 * scale), 8),
          textOverflow: "ellipsis",
        }}
      >
        <span className="truncate">{book.title}</span>
      </span>
      {look.showRibbon && shelf === "reading" && (
        <span
          aria-hidden
          className="absolute left-1/2 w-[5px] -translate-x-1/2"
          style={{
            top: -8 * scale,
            height: 14 * scale,
            background: "oklch(0.5 0.17 25)",
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)",
          }}
        />
      )}
      {shelf === "finished" && (
        <span aria-hidden className="absolute bottom-[2%] scale-75" style={{ color: colors.accent }}>
          <JlmrIconCircleCheck size="small" />
        </span>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Small pieces

export function LabProgress({ value, className = "" }: { value: number; className?: string }) {
  return (
    <Progress.Root value={value * 100} className={className}>
      <Progress.Track className="block h-1 overflow-hidden rounded-full bg-(--lab-ink)/10">
        <Progress.Indicator className="block bg-(--lab-accent) transition-[width] duration-normal" />
      </Progress.Track>
    </Progress.Root>
  );
}

/** One line of status with an icon: what the reader needs to decide what to read next. */
export function LabStatus({ book, className = "" }: { book: LabBook; className?: string }) {
  const shelf = lab_shelf(book);
  const icon =
    shelf === "reading" ? <JlmrIconBookOpen size="small" /> : shelf === "next" ? <JlmrIconBookmark size="small" /> : <JlmrIconCircleCheck size="small" />;
  const text =
    shelf === "reading" ? `${lab_percent(book)} · ${lab_pagesLeft(book)} pages left` : shelf === "next" ? `${book.pageCount} pages` : "Finished";
  return (
    <span className={`flex items-center gap-1.5 text-small text-muted ${className}`}>
      <span className={shelf === "reading" ? "text-(--lab-accent)" : ""}>{icon}</span>
      {book.uploaded ? text : "Not uploaded yet"}
    </span>
  );
}

/** Opens a book. A sample book or a book without an uploaded PDF opens nothing. */
export function LabBookLink({ book, className, children, style }: { book: LabBook; className: string; children: ReactNode; style?: CSSProperties }) {
  if (book.contentHash === null || !book.uploaded) return <div className={className} style={style}>{children}</div>;
  return (
    <Link to="/reader/$contentHash" params={{ contentHash: book.contentHash }} className={className} style={style} draggable={false}>
      {children}
    </Link>
  );
}

/**
 * Lets a mouse drag a horizontal list, as well as scroll it. A drag past a few px swallows the
 * click that ends it, so dragging across a book does not open the book.
 */
export function useDragScroll() {
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  return {
    dragging,
    props: {
      onPointerDown(event: ReactPointerEvent<HTMLElement>) {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
      },
      onPointerMove(event: ReactPointerEvent<HTMLElement>) {
        const state = drag.current;
        if (state === null) return;
        const dx = event.clientX - state.x;
        if (!state.moved && Math.abs(dx) > 5) {
          state.moved = true;
          setDragging(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        if (state.moved) event.currentTarget.scrollLeft = state.left - dx;
      },
      onPointerUp() {
        setDragging(false);
        // The click fires after pointerup, so the flag clears on the next frame.
        requestAnimationFrame(() => (drag.current = null));
      },
      onClickCapture(event: React.MouseEvent) {
        if (drag.current?.moved) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      onDragStart(event: React.DragEvent) {
        event.preventDefault();
      },
    },
    className: dragging ? "cursor-grabbing select-none" : "cursor-grab",
  };
}

/**
 * Runs a state change inside a view transition, so elements that share a view-transition-name
 * morph between the two layouts. Browsers without the API change at once.
 * Docs: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
 */
export function lab_withViewTransition(update: () => void) {
  if (typeof document.startViewTransition !== "function") return update();
  document.startViewTransition(() => flushSync(update));
}

export function lab_transitionName(book: LabBook): string {
  return `book-${book.key.replace(/[^a-zA-Z0-9-]/g, "")}`;
}

// ---------------------------------------------------------------------------------------------
// Menus and dialogs

export type BookActions = { onDelete: (book: LabBook) => void; onEdit: (book: LabBook) => void };

const MENU_POPUP =
  "min-w-56 origin-(--transform-origin) rounded-md border border-border bg-(--lab-panel) p-1 text-(--lab-ink) shadow-lg outline-none transition-[opacity,scale] duration-fast data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";
const MENU_ITEM =
  "flex cursor-default items-center gap-2 rounded-sm px-3 py-2 text-small outline-none select-none data-highlighted:bg-(--lab-ink)/8";

function MenuItems({ book, actions, kind }: { book: LabBook; actions: BookActions; kind: "menu" | "context" }) {
  const Item = kind === "menu" ? Menu.Item : ContextMenu.Item;
  return (
    <>
      <div className="truncate px-3 pt-1.5 pb-1 text-small text-muted">{book.title}</div>
      <Item className={MENU_ITEM} onClick={() => actions.onEdit(book)}>
        <JlmrIconPencil size="small" />
        Edit title and color
      </Item>
      <Item className={`${MENU_ITEM} text-danger`} onClick={() => actions.onDelete(book)}>
        <JlmrIconTrash size="small" />
        Delete from all devices
      </Item>
    </>
  );
}

/** The "⋯" button and its menu. Base UI flips and shifts the popup to keep it on screen. */
export function LabBookMenu({ book, actions, className = "" }: { book: LabBook; actions: BookActions; className?: string }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`More actions for ${book.title}`}
        className={`flex size-control-sm shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted hover:bg-(--lab-ink)/8 hover:text-(--lab-ink) data-popup-open:bg-(--lab-ink)/8 ${className}`}
      >
        <JlmrIconMore />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="z-note" sideOffset={4} align="end" collisionPadding={8}>
          <Menu.Popup className={MENU_POPUP}>
            <MenuItems book={book} actions={actions} kind="menu" />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** A right click, or a long press on touch, opens the same actions as the "⋯" menu. */
export function LabContextMenu({ book, actions, children }: { book: LabBook; actions: BookActions; children: ReactElement }) {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger render={children} />
      <ContextMenu.Portal>
        <ContextMenu.Positioner className="z-note" collisionPadding={8}>
          <ContextMenu.Popup className={MENU_POPUP}>
            <MenuItems book={book} actions={actions} kind="context" />
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}

const DIALOG_BACKDROP =
  "fixed inset-0 z-note bg-black/40 transition-opacity duration-normal data-ending-style:opacity-0 data-starting-style:opacity-0";
const DIALOG_POPUP =
  "fixed top-1/2 left-1/2 z-note flex w-[min(28rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-4 rounded-lg bg-(--lab-panel) p-6 text-(--lab-ink) shadow-2xl transition-[opacity,scale] duration-normal data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";

/** Confirms a delete. A real book is deleted on the server. A sample book only leaves the lab. */
export function LabDeleteDialog({
  book,
  onClose,
  onSampleDeleted,
}: {
  book: LabBook | null;
  onClose: () => void;
  onSampleDeleted: (book: LabBook) => void;
}) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    ...clientFn_deleteBook(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: clientFn_listBooks().queryKey });
      await queryClient.invalidateQueries({ queryKey: clientFn_getLastRead().queryKey });
      onClose();
    },
  });

  function confirm() {
    if (book === null) return;
    if (book.contentHash === null) {
      onSampleDeleted(book);
      onClose();
      return;
    }
    remove.mutate({ contentHash: book.contentHash });
  }

  return (
    <AlertDialog.Root
      open={book !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenChangeComplete={(open) => {
        if (!open) remove.reset();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={DIALOG_BACKDROP} />
        <AlertDialog.Popup className={DIALOG_POPUP}>
          <AlertDialog.Title className="text-heading3">Delete “{book?.title}”?</AlertDialog.Title>
          <AlertDialog.Description className="text-muted">
            The book and its reading history leave every device. Devices that are offline remove their copy on their next
            sync. This cannot be undone.
          </AlertDialog.Description>
          {remove.isError && <p className="text-small text-danger">{remove.error.message}</p>}
          <div className="flex justify-end gap-2">
            <AlertDialog.Close className="h-control-md cursor-pointer rounded-sm border border-border-strong px-4 hover:bg-(--lab-ink)/5">
              Cancel
            </AlertDialog.Close>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={confirm}
              className="h-control-md cursor-pointer rounded-sm bg-danger px-4 text-danger-fg hover:opacity-90 disabled:opacity-50"
            >
              {remove.isPending ? "Deleting…" : "Delete"}
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

const HUES = [0, 25, 45, 75, 110, 150, 185, 215, 245, 275, 305, 335];

/** Edits the reader's own title and cover color for one book, with a live cover beside the fields. */
export function LabEditDialog({
  book,
  onClose,
  onSave,
}: {
  book: LabBook | null;
  onClose: () => void;
  onSave: (book: LabBook, override: BookOverride | null) => void;
}) {
  return (
    <Dialog.Root
      open={book !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={DIALOG_BACKDROP} />
        <Dialog.Popup className={DIALOG_POPUP}>
          {book !== null && <EditForm key={book.key} book={book} onClose={onClose} onSave={onSave} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function EditForm({ book, onClose, onSave }: { book: LabBook; onClose: () => void; onSave: (book: LabBook, override: BookOverride | null) => void }) {
  const [title, setTitle] = useState(book.title);
  const [hue, setHue] = useState<number | null>(book.hue);
  const preview = { ...book, title: title.trim() || book.originalTitle, hue };

  return (
    <>
      <Dialog.Title className="text-heading3">Edit book</Dialog.Title>
      <div className="flex gap-5">
        <div className="w-28 shrink-0">
          <LabCover book={preview} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <label className="flex flex-col gap-1 text-small">
            <span className="text-muted">Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="h-control-md rounded-sm border border-border-strong bg-transparent px-3 text-body outline-none focus:ring-2 focus:ring-(--lab-accent)"
            />
            {title.trim() !== book.originalTitle && (
              <button type="button" onClick={() => setTitle(book.originalTitle)} className="w-fit text-(--lab-accent) hover:underline">
                Use the file's title: {book.originalTitle}
              </button>
            )}
          </label>
          <div className="flex flex-col gap-2 text-small">
            <span className="text-muted">Color</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setHue(null)}
                className={`h-7 rounded-full border px-2.5 text-small ${hue === null ? "border-(--lab-accent) bg-(--lab-accent-soft)" : "border-border"}`}
              >
                Auto
              </button>
              {HUES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={`Hue ${value}`}
                  onClick={() => setHue(value)}
                  className={`size-7 rounded-full ring-offset-2 ring-offset-(--lab-panel) ${hue === value ? "ring-2 ring-(--lab-ink)" : ""}`}
                  style={{ background: `oklch(0.5 0.11 ${value})` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Dialog.Close className="h-control-md cursor-pointer rounded-sm border border-border-strong px-4 hover:bg-(--lab-ink)/5">
          Cancel
        </Dialog.Close>
        <button
          type="button"
          onClick={() => {
            const cleanTitle = title.trim();
            const override: BookOverride = {
              ...(cleanTitle !== "" && cleanTitle !== book.originalTitle ? { title: cleanTitle } : {}),
              ...(hue !== null ? { hue } : {}),
            };
            onSave(book, Object.keys(override).length === 0 ? null : override);
            onClose();
          }}
          className="h-control-md cursor-pointer rounded-sm bg-(--lab-accent) px-4 font-semibold text-(--lab-accent-fg) hover:opacity-90"
        >
          Save
        </button>
      </div>
    </>
  );
}
