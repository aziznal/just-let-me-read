// Shows the raw wheel events a browser sends, to find why the scroll step fails in Firefox (card 07).
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { JlmrIconChevronLeft } from "#/lib/design-tokens/icons/JlmrIconChevronLeft.tsx";
import { constants_readerWheel } from "#/modules/reader/constants.ts";

export const Route = createFileRoute("/_app/lab/wheel")({
  head: () => ({ meta: [{ title: "Wheel lab · Just Let Me Read" }] }),
  component: WheelLab,
});

type LoggedWheel = { id: number; mode: number; dx: number; dy: number; gapMs: number; notch: boolean };

const constants_wheelLab = {
  // The log keeps this many of the newest events.
  KEPT: 40,
  MODE_NAMES: ["pixel", "line", "page"],
} as const;

function WheelLab() {
  const area = useRef<HTMLDivElement>(null);
  const [events, setEvents] = useState<LoggedWheel[]>([]);
  // Read after mount, because the server render has no browser to name.
  const [browser, setBrowser] = useState("");
  useEffect(() => setBrowser(navigator.userAgent), []);

  // The listener is added by hand, so it can cancel the scroll the way the reader does.
  useEffect(() => {
    const element = area.current;
    if (element === null) return;
    let lastAt = 0;
    let id = 0;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const largest = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      // The reader's own test for a mouse wheel notch, from PageList.
      const notch =
        event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL ||
        (Number.isInteger(largest) && Math.abs(largest) >= constants_readerWheel.NOTCH_MIN_PX);
      const logged = { id: id++, mode: event.deltaMode, dx: event.deltaX, dy: event.deltaY, gapMs: Math.round(event.timeStamp - lastAt), notch };
      lastAt = event.timeStamp;
      setEvents((previous) => [logged, ...previous].slice(0, constants_wheelLab.KEPT));
    }
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-10 sm:px-6">
      <Link to="/lab" className="flex w-fit items-center gap-1 text-small text-muted hover:text-foreground">
        <JlmrIconChevronLeft size="small" />
        Lab
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-heading1">Wheel events</h1>
        <p className="text-muted">
          Turn the mouse wheel one notch at a time over the box, slowly, about five times. Then send a screenshot of the table.
        </p>
        <p className="text-small text-muted">{browser}</p>
      </header>
      <div ref={area} className="flex h-40 items-center justify-center rounded-md border-2 border-dashed border-border-strong bg-surface text-muted">
        Scroll here
      </div>
      <table className="w-full text-small tabular-nums">
        <thead className="text-left text-muted">
          <tr>
            <th className="py-1">Mode</th>
            <th>deltaX</th>
            <th>deltaY</th>
            <th>ms since last</th>
            <th>Counted as a notch</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} className="border-t border-border">
              <td className="py-1">{constants_wheelLab.MODE_NAMES[event.mode] ?? event.mode}</td>
              <td>{event.dx}</td>
              <td>{event.dy}</td>
              <td>{event.gapMs}</td>
              <td>{event.notch ? "yes" : "no"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
