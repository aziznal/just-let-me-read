// A lab page with nine library designs (card 11 LM3). Deleted once the owner picks a design.
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { clientFn_listBooks } from "#/modules/library/client-fn.ts";
import type { VariantProps } from "#/modules/library/components/lab/lab-chrome.tsx";
import {
  type BookOverride,
  type CoverLook,
  DEFAULT_LOOK,
  LAB_STYLE,
  LabDeleteDialog,
  LabEditDialog,
  type LabBook,
  LookContext,
  lab_byRecent,
  lab_sampleBooks,
} from "#/modules/library/components/lab/lab-parts.tsx";
import { Bookshelf } from "#/modules/library/components/lab/lab-variant-bookshelf.tsx";
import { LookStudio } from "#/modules/library/components/lab/lab-variant-studio.tsx";
import { CoverFlow, DeskStacks, Launcher } from "#/modules/library/components/lab/lab-variants-creative.tsx";
import { ReadingNow, ShelfCards, ThreePanes, YourBooks } from "#/modules/library/components/lab/lab-variants-first-round.tsx";

const VARIANTS = [
  { id: 1, name: "Reading Now", from: "Apple Books" },
  { id: 2, name: "Your Books", from: "Kindle" },
  { id: 3, name: "Three panes", from: "Readwise Reader" },
  { id: 4, name: "Shelf cards", from: "Libby" },
  { id: 5, name: "Bookshelf", from: "a real one" },
  { id: 6, name: "Look studio", from: "settings" },
  { id: 7, name: "Desk stacks", from: "free" },
  { id: 8, name: "Launcher", from: "Spotlight" },
  { id: 9, name: "Cover flow", from: "iTunes" },
] as const;

export const Route = createFileRoute("/_app/lab/library")({
  validateSearch: (search: Record<string, unknown>) => {
    const v = Number(search.v);
    return { v: VARIANTS.some((variant) => variant.id === v) ? v : 1, samples: search.samples !== false };
  },
  component: LibraryLab,
});

const LOOK_KEY = "jlmr-lab-look";
const OVERRIDES_KEY = "jlmr-lab-book-overrides";

/** Reads a lab setting this browser saved. A blocked or empty store gives the fallback. */
function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : { ...fallback, ...(JSON.parse(raw) as T) };
  } catch {
    return fallback;
  }
}

function writeStored(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A blocked store only means the lab forgets the setting on reload.
  }
}

function LibraryLab() {
  const { v, samples } = Route.useSearch();
  const listed = useQuery(clientFn_listBooks());
  const [deleting, setDeleting] = useState<LabBook | null>(null);
  const [editing, setEditing] = useState<LabBook | null>(null);
  const [sampleBooks, setSampleBooks] = useState(lab_sampleBooks);
  const [look, setLook] = useState<CoverLook>(DEFAULT_LOOK);
  const [overrides, setOverrides] = useState<Record<string, BookOverride>>({});

  // localStorage exists only in the browser, so the saved lab settings load after the first render.
  useEffect(() => {
    setLook(readStored(LOOK_KEY, DEFAULT_LOOK));
    setOverrides(readStored(OVERRIDES_KEY, {}));
  }, []);

  function changeLook(next: CoverLook) {
    setLook(next);
    writeStored(LOOK_KEY, next);
  }

  function saveOverride(book: LabBook, override: BookOverride | null) {
    const next = { ...overrides };
    if (override === null) delete next[book.key];
    else next[book.key] = override;
    setOverrides(next);
    writeStored(OVERRIDES_KEY, next);
  }

  const realBooks: LabBook[] = (listed.data?.books ?? []).map((book) => ({
    key: book.contentHash,
    contentHash: book.contentHash,
    title: book.title,
    originalTitle: book.title,
    hue: null,
    pageCount: book.pageCount,
    furthestPage: book.furthestPage,
    lastReadAt: book.lastReadAt,
    uploaded: book.uploadedAt !== null,
    sample: false,
  }));
  const books = [...realBooks, ...(samples ? sampleBooks : [])]
    .map((book) => ({ ...book, title: overrides[book.key]?.title ?? book.title, hue: overrides[book.key]?.hue ?? null }))
    .sort(lab_byRecent);
  const props: VariantProps = { books, actions: { onDelete: setDeleting, onEdit: setEditing } };

  return (
    <LookContext.Provider value={look}>
      <div className="min-h-screen bg-(--lab-canvas) text-(--lab-ink)">
        <style>{LAB_STYLE}</style>
        <nav className="flex h-8 items-center gap-1 overflow-x-auto bg-black px-3 text-small whitespace-nowrap text-white">
          <span className="mr-1 opacity-60">Lab</span>
          {VARIANTS.map((variant) => (
            <Link
              key={variant.id}
              to="/lab/library"
              search={{ v: variant.id, samples }}
              className={`rounded-sm px-2 py-0.5 ${variant.id === v ? "bg-white text-black" : "hover:bg-white/15"}`}
            >
              {variant.id}. {variant.name} <span className="opacity-50">· {variant.from}</span>
            </Link>
          ))}
          <Link to="/lab/library" search={{ v, samples: !samples }} className="ml-auto pl-3 opacity-70 hover:opacity-100">
            {samples ? "Hide" : "Show"} sample books
          </Link>
        </nav>

        {listed.isError && <p className="p-4 text-danger">{listed.error.message}</p>}
        {v === 1 && <ReadingNow {...props} />}
        {v === 2 && <YourBooks {...props} />}
        {v === 3 && <ThreePanes {...props} />}
        {v === 4 && <ShelfCards {...props} />}
        {v === 5 && <Bookshelf {...props} />}
        {v === 6 && <LookStudio {...props} look={look} setLook={changeLook} />}
        {v === 7 && <DeskStacks {...props} />}
        {v === 8 && <Launcher {...props} />}
        {v === 9 && <CoverFlow {...props} />}

        <LabDeleteDialog
          book={deleting}
          onClose={() => setDeleting(null)}
          onSampleDeleted={(book) => setSampleBooks((all) => all.filter((sample) => sample.key !== book.key))}
        />
        <LabEditDialog book={editing} onClose={() => setEditing(null)} onSave={saveOverride} />
      </div>
    </LookContext.Provider>
  );
}
