import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { constants_button, constants_dialog } from "#/lib/ui/constants.ts";

import { clientFn_deleteBook, clientFn_getLastRead, clientFn_listBooks } from "../client-fn.ts";
import type { LibraryBook } from "@jlmr/shared/modules/library/library-book";

/** Confirms deleting a book from every device. */
export function DeleteBookDialog({ book, onClose }: { book: LibraryBook | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const remove = useMutation({
    ...clientFn_deleteBook(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: clientFn_listBooks().queryKey });
      await queryClient.invalidateQueries({ queryKey: clientFn_getLastRead().queryKey });
      onClose();
    },
  });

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
        <AlertDialog.Backdrop className={constants_dialog.BACKDROP} />
        <AlertDialog.Popup className={constants_dialog.POPUP}>
          <AlertDialog.Title className="text-heading3">Delete “{book?.title}”?</AlertDialog.Title>
          <AlertDialog.Description className="text-muted">
            The book and its reading history leave every device. Devices that are offline remove their copy on their next
            sync. This cannot be undone.
          </AlertDialog.Description>
          {remove.isError && <p className="text-small text-danger">{remove.error.message}</p>}
          <div className="flex justify-end gap-2">
            <AlertDialog.Close className={`${constants_button.SHAPE} ${constants_button.MD} ${constants_button.TONAL}`}>
              Cancel
            </AlertDialog.Close>
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => book !== null && remove.mutate({ contentHash: book.contentHash })}
              className={`${constants_button.SHAPE} ${constants_button.MD} ${constants_button.DANGER}`}
            >
              {remove.isPending ? "Deleting…" : "Delete"}
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
