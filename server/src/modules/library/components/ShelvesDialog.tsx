import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog } from "@base-ui/react/dialog";
import { constants_textLength } from "@jlmr/shared/constants/text-length";
import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { JlmrIconChevronDown } from "#/lib/design-tokens/icons/JlmrIconChevronDown.tsx";
import { JlmrIconChevronUp } from "#/lib/design-tokens/icons/JlmrIconChevronUp.tsx";
import { JlmrIconClose } from "#/lib/design-tokens/icons/JlmrIconClose.tsx";
import { JlmrIconPlus } from "#/lib/design-tokens/icons/JlmrIconPlus.tsx";
import { JlmrIconTrash } from "#/lib/design-tokens/icons/JlmrIconTrash.tsx";
import { constants_dialog } from "#/lib/ui/constants.ts";

import {
  clientFn_createShelf,
  clientFn_deleteShelf,
  clientFn_listBooks,
  clientFn_listShelves,
  clientFn_renameShelf,
  clientFn_reorderShelves,
} from "../client-fn.ts";

const ICON_BUTTON =
  "flex size-control-sm shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted hover:bg-foreground/8 hover:text-foreground disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent";
const INPUT =
  "h-control-sm min-w-0 flex-1 rounded-sm border border-border bg-transparent px-2.5 text-small outline-none focus:border-accent focus:ring-1 focus:ring-accent";

/**
 * Creates, renames, reorders and deletes the reader's shelves. Each change saves at once. Deleting a
 * shelf moves its books to "Unsorted", and the books stay in the library.
 */
export function ShelvesDialog({
  open,
  onClose,
  shelves,
  bookCounts,
}: {
  open: boolean;
  onClose: () => void;
  shelves: Schema_Shelf[];
  /** How many books sit on each shelf, by shelf id. */
  bookCounts: Map<Schema_Shelf["id"], number>;
}) {
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState("");
  const [deleting, setDeleting] = useState<Schema_Shelf | null>(null);
  const refreshShelves = () => queryClient.invalidateQueries({ queryKey: clientFn_listShelves().queryKey });

  const create = useMutation({
    ...clientFn_createShelf(),
    onSuccess: async () => {
      setNewName("");
      await refreshShelves();
    },
  });
  const rename = useMutation({ ...clientFn_renameShelf(), onSettled: refreshShelves });
  const reorder = useMutation({
    ...clientFn_reorderShelves(),
    // The list moves at once. A failed save puts the list back when the shelves load again.
    onMutate: ({ ids }) => {
      queryClient.setQueryData(clientFn_listShelves().queryKey, (data) =>
        data === undefined
          ? data
          : { ...data, shelves: ids.flatMap((id, position) => data.shelves.filter((shelf) => shelf.id === id).map((shelf) => ({ ...shelf, position }))) },
      );
    },
    onSettled: refreshShelves,
  });
  const remove = useMutation({
    ...clientFn_deleteShelf(),
    onSuccess: async () => {
      setDeleting(null);
      await refreshShelves();
      await queryClient.invalidateQueries({ queryKey: clientFn_listBooks().queryKey });
    },
  });
  const failure = create.error ?? rename.error ?? reorder.error ?? remove.error;

  function move(index: number, by: -1 | 1) {
    const ids = shelves.map((shelf) => shelf.id);
    const [id] = ids.splice(index, 1);
    if (id === undefined) return;
    ids.splice(index + by, 0, id);
    reorder.mutate({ ids });
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={constants_dialog.BACKDROP} />
        <Dialog.Popup className={constants_dialog.POPUP}>
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-heading3">Edit shelves</Dialog.Title>
            <Dialog.Close aria-label="Close" className={ICON_BUTTON}>
              <JlmrIconClose />
            </Dialog.Close>
          </div>
          <Dialog.Description className="text-small text-muted">
            “Recently read” and “New books” fill themselves. A book on none of your shelves sits on “Unsorted”.
          </Dialog.Description>

          {shelves.length === 0 && <p className="text-small text-muted">You have no shelves yet.</p>}
          <ul className="flex flex-col gap-1.5">
            {shelves.map((shelf, index) => (
              <li key={shelf.id} className="flex items-center gap-1">
                <ShelfNameInput shelf={shelf} onRename={(name) => rename.mutate({ id: shelf.id, name })} />
                <span className="w-8 shrink-0 text-center text-small text-muted" title="Books on this shelf">
                  {bookCounts.get(shelf.id) ?? 0}
                </span>
                <button type="button" aria-label={`Move ${shelf.name} up`} disabled={index === 0} onClick={() => move(index, -1)} className={ICON_BUTTON}>
                  <JlmrIconChevronUp size="small" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${shelf.name} down`}
                  disabled={index === shelves.length - 1}
                  onClick={() => move(index, 1)}
                  className={ICON_BUTTON}
                >
                  <JlmrIconChevronDown size="small" />
                </button>
                <button type="button" aria-label={`Delete ${shelf.name}`} onClick={() => setDeleting(shelf)} className={`${ICON_BUTTON} hover:text-danger`}>
                  <JlmrIconTrash size="small" />
                </button>
              </li>
            ))}
          </ul>

          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (newName.trim() !== "") create.mutate({ name: newName.trim() });
            }}
          >
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="New shelf name"
              maxLength={constants_textLength.NAME}
              aria-label="New shelf name"
              className={INPUT}
            />
            <button
              type="submit"
              disabled={newName.trim() === "" || create.isPending}
              className="flex h-control-sm shrink-0 cursor-pointer items-center gap-1.5 rounded-sm bg-accent px-3 text-small font-semibold text-accent-fg hover:opacity-90 disabled:cursor-default disabled:opacity-50"
            >
              <JlmrIconPlus size="small" />
              Add
            </button>
          </form>
          {failure !== null && <p className="text-small text-danger">{failure.message}</p>}

          <AlertDialog.Root
            open={deleting !== null}
            onOpenChange={(next) => {
              if (!next) setDeleting(null);
            }}
          >
            <AlertDialog.Portal>
              <AlertDialog.Backdrop className={constants_dialog.BACKDROP} />
              <AlertDialog.Popup className={constants_dialog.POPUP}>
                <AlertDialog.Title className="text-heading3">Delete the shelf “{deleting?.name}”?</AlertDialog.Title>
                <AlertDialog.Description className="text-muted">
                  {deleting !== null && (bookCounts.get(deleting.id) ?? 0) > 0
                    ? `The ${bookCounts.get(deleting.id)} books on this shelf move to “Unsorted”. The books stay in your library.`
                    : "The shelf is empty. No book moves."}
                </AlertDialog.Description>
                <div className="flex justify-end gap-2">
                  <AlertDialog.Close className="h-control-md cursor-pointer rounded-sm border border-border-strong px-4 hover:bg-foreground/5">
                    Cancel
                  </AlertDialog.Close>
                  <button
                    type="button"
                    disabled={remove.isPending}
                    onClick={() => deleting !== null && remove.mutate({ id: deleting.id })}
                    className="h-control-md cursor-pointer rounded-sm bg-danger px-4 text-danger-fg hover:opacity-90 disabled:opacity-50"
                  >
                    {remove.isPending ? "Deleting…" : "Delete shelf"}
                  </button>
                </div>
              </AlertDialog.Popup>
            </AlertDialog.Portal>
          </AlertDialog.Root>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Renames a shelf when the field loses focus or the reader presses Enter. Escape puts the old name back. */
function ShelfNameInput({ shelf, onRename }: { shelf: Schema_Shelf; onRename: (name: string) => void }) {
  const [name, setName] = useState(shelf.name);
  const commit = () => {
    const clean = name.trim();
    if (clean === "") setName(shelf.name);
    else if (clean !== shelf.name) onRename(clean);
  };
  return (
    <input
      value={name}
      onChange={(event) => setName(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") {
          // Escape would also close the dialog, so the first press only resets the field.
          if (name !== shelf.name) event.stopPropagation();
          setName(shelf.name);
        }
      }}
      maxLength={constants_textLength.NAME}
      aria-label={`Name of ${shelf.name}`}
      className={INPUT}
    />
  );
}
