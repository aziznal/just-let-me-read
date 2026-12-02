// The library lab's app bar and section titles (card 11 LM3).
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { JlmrIconPalette } from "#/lib/design-tokens/icons/JlmrIconPalette.tsx";
import { JlmrIconPlus } from "#/lib/design-tokens/icons/JlmrIconPlus.tsx";
import { JlmrIconSearch } from "#/lib/design-tokens/icons/JlmrIconSearch.tsx";
import { JlmrIconSync } from "#/lib/design-tokens/icons/JlmrIconSync.tsx";

import type { BookActions, LabBook } from "./lab-parts.tsx";

export type VariantProps = { books: LabBook[]; actions: BookActions };

export const BAR_BUTTON = "flex h-control-sm items-center gap-1.5 rounded-sm px-2.5 text-small hover:bg-(--lab-ink)/8";

export function LabMark() {
  return (
    <span className="grid size-7 place-items-center rounded-sm bg-(--lab-accent) font-serif text-small font-bold text-(--lab-accent-fg)">
      J
    </span>
  );
}

/** A quick find box. Matches titles as the reader types. */
export function LabSearch({ value, onChange, className = "" }: { value: string; onChange: (value: string) => void; className?: string }) {
  return (
    <label
      className={`flex h-control-sm items-center gap-2 rounded-full bg-(--lab-ink)/6 px-3 text-muted focus-within:ring-2 focus-within:ring-(--lab-accent) ${className}`}
    >
      <JlmrIconSearch size="small" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Find a book"
        className="w-full min-w-0 bg-transparent text-small text-(--lab-ink) outline-none placeholder:text-muted"
      />
    </label>
  );
}

/** The app bar: a solid band at a readable width, so the header anchors the page on a wide screen. */
export function AppBar({ children, search }: { children?: ReactNode; search?: { value: string; onChange: (value: string) => void } }) {
  return (
    <header className="sticky top-0 z-toolbar border-b border-(--lab-ink)/10 bg-(--lab-panel)/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <span className="flex items-center gap-2 font-serif text-heading3">
          <LabMark />
          <span className="hidden sm:inline">Library</span>
        </span>
        <div className="flex flex-1 items-center justify-end gap-1.5">
          {search !== undefined && <LabSearch {...search} className="mr-auto ml-4 w-full max-w-72" />}
          {children}
        </div>
        <Link to="/lab/library" search={(previous) => ({ samples: previous.samples ?? true, v: 6 })} className={BAR_BUTTON} title="Customize the look">
          <JlmrIconPalette size="small" />
          <span className="hidden md:inline">Look</span>
        </Link>
        <button type="button" className={BAR_BUTTON}>
          <JlmrIconSync size="small" />
          <span className="hidden md:inline">Sync</span>
        </button>
        <button
          type="button"
          className="flex h-control-sm items-center gap-1.5 rounded-sm bg-(--lab-accent) px-3 text-small font-semibold text-(--lab-accent-fg) hover:opacity-90"
        >
          <JlmrIconPlus size="small" />
          Add books
        </button>
      </div>
    </header>
  );
}

export function SectionTitle({ children, count, icon }: { children: ReactNode; count?: number; icon?: ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-2 font-serif text-heading2">
      {icon !== undefined && <span className="text-(--lab-accent)">{icon}</span>}
      {children}
      {count !== undefined && <span className="font-sans text-small font-normal text-muted">{count}</span>}
    </h2>
  );
}

export function lab_matches(book: LabBook, query: string): boolean {
  return book.title.toLowerCase().includes(query.trim().toLowerCase());
}
