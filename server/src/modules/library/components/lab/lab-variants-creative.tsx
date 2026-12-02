// Designs 7 to 9 of the library lab, free experiments: desk stacks, a launcher, and cover flow (card 11 LM3).
import { Slider } from "@base-ui/react/slider";
import { useNavigate } from "@tanstack/react-router";
import { type CSSProperties, type KeyboardEvent, useContext, useEffect, useRef, useState } from "react";

import { JlmrIconBookmark } from "#/lib/design-tokens/icons/JlmrIconBookmark.tsx";
import { JlmrIconBookOpen } from "#/lib/design-tokens/icons/JlmrIconBookOpen.tsx";
import { JlmrIconChevronLeft } from "#/lib/design-tokens/icons/JlmrIconChevronLeft.tsx";
import { JlmrIconChevronRight } from "#/lib/design-tokens/icons/JlmrIconChevronRight.tsx";
import { JlmrIconCircleCheck } from "#/lib/design-tokens/icons/JlmrIconCircleCheck.tsx";
import { JlmrIconCommand } from "#/lib/design-tokens/icons/JlmrIconCommand.tsx";
import { JlmrIconLayers } from "#/lib/design-tokens/icons/JlmrIconLayers.tsx";
import { JlmrIconSearch } from "#/lib/design-tokens/icons/JlmrIconSearch.tsx";

import { AppBar, LabMark, lab_matches, type VariantProps } from "./lab-chrome.tsx";
import {
  DEFAULT_LOOK,
  hashOf,
  LabBookLink,
  LabBookMenu,
  LabContextMenu,
  LabCover,
  LabProgress,
  LabStatus,
  LookContext,
  type LabBook,
  lab_bookColors,
  lab_byRecent,
  lab_pagesLeft,
  lab_percent,
  lab_progress,
  lab_shelf,
} from "./lab-parts.tsx";

// 7. Desk stacks: books lying flat in three piles, the newest on top, like a desk mid-semester.
export function DeskStacks({ books, actions }: VariantProps) {
  const piles: [string, React.ReactNode, LabBook[]][] = [
    ["Reading", <JlmrIconBookOpen key="r" size="small" />, books.filter((book) => lab_shelf(book) === "reading")],
    ["To read", <JlmrIconBookmark key="n" size="small" />, books.filter((book) => lab_shelf(book) === "next")],
    ["Done", <JlmrIconCircleCheck key="d" size="small" />, books.filter((book) => lab_shelf(book) === "finished")],
  ];
  return (
    <>
      <AppBar />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid items-end gap-x-10 gap-y-14 md:grid-cols-3">
          {piles.map(([title, icon, pile]) => (
            <section key={title} className="flex flex-col items-center">
              {/* The newest book lands on top of the pile. */}
              <div className="flex w-full flex-col-reverse items-center">
                {[...pile].sort((a, b) => lab_byRecent(b, a)).map((book) => (
                  <FlatBook key={book.key} book={book} actions={actions} />
                ))}
              </div>
              <div className="mt-0 h-3 w-[110%] rounded-sm bg-(--lab-wood) shadow-[0_8px_14px_-4px_rgba(0,0,0,0.35)]" />
              <h2 className="mt-4 flex items-center gap-2 font-serif text-heading3">
                <span className="text-(--lab-accent)">{icon}</span>
                {title}
                <span className="font-sans text-small font-normal text-muted">{pile.length}</span>
              </h2>
            </section>
          ))}
        </div>
      </main>
    </>
  );
}

function FlatBook({ book, actions }: { book: LabBook; actions: VariantProps["actions"] }) {
  const look = useContext(LookContext);
  const colors = lab_bookColors(book, look);
  const seed = hashOf(book.originalTitle);
  const thickness = Math.min(Math.max(book.pageCount / 11, 16), 40) * look.bookScale;
  const style: CSSProperties = {
    height: thickness,
    width: `${78 + (seed % 20)}%`,
    translate: `${(seed % 25) - 12}px 0`,
    rotate: `${((seed >> 3) % 30) / 10 - 1.5}deg`,
    background: `linear-gradient(180deg, ${colors.cloth}, ${colors.clothDark})`,
    color: colors.ink,
    borderRadius: Math.min(look.radius, 3),
  };
  return (
    <LabContextMenu book={book} actions={actions}>
      <div className="group w-full" style={{ display: "flex", justifyContent: "center" }}>
        <LabBookLink
          book={book}
          className="relative flex items-center gap-3 px-3 shadow-[0_2px_3px_rgba(0,0,0,0.25)] transition-[translate] duration-normal hover:!translate-x-6"
          style={style}
        >
          <span className="h-full w-1 shrink-0 border-x" style={{ borderColor: colors.accent }} />
          <span className="flex-1 truncate font-serif font-semibold" style={{ fontSize: Math.min(thickness * 0.5, 15) }}>
            {book.title}
          </span>
          {lab_shelf(book) === "reading" && (
            <span className="shrink-0 rounded-full bg-black/25 px-1.5 text-[11px] font-semibold text-white">{lab_percent(book)}</span>
          )}
        </LabBookLink>
      </div>
    </LabContextMenu>
  );
}

// 8. Launcher: one big search box, like Spotlight or Raycast, with the books in progress as rings below.
export function Launcher({ books, actions }: VariantProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const results = query.trim() === "" ? [] : books.filter((book) => lab_matches(book, query)).slice(0, 8);
  const reading = books.filter((book) => lab_shelf(book) === "reading").slice(0, 4);
  const next = books.filter((book) => lab_shelf(book) === "next");

  // ⌘K or ctrl+K puts the cursor in the search box from anywhere on the page.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function open(book: LabBook | undefined) {
    if (book?.contentHash == null) return;
    void navigate({ to: "/reader/$contentHash", params: { contentHash: book.contentHash } });
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown") setActive((index) => Math.min(index + 1, results.length - 1));
    else if (event.key === "ArrowUp") setActive((index) => Math.max(index - 1, 0));
    else if (event.key === "Enter") open(results[active]);
    else return;
    event.preventDefault();
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-32px)] max-w-2xl flex-col items-center gap-10 px-4 pt-[14vh] pb-10">
      <div className="flex items-center gap-3 font-serif text-heading1">
        <LabMark /> Just Let Me Read
      </div>
      <div className="relative w-full">
        <label className="flex h-16 items-center gap-3 rounded-2xl bg-(--lab-panel) px-5 shadow-[0_2px_4px_rgba(0,0,0,0.05),0_12px_32px_-8px_rgba(0,0,0,0.2)] focus-within:ring-2 focus-within:ring-(--lab-accent)">
          <span className="text-muted">
            <JlmrIconSearch />
          </span>
          <input
            ref={input}
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder={`Search ${books.length} books`}
            className="flex-1 bg-transparent text-heading3 font-normal outline-none placeholder:text-muted"
          />
          <kbd className="flex items-center gap-0.5 rounded-sm border border-(--lab-ink)/15 px-1.5 py-0.5 text-small text-muted">
            <JlmrIconCommand size="small" />K
          </kbd>
        </label>
        {results.length > 0 && (
          <ul className="absolute inset-x-0 top-full z-panel mt-2 overflow-hidden rounded-2xl bg-(--lab-panel) p-2 shadow-2xl">
            {results.map((book, index) => (
              <li key={book.key}>
                <LabBookLink
                  book={book}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 ${index === active ? "bg-(--lab-accent-soft)" : ""}`}
                >
                  <LabCover book={book} size="xs" />
                  <span className="flex-1 truncate">{book.title}</span>
                  <LabStatus book={book} />
                </LabBookLink>
              </li>
            ))}
          </ul>
        )}
      </div>

      {reading.length > 0 && (
        <section className="w-full">
          <h2 className="mb-3 text-small font-semibold tracking-wide text-muted uppercase">Jump back in</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {reading.map((book) => (
              <li key={book.key}>
                <LabContextMenu book={book} actions={actions}>
                  <div>
                    <LabBookLink book={book} className="flex flex-col items-center gap-3 rounded-xl bg-(--lab-panel) p-4 text-center hover:ring-2 hover:ring-(--lab-accent)">
                      <ProgressRing value={lab_progress(book) ?? 0} />
                      <span className="line-clamp-2 text-small font-semibold">{book.title}</span>
                      <span className="text-small text-muted">{lab_pagesLeft(book)} pages left</span>
                    </LabBookLink>
                  </div>
                </LabContextMenu>
              </li>
            ))}
          </ul>
        </section>
      )}

      {next.length > 0 && (
        <section className="w-full">
          <h2 className="mb-3 text-small font-semibold tracking-wide text-muted uppercase">Up next</h2>
          <ul className="flex flex-wrap gap-2">
            {next.map((book) => (
              <li key={book.key}>
                <LabBookLink book={book} className="flex items-center gap-2 rounded-full bg-(--lab-ink)/6 py-1 pr-3 pl-1 text-small hover:bg-(--lab-accent-soft)">
                  <span className="size-5 rounded-full" style={{ background: lab_bookColors(book, DEFAULT_RING_LOOK).cloth }} />
                  {book.title}
                </LabBookLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

const DEFAULT_RING_LOOK = { ...DEFAULT_LOOK, palette: "deep" as const };

function ProgressRing({ value }: { value: number }) {
  const radius = 26;
  const length = 2 * Math.PI * radius;
  return (
    <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
      <circle cx="32" cy="32" r={radius} fill="none" stroke="currentColor" strokeOpacity={0.1} strokeWidth="6" />
      <circle
        cx="32"
        cy="32"
        r={radius}
        fill="none"
        stroke="var(--lab-accent)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${value * length} ${length}`}
      />
      <text x="32" y="32" dy="0.35em" textAnchor="middle" className="rotate-90 fill-current text-[13px] font-semibold" style={{ transformOrigin: "32px 32px" }}>
        {Math.round(value * 100)}%
      </text>
    </svg>
  );
}

// 9. Cover flow: the covers stand in 3D. Drag, scroll or use the arrow keys to flip through them.
export function CoverFlow({ books, actions }: VariantProps) {
  const ordered = [...books].sort(lab_byRecent);
  const [index, setIndex] = useState(0);
  const drag = useRef<{ x: number; start: number } | null>(null);
  const current = ordered[Math.min(index, ordered.length - 1)];
  const go = (next: number) => setIndex(Math.max(0, Math.min(ordered.length - 1, next)));

  return (
    <>
      <AppBar />
      <main
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") go(index + 1);
          if (event.key === "ArrowLeft") go(index - 1);
        }}
        className="flex flex-col items-center gap-6 overflow-hidden py-10 outline-none"
      >
        <div
          className="relative h-[340px] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
          style={{ perspective: 1100 }}
          onPointerDown={(event) => {
            drag.current = { x: event.clientX, start: index };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (drag.current === null) return;
            go(drag.current.start - Math.round((event.clientX - drag.current.x) / 90));
          }}
          onPointerUp={() => (drag.current = null)}
          onWheel={(event) => {
            if (Math.abs(event.deltaX) > Math.abs(event.deltaY) && Math.abs(event.deltaX) > 20) go(index + Math.sign(event.deltaX));
          }}
        >
          {ordered.map((book, position) => {
            const offset = position - index;
            if (Math.abs(offset) > 7) return null;
            return (
              <div
                key={book.key}
                onClick={() => offset !== 0 && go(position)}
                className="absolute top-0 left-1/2 w-52 transition-[transform,opacity] duration-[450ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]"
                style={{
                  transform: `translateX(calc(-50% + ${offset === 0 ? 0 : Math.sign(offset) * (150 + Math.abs(offset) * 70)}px)) rotateY(${offset === 0 ? 0 : -Math.sign(offset) * 55}deg) translateZ(${offset === 0 ? 60 : -40}px)`,
                  zIndex: 100 - Math.abs(offset),
                  opacity: 1 - Math.abs(offset) * 0.09,
                }}
              >
                <LabCover book={book} size="lg" />
                {/* A soft reflection on the floor. */}
                <div className="mt-1 h-16 overflow-hidden opacity-25 [mask-image:linear-gradient(black,transparent)]">
                  <div className="-scale-y-100">
                    <LabCover book={book} size="lg" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {current !== undefined && (
          <div className="flex w-full max-w-md flex-col items-center gap-3 px-4 text-center">
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Previous" onClick={() => go(index - 1)} className="grid size-control-sm place-items-center rounded-full hover:bg-(--lab-ink)/8">
                <JlmrIconChevronLeft />
              </button>
              <h1 className="font-serif text-heading2">{current.title}</h1>
              <button type="button" aria-label="Next" onClick={() => go(index + 1)} className="grid size-control-sm place-items-center rounded-full hover:bg-(--lab-ink)/8">
                <JlmrIconChevronRight />
              </button>
            </div>
            <LabStatus book={current} />
            {lab_shelf(current) === "reading" && <LabProgress value={lab_progress(current) ?? 0} className="w-60" />}
            <div className="flex items-center gap-2">
              <LabBookLink
                book={current}
                className="flex h-control-md items-center gap-2 rounded-full bg-(--lab-accent) px-5 font-semibold text-(--lab-accent-fg)"
              >
                <JlmrIconBookOpen size="small" />
                {{ reading: "Continue", next: "Start reading", finished: "Read again" }[lab_shelf(current)]}
              </LabBookLink>
              <LabBookMenu book={current} actions={actions} className="size-control-md" />
            </div>
          </div>
        )}

        <Slider.Root value={index} min={0} max={Math.max(ordered.length - 1, 1)} onValueChange={(value) => go(value as number)} className="w-full max-w-lg px-4">
          <Slider.Control className="flex h-6 cursor-pointer items-center">
            <Slider.Track className="h-1 w-full rounded-full bg-(--lab-ink)/12">
              <Slider.Thumb className="flex h-4 w-8 items-center justify-center rounded-full bg-(--lab-panel) text-muted shadow ring-1 ring-(--lab-ink)/20 outline-none">
                <JlmrIconLayers size="small" />
              </Slider.Thumb>
            </Slider.Track>
          </Slider.Control>
        </Slider.Root>
        <p className="text-small text-muted">
          {index + 1} of {ordered.length} · drag, scroll sideways or use ← →
        </p>
      </main>
    </>
  );
}
