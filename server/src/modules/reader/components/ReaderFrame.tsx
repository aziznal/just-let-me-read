import { type MouseEvent, type PointerEvent, type ReactNode, useRef, useState } from "react";

import { constants_toolbarAutoHide } from "#/modules/reader/constants.ts";

type ReaderFrameProps = {
  toolbar: ReactNode;
  /** Whether the pointer near the top of the screen shows the toolbar, as well as the center click. */
  revealOnHover: boolean;
  /** The pages and everything floating over the pages. */
  children: ReactNode;
};

/**
 * The reader's screen: the pages, with the toolbar floating over the top. The book opens with the
 * toolbar hidden. A click in the middle of the screen shows or hides the toolbar, as in Moon+ Reader.
 * The toolbar slides up out of view, so the page never moves when the toolbar shows or hides.
 */
export function ReaderFrame({ toolbar, revealOnHover, children }: ReaderFrameProps) {
  // Set by a center click.
  const [shown, setShown] = useState(false);
  // Set while the pointer is near the top of the screen, when hover reveal is on.
  const [near, setNear] = useState(false);
  const visible = shown || (revealOnHover && near);
  const toolbarBox = useRef<HTMLDivElement>(null);
  const pressedAt = useRef<{ x: number; y: number } | null>(null);

  function onPointerMove(event: PointerEvent) {
    if (!revealOnHover) return;
    const toolbarHeight = toolbarBox.current?.offsetHeight ?? 0;
    setNear(event.clientY <= toolbarHeight + constants_toolbarAutoHide.HOVER_REACH_PX);
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    if (pressedAt.current === null) return;
    const moved = Math.hypot(event.clientX - pressedAt.current.x, event.clientY - pressedAt.current.y);
    if (moved > constants_toolbarAutoHide.CLICK_MAX_MOVE_PX) return;
    // Only a click on the pages themselves toggles. The ribbon, notes and panels keep their clicks.
    if (!(event.target instanceof Element) || event.target.closest("[data-reader-pages]") === null) return;
    if (event.target.closest("button, a, input, [role=dialog]") !== null) return;
    if (!inCenter(event)) return;
    // While typing in the toolbar, a center click leaves the toolbar up.
    if (shown && toolbarBox.current?.contains(document.activeElement)) return;
    setShown(!shown);
  }

  return (
    <div
      className="relative h-screen overflow-hidden bg-surface"
      onPointerMove={onPointerMove}
      onPointerDown={(event) => (pressedAt.current = { x: event.clientX, y: event.clientY })}
      onClick={onClick}
    >
      <div className="absolute inset-0">{children}</div>
      <div
        ref={toolbarBox}
        className={`absolute inset-x-0 top-0 z-toolbar shadow-md motion-safe:transition-transform motion-safe:duration-200 ${visible ? "" : "-translate-y-full"}`}
        // A keyboard reader tabbing into the hidden toolbar brings the toolbar back.
        onFocusCapture={() => setShown(true)}
      >
        {toolbar}
      </div>
    </div>
  );
}

/** Whether a click landed in the middle of the frame, the part a center click uses. */
function inCenter(event: MouseEvent<HTMLDivElement>) {
  const frame = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - frame.left) / frame.width;
  const y = (event.clientY - frame.top) / frame.height;
  const margin = (1 - constants_toolbarAutoHide.CENTER_FRACTION) / 2;
  return x >= margin && x <= 1 - margin && y >= margin && y <= 1 - margin;
}
