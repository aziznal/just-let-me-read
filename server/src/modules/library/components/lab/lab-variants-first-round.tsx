// Designs 1 to 4 of the library lab, modelled on Apple Books, Kindle, Readwise Reader and Libby (card 11 LM3).
import { Select } from "@base-ui/react/select";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { useState } from "react";

import { JlmrIconBookmark } from "#/lib/design-tokens/icons/JlmrIconBookmark.tsx";
import { JlmrIconBookOpen } from "#/lib/design-tokens/icons/JlmrIconBookOpen.tsx";
import { JlmrIconCheck } from "#/lib/design-tokens/icons/JlmrIconCheck.tsx";
import { JlmrIconChevronDown } from "#/lib/design-tokens/icons/JlmrIconChevronDown.tsx";
import { JlmrIconCircleCheck } from "#/lib/design-tokens/icons/JlmrIconCircleCheck.tsx";
import { JlmrIconGrid } from "#/lib/design-tokens/icons/JlmrIconGrid.tsx";
import { JlmrIconHourglass } from "#/lib/design-tokens/icons/JlmrIconHourglass.tsx";
import { JlmrIconLibrary } from "#/lib/design-tokens/icons/JlmrIconLibrary.tsx";
import { JlmrIconList } from "#/lib/design-tokens/icons/JlmrIconList.tsx";
import { JlmrIconPages } from "#/lib/design-tokens/icons/JlmrIconPages.tsx";
import { JlmrIconPlus } from "#/lib/design-tokens/icons/JlmrIconPlus.tsx";

import { AppBar, LabMark, LabSearch, lab_matches, SectionTitle, type VariantProps } from "./lab-chrome.tsx";
import {
  LabBookLink,
  LabBookMenu,
  LabContextMenu,
  LabCover,
  LabProgress,
  LabStatus,
  type LabBook,
  lab_byRecent,
  lab_byTitle,
  lab_lastRead,
  lab_pagesLeft,
  lab_percent,
  lab_progress,
  lab_shelf,
  type Shelf,
  useDragScroll,
} from "./lab-parts.tsx";

// 1. Apple Books "Reading Now": large covers of the books in progress, then the queue and the finished books.
export function ReadingNow({ books, actions }: VariantProps) {
  const [query, setQuery] = useState("");
  const found = books.filter((book) => lab_matches(book, query));
  const reading = found.filter((book) => lab_shelf(book) === "reading");
  const next = found.filter((book) => lab_shelf(book) === "next");
  const finished = found.filter((book) => lab_shelf(book) === "finished");
  return (
    <>
      <AppBar search={{ value: query, onChange: setQuery }} />
      <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-8 sm:px-6">
        {reading.length > 0 && <ContinueRow books={reading} actions={actions} />}
        <CoverShelf title="Up next" icon={<JlmrIconBookmark />} books={next} actions={actions} />
        <CoverShelf title="Finished" icon={<JlmrIconCircleCheck />} books={finished} actions={actions} finished />
      </main>
    </>
  );
}

function ContinueRow({ books, actions }: VariantProps) {
  const drag = useDragScroll();
  return (
    <section>
      <SectionTitle icon={<JlmrIconBookOpen />}>Continue reading</SectionTitle>
      <ul {...drag.props} className={`-mx-4 flex gap-6 overflow-x-auto px-4 pt-1 pb-4 sm:-mx-6 sm:px-6 ${drag.className}`}>
        {books.map((book) => (
          <li key={book.key} className="group flex w-44 shrink-0 flex-col gap-2.5 sm:w-52">
            <LabContextMenu book={book} actions={actions}>
              <div>
                <LabBookLink book={book} className="block transition-transform duration-normal group-hover:-translate-y-1">
                  <LabCover book={book} size="lg" />
                </LabBookLink>
              </div>
            </LabContextMenu>
            <LabProgress value={lab_progress(book) ?? 0} />
            <div className="flex items-start gap-1">
              <div className="min-w-0 flex-1">
                <p className="truncate text-small font-semibold">{book.title}</p>
                <p className="text-small text-muted">{lab_percent(book)}</p>
                <p className="flex items-center gap-1 text-small text-muted">
                  <JlmrIconHourglass size="small" /> {lab_pagesLeft(book)} pages left
                </p>
              </div>
              <LabBookMenu book={book} actions={actions} className="-mt-1 -mr-2" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CoverShelf({
  title,
  icon,
  books,
  actions,
  finished = false,
}: VariantProps & { title: string; icon: React.ReactNode; finished?: boolean }) {
  if (books.length === 0) return null;
  return (
    <section>
      <SectionTitle icon={icon} count={books.length}>
        {title}
      </SectionTitle>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-x-5 gap-y-6">
        {books.map((book) => (
          <li key={book.key} className="group flex flex-col gap-2">
            <LabContextMenu book={book} actions={actions}>
              <div className="relative">
                <LabBookLink book={book} className="block transition-transform duration-normal group-hover:-translate-y-1">
                  <LabCover book={book} />
                </LabBookLink>
                {finished && (
                  <span className="absolute right-1.5 bottom-1.5 grid size-5 place-items-center rounded-full bg-(--lab-accent) text-(--lab-accent-fg)">
                    <JlmrIconCheck size="small" />
                  </span>
                )}
              </div>
            </LabContextMenu>
            <div className="flex items-start">
              <p className="line-clamp-2 min-w-0 flex-1 text-small leading-snug">{book.title}</p>
              <LabBookMenu
                book={book}
                actions={actions}
                className="-mt-1.5 -mr-2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100"
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

type Filter = "all" | Shelf;
type Sort = "recent" | "title" | "length";
const SORTS: Record<Sort, string> = { recent: "Recently read", title: "Title", length: "Length" };
const FILTERS: [Filter, string, React.ReactNode][] = [
  ["all", "All", <JlmrIconLibrary key="all" size="small" />],
  ["reading", "Reading", <JlmrIconBookOpen key="reading" size="small" />],
  ["next", "Not started", <JlmrIconBookmark key="next" size="small" />],
  ["finished", "Finished", <JlmrIconCircleCheck key="finished" size="small" />],
];

// 2. Kindle "Your Books" and Play Books: search, Kobo's reading-state filters, a sort, and a grid or list.
export function YourBooks({ books, actions }: VariantProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [view, setView] = useState<"grid" | "list">("grid");

  const counts = { all: books.length, reading: 0, next: 0, finished: 0 };
  for (const book of books) counts[lab_shelf(book)] += 1;
  const shown = books
    .filter((book) => filter === "all" || lab_shelf(book) === filter)
    .filter((book) => lab_matches(book, query))
    .sort((a, b) => (sort === "title" ? lab_byTitle(a, b) : sort === "length" ? b.pageCount - a.pageCount : lab_byRecent(a, b)));

  const chip =
    "flex h-control-sm cursor-pointer items-center gap-1.5 rounded-full border border-(--lab-ink)/15 px-3 text-small whitespace-nowrap hover:bg-(--lab-ink)/5 data-pressed:border-(--lab-accent) data-pressed:bg-(--lab-accent-soft)";
  const iconToggle =
    "grid size-control-sm cursor-pointer place-items-center rounded-sm text-muted hover:text-(--lab-ink) data-pressed:bg-(--lab-panel) data-pressed:text-(--lab-ink) data-pressed:shadow-sm";

  return (
    <>
      <AppBar search={{ value: query, onChange: setQuery }} />
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <ToggleGroup
            value={[filter]}
            onValueChange={(value) => value[0] !== undefined && setFilter(value[0] as Filter)}
            className="flex flex-wrap gap-2"
          >
            {FILTERS.map(([value, label, icon]) => (
              <Toggle key={value} value={value} className={chip}>
                {icon} {label} <span className="text-muted">{counts[value]}</span>
              </Toggle>
            ))}
          </ToggleGroup>
          <div className="ml-auto flex items-center gap-2">
            <Select.Root items={SORTS} value={sort} onValueChange={(value) => value !== null && setSort(value)}>
              <Select.Trigger className="flex h-control-sm cursor-pointer items-center gap-2 rounded-sm px-2 text-small hover:bg-(--lab-ink)/5">
                <span className="text-muted">Sort:</span>
                <Select.Value />
                <Select.Icon>
                  <JlmrIconChevronDown size="small" />
                </Select.Icon>
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner className="z-note" sideOffset={4} alignItemWithTrigger={false} align="end">
                  <Select.Popup className="min-w-44 rounded-md border border-border bg-(--lab-panel) p-1 text-(--lab-ink) shadow-lg">
                    {Object.entries(SORTS).map(([value, label]) => (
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
            <ToggleGroup
              value={[view]}
              onValueChange={(value) => value[0] !== undefined && setView(value[0] as "grid" | "list")}
              className="flex rounded-md bg-(--lab-ink)/6 p-0.5"
            >
              <Toggle value="grid" aria-label="Grid" className={iconToggle}>
                <JlmrIconGrid size="small" />
              </Toggle>
              <Toggle value="list" aria-label="List" className={iconToggle}>
                <JlmrIconList size="small" />
              </Toggle>
            </ToggleGroup>
          </div>
        </div>

        {view === "grid" ? (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-x-6 gap-y-8">
            {shown.map((book) => (
              <li key={book.key} className="group flex flex-col gap-2">
                <LabContextMenu book={book} actions={actions}>
                  <div>
                    <LabBookLink book={book} className="block transition-transform duration-normal group-hover:-translate-y-1">
                      <LabCover book={book} />
                    </LabBookLink>
                  </div>
                </LabContextMenu>
                {lab_shelf(book) === "reading" && <LabProgress value={lab_progress(book) ?? 0} />}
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
        ) : (
          <div className="overflow-hidden rounded-lg border border-(--lab-ink)/10 bg-(--lab-panel)">
            <div className="grid grid-cols-[1fr_auto] gap-4 border-b border-(--lab-ink)/10 px-4 py-2 text-small text-muted sm:grid-cols-[1fr_180px_90px_32px]">
              <span>Title</span>
              <span className="hidden sm:block">Progress</span>
              <span className="hidden text-right sm:block">Pages</span>
              <span />
            </div>
            {shown.map((book) => (
              <LabContextMenu key={book.key} book={book} actions={actions}>
                <div className="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-(--lab-ink)/6 px-4 py-2 last:border-b-0 hover:bg-(--lab-ink)/3 sm:grid-cols-[1fr_180px_90px_32px]">
                  <LabBookLink book={book} className="flex min-w-0 items-center gap-3">
                    <LabCover book={book} size="xs" />
                    <span className="truncate">{book.title}</span>
                  </LabBookLink>
                  <span className="hidden items-center gap-2 sm:flex">
                    <LabProgress value={lab_progress(book) ?? 0} className="flex-1" />
                    <span className="w-10 text-right text-small text-muted tabular-nums">{lab_percent(book)}</span>
                  </span>
                  <span className="hidden text-right text-small text-muted tabular-nums sm:block">{book.pageCount}</span>
                  <LabBookMenu book={book} actions={actions} />
                </div>
              </LabContextMenu>
            ))}
          </div>
        )}
      </main>
    </>
  );
}

// 3. Readwise Reader: places on the left, a narrow list in the middle, the chosen book on the right.
export function ThreePanes({ books, actions }: VariantProps) {
  const [place, setPlace] = useState<Filter>("reading");
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const shown = books.filter((book) => (place === "all" || lab_shelf(book) === place) && lab_matches(book, query));
  const selected = shown.find((book) => book.key === selectedKey) ?? shown[0] ?? null;

  return (
    <div className="grid h-[calc(100vh-32px)] grid-cols-1 md:grid-cols-[230px_minmax(0,400px)_1fr]">
      <aside className="hidden flex-col gap-1 border-r border-(--lab-ink)/10 bg-(--lab-panel) p-3 md:flex">
        <div className="mb-3 flex items-center gap-2 px-2 pt-1 font-serif text-heading3">
          <LabMark /> Library
        </div>
        <LabSearch value={query} onChange={setQuery} className="mb-3" />
        {FILTERS.slice(1)
          .concat(FILTERS.slice(0, 1))
          .map(([value, label, icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => setPlace(value)}
              className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-left text-small ${place === value ? "bg-(--lab-accent-soft) font-semibold" : "hover:bg-(--lab-ink)/5"}`}
            >
              <span className={place === value ? "text-(--lab-accent)" : "text-muted"}>{icon}</span>
              <span className="flex-1">{label}</span>
              <span className="text-muted">{books.filter((book) => value === "all" || lab_shelf(book) === value).length}</span>
            </button>
          ))}
        <button
          type="button"
          className="mt-auto flex h-control-sm items-center justify-center gap-1.5 rounded-md bg-(--lab-accent) text-small font-semibold text-(--lab-accent-fg)"
        >
          <JlmrIconPlus size="small" /> Add books
        </button>
      </aside>

      <section className="flex min-h-0 flex-col border-r border-(--lab-ink)/10">
        <header className="flex h-14 items-center gap-2 border-b border-(--lab-ink)/10 px-4 font-semibold">
          {FILTERS.find(([value]) => value === place)?.[1]}
          <span className="font-normal text-muted">{shown.length}</span>
        </header>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {shown.map((book) => (
            <li key={book.key}>
              <LabContextMenu book={book} actions={actions}>
                <button
                  type="button"
                  onClick={() => setSelectedKey(book.key)}
                  className={`flex w-full items-center gap-3 border-b border-(--lab-ink)/6 px-4 py-3 text-left ${selected?.key === book.key ? "bg-(--lab-accent-soft)" : "hover:bg-(--lab-ink)/3"}`}
                >
                  <LabCover book={book} size="sm" />
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="line-clamp-2 text-small font-semibold">{book.title}</span>
                    <LabStatus book={book} />
                    {lab_shelf(book) === "reading" && <LabProgress value={lab_progress(book) ?? 0} className="w-36" />}
                  </span>
                </button>
              </LabContextMenu>
            </li>
          ))}
        </ul>
      </section>

      <section className="hidden min-h-0 overflow-y-auto md:block">
        {selected !== null && <BookDetail book={selected} actions={actions} />}
      </section>
    </div>
  );
}

function BookDetail({ book, actions }: { book: LabBook; actions: VariantProps["actions"] }) {
  const stats: [React.ReactNode, string, string][] = [
    [<JlmrIconPages key="pages" size="small" />, "Pages", String(book.pageCount)],
    [<JlmrIconHourglass key="left" size="small" />, "Pages left", String(lab_pagesLeft(book))],
    [<JlmrIconBookOpen key="at" size="small" />, "Furthest page", book.furthestPage === null ? "—" : String(book.furthestPage + 1)],
    [<JlmrIconBookmark key="last" size="small" />, "Last read", lab_lastRead(book) ?? "Never"],
  ];
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 px-8 py-12 text-center">
      <div className="w-48">
        <LabCover book={book} size="lg" />
      </div>
      <div className="flex flex-col items-center gap-1">
        <h1 className="font-serif text-heading1">{book.title}</h1>
        {book.title !== book.originalTitle && <p className="text-small text-muted">File: {book.originalTitle}</p>}
      </div>
      <div className="w-full">
        <LabProgress value={lab_progress(book) ?? 0} />
        <p className="mt-2 text-small text-muted">{lab_percent(book)} read</p>
      </div>
      <dl className="grid w-full grid-cols-2 gap-3 text-left text-small">
        {stats.map(([icon, term, value]) => (
          <div key={term} className="flex flex-col gap-1 rounded-md bg-(--lab-panel) p-3">
            <dt className="flex items-center gap-1.5 text-muted">
              {icon} {term}
            </dt>
            <dd className="text-heading4">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex w-full gap-2">
        <LabBookLink
          book={book}
          className="flex h-control-md flex-1 items-center justify-center gap-2 rounded-md bg-(--lab-accent) font-semibold text-(--lab-accent-fg)"
        >
          <JlmrIconBookOpen size="small" />
          {lab_shelf(book) === "next" ? "Start reading" : "Continue"}
        </LabBookLink>
        <LabBookMenu book={book} actions={actions} className="size-control-md border border-(--lab-ink)/15" />
      </div>
    </div>
  );
}

// 4. Libby's shelf: one card per book, with the cover, progress in words, and the main action as a button.
export function ShelfCards({ books, actions }: VariantProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const shown = books.filter((book) => (filter === "all" || lab_shelf(book) === filter) && lab_matches(book, query));
  return (
    <>
      <AppBar search={{ value: query, onChange: setQuery }} />
      <div className="border-b border-(--lab-ink)/10 bg-(--lab-panel)">
        <div className="mx-auto flex max-w-6xl gap-6 px-4 sm:px-6">
          {FILTERS.map(([value, label, icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`-mb-px flex items-center gap-1.5 border-b-2 py-3 text-small ${filter === value ? "border-(--lab-accent) font-semibold" : "border-transparent text-muted hover:text-(--lab-ink)"}`}
            >
              {icon} {label}
            </button>
          ))}
        </div>
      </div>
      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6 sm:px-6 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((book) => (
          <LabContextMenu key={book.key} book={book} actions={actions}>
            <article className="flex gap-4 rounded-lg bg-(--lab-panel) p-4 shadow-[0_1px_2px_rgba(0,0,0,0.06),0_4px_12px_-4px_rgba(0,0,0,0.08)]">
              <LabBookLink book={book} className="w-20 shrink-0">
                <LabCover book={book} size="sm" className="!w-20" />
              </LabBookLink>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-start gap-1">
                  <h3 className="line-clamp-2 flex-1 font-serif text-heading4">{book.title}</h3>
                  <LabBookMenu book={book} actions={actions} className="-mt-1 -mr-2" />
                </div>
                {lab_shelf(book) === "reading" && <LabProgress value={lab_progress(book) ?? 0} />}
                <LabStatus book={book} />
                <LabBookLink
                  book={book}
                  className={`mt-auto flex h-control-sm w-fit items-center gap-1.5 rounded-full px-4 text-small font-semibold ${lab_shelf(book) === "finished" ? "border border-(--lab-ink)/15" : "bg-(--lab-accent) text-(--lab-accent-fg)"}`}
                >
                  <JlmrIconBookOpen size="small" />
                  {{ reading: "Continue", next: "Start reading", finished: "Read again" }[lab_shelf(book)]}
                </LabBookLink>
              </div>
            </article>
          </LabContextMenu>
        ))}
      </main>
    </>
  );
}
