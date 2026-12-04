// The lab index: one link per running experiment, so no lab URL has to be typed.
import { createFileRoute, Link } from "@tanstack/react-router";

import { JlmrIconChevronRight } from "#/lib/design-tokens/icons/JlmrIconChevronRight.tsx";
import { JlmrIconLibrary } from "#/lib/design-tokens/icons/JlmrIconLibrary.tsx";

export const Route = createFileRoute("/_app/lab/")({
  head: () => ({ meta: [{ title: "Lab · Just Let Me Read" }] }),
  component: LabIndex,
});

const constants_labIndex = {
  // One entry per running lab. A lab leaves this list when the owner picks a design and the lab is deleted.
  EXPERIMENTS: [
    {
      to: "/lab/toolbar",
      name: "Reader toolbar",
      card: "Card 07",
      description: "Toolbar designs, each in the real reader with a real book.",
    },
    {
      to: "/lab/wheel",
      name: "Wheel events",
      card: "Card 07",
      description: "The raw mouse wheel events this browser sends, to find why the scroll step fails in Firefox.",
    },
  ],
} as const;

function LabIndex() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-10 sm:px-6">
      <Link to="/" className="flex w-fit items-center gap-1.5 text-small text-muted hover:text-foreground">
        <JlmrIconLibrary size="small" />
        Library
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-heading1">Lab</h1>
        <p className="text-muted">Design experiments to try before one goes into the app.</p>
      </header>
      <ul className="flex flex-col gap-3">
        {constants_labIndex.EXPERIMENTS.map((experiment) => (
          <li key={experiment.to}>
            <Link
              to={experiment.to}
              className="flex items-center gap-4 rounded-md border border-border bg-raised p-4 shadow-sm transition-colors duration-fast hover:border-accent"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-heading4">{experiment.name}</span>
                  <span className="text-small text-muted">{experiment.card}</span>
                </span>
                <span className="text-small text-muted">{experiment.description}</span>
              </span>
              <JlmrIconChevronRight size="small" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
