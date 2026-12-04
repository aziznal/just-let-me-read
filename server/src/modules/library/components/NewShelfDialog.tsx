import { Dialog } from "@base-ui/react/dialog";
import { constants_textLength } from "@jlmr/shared/constants/text-length";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { constants_button, constants_dialog, constants_field } from "#/lib/ui/constants.ts";

import { clientFn_createShelf, clientFn_listShelves } from "../client-fn.ts";
import type { LibraryActions } from "../library-actions.ts";
import type { LibraryBook } from "@jlmr/shared/modules/library/library-book";

/** Creates a shelf from "Move to shelf › New shelf…" and moves the book onto it. */
export function NewShelfDialog({
  book,
  onClose,
  onMove,
}: {
  book: LibraryBook | null;
  onClose: () => void;
  onMove: LibraryActions["onMove"];
}) {
  return (
    <Dialog.Root
      open={book !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={constants_dialog.BACKDROP} />
        <Dialog.Popup className={constants_dialog.POPUP}>
          {book !== null && <NewShelfForm key={book.contentHash} book={book} onClose={onClose} onMove={onMove} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function NewShelfForm({ book, onClose, onMove }: { book: LibraryBook; onClose: () => void; onMove: LibraryActions["onMove"] }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const create = useMutation({
    ...clientFn_createShelf(),
    onSuccess: async ({ shelf }) => {
      await queryClient.invalidateQueries({ queryKey: clientFn_listShelves().queryKey });
      onMove(book.contentHash, shelf.id);
      onClose();
    },
  });
  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim() !== "") create.mutate({ name: name.trim() });
      }}
    >
      <Dialog.Title className="text-heading3">New shelf</Dialog.Title>
      <Dialog.Description className="text-small text-muted">“{book.title}” moves onto the new shelf.</Dialog.Description>
      <input
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Shelf name"
        aria-label="Shelf name"
        maxLength={constants_textLength.NAME}
        className={`h-control-md ${constants_field.INPUT}`}
      />
      {create.isError && <p className="text-small text-danger">{create.error.message}</p>}
      <div className="flex justify-end gap-2">
        <Dialog.Close className={`${constants_button.SHAPE} ${constants_button.MD} ${constants_button.TONAL}`}>Cancel</Dialog.Close>
        <button
          type="submit"
          disabled={name.trim() === "" || create.isPending}
          className={`${constants_button.SHAPE} ${constants_button.MD} ${constants_button.ACCENT}`}
        >
          {create.isPending ? "Creating…" : "Create and move"}
        </button>
      </div>
    </form>
  );
}
