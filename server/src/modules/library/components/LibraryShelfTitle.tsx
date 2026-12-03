import { exhaustiveGuard } from "@jlmr/shared/result";

import { JlmrIconBookmark } from "#/lib/design-tokens/icons/JlmrIconBookmark.tsx";
import { JlmrIconBookOpen } from "#/lib/design-tokens/icons/JlmrIconBookOpen.tsx";
import { JlmrIconLayers } from "#/lib/design-tokens/icons/JlmrIconLayers.tsx";
import { JlmrIconPencil } from "#/lib/design-tokens/icons/JlmrIconPencil.tsx";
import { JlmrIconShelf } from "#/lib/design-tokens/icons/JlmrIconShelf.tsx";

import type { LibraryShelf } from "@jlmr/shared/modules/library/library-shelves";
import { type LibraryShelfKind, LibraryShelfKinds } from "@jlmr/shared/modules/library/types/library-shelf-kind";

export function LibraryShelfIcon({ kind }: { kind: LibraryShelfKind }) {
  switch (kind) {
    case LibraryShelfKinds.Recent:
      return <JlmrIconBookOpen size="small" />;
    case LibraryShelfKinds.New:
      return <JlmrIconBookmark size="small" />;
    case LibraryShelfKinds.Own:
      return <JlmrIconShelf size="small" />;
    case LibraryShelfKinds.Unsorted:
      return <JlmrIconLayers size="small" />;
    default:
      return exhaustiveGuard(kind);
  }
}

/** A shelf's icon, name and book count. The reader's shelves, and "Unsorted", also link to "Edit shelves". */
export function LibraryShelfTitle({ shelf, onEditShelves }: { shelf: LibraryShelf; onEditShelves?: () => void }) {
  const editable = shelf.kind === LibraryShelfKinds.Own || shelf.kind === LibraryShelfKinds.Unsorted;
  return (
    <div className="group/title mb-3 flex items-center gap-2">
      <h2 className="flex min-w-0 items-center gap-2 font-serif text-heading3">
        <span className="shrink-0 text-accent">
          <LibraryShelfIcon kind={shelf.kind} />
        </span>
        <span className="truncate">{shelf.name}</span>
        <span className="shrink-0 font-sans text-small font-normal text-muted">{shelf.books.length}</span>
      </h2>
      {editable && onEditShelves !== undefined && (
        <button
          type="button"
          onClick={onEditShelves}
          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-sm px-2 py-1 text-small text-muted opacity-0 group-hover/title:opacity-100 hover:bg-foreground/8 hover:text-foreground focus-visible:opacity-100 pointer-coarse:opacity-100"
        >
          <JlmrIconPencil size="small" />
          Edit shelves
        </button>
      )}
    </div>
  );
}
