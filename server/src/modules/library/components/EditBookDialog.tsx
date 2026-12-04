import { Dialog } from "@base-ui/react/dialog";
import { constants_textLength } from "@jlmr/shared/constants/text-length";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { constants_dialog } from "#/lib/ui/constants.ts";

import { clientFn_editBook, clientFn_listBooks } from "../client-fn.ts";
import { constants_coverHue } from "@jlmr/shared/modules/library/constants";
import { type LibraryBook, libraryBook_autoHue, libraryBook_hueSwatch } from "@jlmr/shared/modules/library/library-book";
import { BookCover } from "./BookCover.tsx";

// A radio group holds strings, so "Auto" is its own value next to the hues.
const AUTO = "auto";

/** Edits the reader's own title and cover color for one book, with a live cover beside the fields. */
export function EditBookDialog({ book, onClose }: { book: LibraryBook | null; onClose: () => void }) {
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
          {book !== null && <EditBookForm key={book.contentHash} book={book} onClose={onClose} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function EditBookForm({ book, onClose }: { book: LibraryBook; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(book.title);
  // Null means "Auto": the hue taken from the file's title.
  const [hue, setHue] = useState<number | null>(book.hue === libraryBook_autoHue(book.seed) ? null : book.hue);
  const save = useMutation({
    ...clientFn_editBook(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: clientFn_listBooks().queryKey });
      onClose();
    },
  });
  const cleanTitle = title.trim();
  const preview = { ...book, title: cleanTitle || book.fileTitle, hue: hue ?? libraryBook_autoHue(book.seed) };

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate({
          contentHash: book.contentHash,
          customTitle: cleanTitle === "" || cleanTitle === book.fileTitle ? null : cleanTitle,
          coverHue: hue,
        });
      }}
    >
      <Dialog.Title className="text-heading3">Edit book</Dialog.Title>
      <div className="flex gap-5">
        <BookCover book={preview} className="w-28" />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <label className="flex flex-col gap-1 text-small">
            <span className="text-muted">Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={constants_textLength.TITLE}
              className="h-control-md rounded-sm border border-border-strong bg-transparent px-3 text-body outline-none focus:ring-2 focus:ring-accent"
            />
            {cleanTitle !== book.fileTitle && (
              <button type="button" onClick={() => setTitle(book.fileTitle)} className="w-fit text-left text-accent hover:underline">
                Use the file's title: {book.fileTitle}
              </button>
            )}
          </label>
          <div className="flex flex-col gap-2 text-small">
            <span id="edit-book-color" className="text-muted">
              Color
            </span>
            <RadioGroup
              aria-labelledby="edit-book-color"
              value={hue === null ? AUTO : String(hue)}
              onValueChange={(value: string) => setHue(value === AUTO ? null : Number(value))}
              className="flex flex-wrap gap-1.5"
            >
              <Radio.Root
                value={AUTO}
                className="h-7 cursor-pointer rounded-full border border-border px-2.5 text-small data-checked:border-accent data-checked:bg-accent-soft"
              >
                Auto
              </Radio.Root>
              {constants_coverHue.CHOICES.map((value) => (
                <Radio.Root
                  key={value}
                  value={String(value)}
                  aria-label={`Hue ${value}`}
                  className="size-7 cursor-pointer rounded-full ring-offset-2 ring-offset-raised data-checked:ring-2 data-checked:ring-foreground"
                  style={{ background: libraryBook_hueSwatch(value) }}
                />
              ))}
            </RadioGroup>
          </div>
        </div>
      </div>
      {save.isError && <p className="text-small text-danger">{save.error.message}</p>}
      <div className="flex justify-end gap-2">
        <Dialog.Close className="h-control-md cursor-pointer rounded-sm border border-border-strong px-4 hover:bg-foreground/5">
          Cancel
        </Dialog.Close>
        <button
          type="submit"
          disabled={save.isPending}
          className="h-control-md cursor-pointer rounded-sm bg-accent px-4 font-semibold text-accent-fg hover:opacity-90 disabled:opacity-50"
        >
          {save.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
