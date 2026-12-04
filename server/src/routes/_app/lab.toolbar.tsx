// The toolbar lab page (card 07): every toolbar variant, each opening the chosen book in the real reader.
import { Select } from "@base-ui/react/select";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { JlmrIconCheck } from "#/lib/design-tokens/icons/JlmrIconCheck.tsx";
import { JlmrIconChevronDown } from "#/lib/design-tokens/icons/JlmrIconChevronDown.tsx";
import { JlmrIconChevronLeft } from "#/lib/design-tokens/icons/JlmrIconChevronLeft.tsx";
import { constants_popup } from "#/lib/ui/constants.ts";
import { clientFn_listBooks } from "#/modules/library/client-fn.ts";
import { toolbarLab_variants } from "#/modules/reader/components/lab/toolbar-lab-variants.tsx";
import { libraryBook_byRecent, libraryBook_from } from "@jlmr/shared/modules/library/library-book";
import { type Schema_Book, schema_book } from "@jlmr/shared/modules/library/schemas/book";

export const Route = createFileRoute("/_app/lab/toolbar")({
  head: () => ({ meta: [{ title: "Toolbar lab · Just Let Me Read" }] }),
  // `book` keeps the chosen book when the reader's lab switcher links back here.
  validateSearch: (search: Record<string, unknown>): { book?: Schema_Book["contentHash"] } => {
    const book = schema_book.shape.contentHash.safeParse(search.book);
    return book.success ? { book: book.data } : {};
  },
  component: ToolbarLab,
});

function ToolbarLab() {
  const search = Route.useSearch();
  const listed = useQuery(clientFn_listBooks());
  const books = (listed.data?.books ?? []).map(libraryBook_from).filter((book) => book.uploaded).sort(libraryBook_byRecent);
  const [picked, setPicked] = useState<Schema_Book["contentHash"] | null>(search.book ?? null);
  const book = books.find((each) => each.contentHash === picked) ?? books[0] ?? null;

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
      <Link to="/lab" className="flex w-fit items-center gap-1 text-small text-muted hover:text-foreground">
        <JlmrIconChevronLeft size="small" />
        Lab
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-heading1">Reader toolbar</h1>
        <p className="max-w-2xl text-muted">
          Each variant opens the book below in the real reader. Click the middle of the page to show or hide the toolbar. The tab on the right edge of the
          reader steps to the previous or next variant. Chapters, search and the command menu are not built yet, so their buttons only say so. V45 is the app's toolbar now. The variants here are the future toolbar styles of card 32.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-small font-semibold">Book</span>
        {book === null ? (
          <span className="text-small text-muted">{listed.isPending ? "Loading books…" : "No uploaded books yet."}</span>
        ) : (
          <Select.Root value={book.contentHash} onValueChange={(value) => value !== null && setPicked(value)}>
            <Select.Trigger className="flex h-control-sm max-w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border border-border-strong bg-raised px-3 text-small">
              <Select.Value className="min-w-0 truncate">{(value: string) => books.find((each) => each.contentHash === value)?.title}</Select.Value>
              <JlmrIconChevronDown size="small" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner className="z-note" sideOffset={4} alignItemWithTrigger={false} collisionPadding={8}>
                <Select.Popup className={`${constants_popup.POPUP} max-h-80 max-w-[calc(100vw-2rem)] overflow-y-auto`}>
                  {books.map((each) => (
                    <Select.Item key={each.contentHash} value={each.contentHash} className={constants_popup.ITEM}>
                      <span className="w-4 shrink-0">
                        <Select.ItemIndicator>
                          <JlmrIconCheck size="small" />
                        </Select.ItemIndicator>
                      </span>
                      <Select.ItemText className="truncate">{each.title}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        )}
      </div>

      <ol className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,18rem),1fr))] gap-4">
        {toolbarLab_variants.map((variant) => (
          <li key={variant.id}>
            {book === null ? (
              <VariantCard code={variant.code} name={variant.name} from={variant.from} description={variant.description} />
            ) : (
              <Link
                to="/reader/$contentHash"
                params={{ contentHash: book.contentHash }}
                search={{ toolbar: variant.id }}
                className="block h-full rounded-md border border-border bg-raised shadow-sm transition-colors duration-fast hover:border-accent"
              >
                <VariantCard code={variant.code} name={variant.name} from={variant.from} description={variant.description} />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </main>
  );
}

function VariantCard({ code, name, from, description }: { code: string; name: string; from: string; description: string }) {
  return (
    <span className="flex h-full flex-col gap-2 p-4">
      <span className="flex items-baseline gap-2">
        <span className="font-semibold text-accent tabular-nums">{code}</span>
        <span className="text-heading4">{name}</span>
      </span>
      <span className="text-small text-muted">Modelled on {from}</span>
      <span className="text-small">{description}</span>
    </span>
  );
}
