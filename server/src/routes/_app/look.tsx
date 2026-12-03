import { type Schema_LibraryLook, schema_libraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { coverFont_label, getCoverFonts } from "@jlmr/shared/modules/library/types/cover-font";
import { coverPalette_label, getCoverPalettes } from "@jlmr/shared/modules/library/types/cover-palette";
import { coverStyle_label, getCoverStyles } from "@jlmr/shared/modules/library/types/cover-style";
import { coverTitlePosition_label, getCoverTitlePositions } from "@jlmr/shared/modules/library/types/cover-title-position";
import { getSpineTitleDirections, spineTitleDirection_label } from "@jlmr/shared/modules/library/types/spine-title-direction";
import { getSpineWidths, spineWidth_label } from "@jlmr/shared/modules/library/types/spine-width";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type ReactNode, useMemo, useState } from "react";

import { JlmrIconChevronLeft } from "#/lib/design-tokens/icons/JlmrIconChevronLeft.tsx";
import { JlmrIconReset } from "#/lib/design-tokens/icons/JlmrIconReset.tsx";
import { JlmrSegments } from "#/lib/ui/JlmrSegments.tsx";
import { JlmrSlider } from "#/lib/ui/JlmrSlider.tsx";
import { JlmrSwitch } from "#/lib/ui/JlmrSwitch.tsx";
import {
  clientFn_getLibraryLook,
  clientFn_listBooks,
  clientFn_listShelves,
  clientFn_saveLibraryLook,
} from "#/modules/library/client-fn.ts";
import { CoversView } from "#/modules/library/components/CoversView.tsx";
import { ShelfView } from "#/modules/library/components/ShelfView.tsx";
import { LibraryLookContext } from "#/modules/library/hooks/use-library-look.ts";
import type { LibraryActions } from "#/modules/library/library-actions.ts";
import { libraryBook_from } from "@jlmr/shared/modules/library/library-book";
import { libraryShelves_group } from "@jlmr/shared/modules/library/library-shelves";
import { BookOrders } from "@jlmr/shared/modules/library/types/book-order";
import { type LibraryView, LibraryViews, libraryView_label } from "@jlmr/shared/modules/library/types/library-view";

export const Route = createFileRoute("/_app/look")({
  head: () => ({ meta: [{ title: "Library look · Just Let Me Read" }] }),
  component: LibraryLook,
});

const DEFAULT_LOOK = schema_libraryLook.parse({});
// The preview shows a few shelves with a few books each, enough to judge the look and fast to redraw.
const PREVIEW_SHELVES = 3;
const PREVIEW_BOOKS = 14;
// The preview is inert, so its menus never open and these never run.
const PREVIEW_ACTIONS: LibraryActions = {
  shelves: [],
  onEdit: () => undefined,
  onDelete: () => undefined,
  onMove: () => undefined,
  onNewShelfFor: () => undefined,
  onEditShelves: () => undefined,
};

function LibraryLook() {
  const saved = useQuery(clientFn_getLibraryLook());
  // The screen opens on the saved look once it loads. Until then the controls wait.
  if (saved.isPending) return <p className="p-8 text-muted">Loading your library look…</p>;
  return <LookEditor key="look" saved={saved.data?.look ?? DEFAULT_LOOK} />;
}

function LookEditor({ saved }: { saved: Schema_LibraryLook }) {
  const queryClient = useQueryClient();
  const [look, setLook] = useState(saved);
  const [preview, setPreview] = useState<LibraryView>(LibraryViews.Shelf);
  const listed = useQuery(clientFn_listBooks());
  const listedShelves = useQuery(clientFn_listShelves());
  const save = useMutation({
    ...clientFn_saveLibraryLook(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: clientFn_getLibraryLook().queryKey }),
  });
  const changed = JSON.stringify(look) !== JSON.stringify(saved);
  const set = <K extends keyof Schema_LibraryLook>(key: K) => (value: Schema_LibraryLook[K]) => setLook((now) => ({ ...now, [key]: value }));

  const shelves = useMemo(
    () =>
      libraryShelves_group({
        books: (listed.data?.books ?? []).map(libraryBook_from),
        shelves: listedShelves.data?.shelves ?? [],
        order: BookOrders.Title,
        look,
      })
        .filter((shelf) => shelf.books.length > 0)
        .slice(0, PREVIEW_SHELVES)
        .map((shelf) => ({ ...shelf, books: shelf.books.slice(0, PREVIEW_BOOKS) })),
    [listed.data, listedShelves.data, look],
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-toolbar border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:px-6">
          <Link to="/" className="flex h-control-sm items-center gap-1 rounded-sm pr-2 text-small hover:bg-foreground/8" aria-label="Back to the library">
            <JlmrIconChevronLeft size="small" />
            <span className="hidden sm:inline">Library</span>
          </Link>
          <h1 className="min-w-0 truncate font-serif text-heading3">Library look</h1>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLook(DEFAULT_LOOK)}
              className="flex h-control-sm cursor-pointer items-center gap-1.5 rounded-sm px-2.5 text-small hover:bg-foreground/8"
            >
              <JlmrIconReset size="small" />
              <span className="hidden sm:inline">Defaults</span>
            </button>
            <button
              type="button"
              disabled={!changed || save.isPending}
              onClick={() => save.mutate(look)}
              className="flex h-control-sm cursor-pointer items-center rounded-sm bg-accent px-3 text-small font-semibold text-accent-fg hover:opacity-90 disabled:cursor-default disabled:opacity-50"
            >
              {save.isPending ? "Saving…" : changed ? "Save" : "Saved"}
            </button>
          </div>
        </div>
      </header>
      {save.isError && <p className="bg-surface px-4 py-2 text-center text-small text-danger">{save.error.message}</p>}

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        {/* On a narrow screen the preview comes first, so a change shows without scrolling past the controls. */}
        <section className="order-2 flex flex-col gap-6 lg:order-1">
          <Group title="Covers">
            <Control label="Style">
              <JlmrSegments label="Cover style" options={getCoverStyles().map((value) => ({ value, label: coverStyle_label(value) }))} value={look.coverStyle} onChange={set("coverStyle")} />
            </Control>
            <Control label="Title">
              <JlmrSegments
                label="Title position"
                options={getCoverTitlePositions().map((value) => ({ value, label: coverTitlePosition_label(value) }))}
                value={look.titlePosition}
                onChange={set("titlePosition")}
              />
            </Control>
            <Control label="Typeface">
              <JlmrSegments label="Typeface" options={getCoverFonts().map((value) => ({ value, label: coverFont_label(value) }))} value={look.font} onChange={set("font")} />
            </Control>
            <Control label="Colors">
              <JlmrSegments label="Colors" options={getCoverPalettes().map((value) => ({ value, label: coverPalette_label(value) }))} value={look.palette} onChange={set("palette")} />
            </Control>
            <Control label={`Corners · ${look.cornerRadius} px`}>
              <JlmrSlider label="Corners" min={0} max={12} step={1} value={look.cornerRadius} onChange={set("cornerRadius")} />
            </Control>
          </Group>
          <Group title="Shelf">
            <Control label={`Book size · ${Math.round(look.bookScale * 100)}%`}>
              <JlmrSlider label="Book size" min={0.7} max={1.4} step={0.05} value={look.bookScale} onChange={set("bookScale")} />
            </Control>
            <Control label="Spine thickness">
              <JlmrSegments label="Spine thickness" options={getSpineWidths().map((value) => ({ value, label: spineWidth_label(value) }))} value={look.spineWidth} onChange={set("spineWidth")} />
            </Control>
            <Control label="Spine text">
              <JlmrSegments
                label="Spine text"
                options={getSpineTitleDirections().map((value) => ({ value, label: spineTitleDirection_label(value) }))}
                value={look.spineTitleDirection}
                onChange={set("spineTitleDirection")}
              />
            </Control>
          </Group>
          <Group title="Library">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-small font-semibold">Reading ribbon</p>
                <p className="text-small text-muted">A ribbon marks the books you are reading.</p>
              </div>
              <JlmrSwitch label="Reading ribbon" checked={look.showRibbon} onChange={set("showRibbon")} />
            </div>
            <Control label={`“Recently read” holds ${look.recentCount} ${look.recentCount === 1 ? "book" : "books"}`}>
              <JlmrSlider label="Recently read" min={1} max={20} step={1} value={look.recentCount} onChange={set("recentCount")} />
            </Control>
          </Group>
        </section>

        <section className="order-1 flex min-w-0 flex-col gap-3 lg:order-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-small font-semibold text-muted">Preview</h2>
            <JlmrSegments
              label="Preview"
              options={[LibraryViews.Shelf, LibraryViews.Covers].map((value) => ({ value, label: libraryView_label(value) }))}
              value={preview}
              onChange={setPreview}
            />
          </div>
          {/* `inert` keeps the preview from taking clicks, focus or drags. */}
          <div inert className="max-h-[55dvh] overflow-hidden rounded-lg border border-border p-4 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-7rem)]">
            {listed.isPending && <p className="text-muted">Loading your books…</p>}
            {listed.data?.books.length === 0 && <p className="text-muted">Add a book to the library to see a preview.</p>}
            <LibraryLookContext.Provider value={look}>
              {preview === LibraryViews.Shelf && <ShelfView shelves={shelves} query="" actions={PREVIEW_ACTIONS} />}
              {preview === LibraryViews.Covers && <CoversView shelves={shelves} query="" actions={PREVIEW_ACTIONS} />}
            </LibraryLookContext.Provider>
          </div>
        </section>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <legend className="px-1 font-serif text-heading4">{title}</legend>
      {children}
    </fieldset>
  );
}

function Control({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-small font-semibold">{label}</p>
      {children}
    </div>
  );
}
