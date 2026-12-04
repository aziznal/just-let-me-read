import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { type AxisMode, AxisModes } from "@jlmr/shared/modules/reader/types/axis-mode";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { Fragment, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import {
  constants_readerDrag,
  constants_readerLayout,
  constants_readerRender,
  constants_readerSettle,
  constants_readerWheel,
  constants_readerZoom,
} from "../constants.ts";
import { type PageSize, pageLayout_compute, pageLayout_rowAt } from "../page-layout.ts";
import {
  readingLocation_fromScroll,
  readingLocation_pageLeft,
  readingLocation_toScroll,
  type ScrollView,
} from "../reading-location.ts";

export type PageListHandle = {
  /** Scrolls so the top of the page at `pageIndex` (zero-based) sits at the top of the box. */
  goToPage: (pageIndex: number) => void;
  /**
   * Glides the zoom so the horizontal band from `left` to `right` (fractions of the page width)
   * fills the box width, and centers the band. The content at the top of the box stays put.
   */
  zoomToFit: (left: number, right: number) => void;
  /** Glides to zoom 1, the page column centered in the box. */
  zoomToCenter: () => void;
  /** Glides the zoom by `factor`, keeping the middle of the box in place. */
  zoomBy: (factor: number) => void;
  /** Shows `location`, with its zoom. */
  goToLocation: (location: Schema_ReadingLocation) => void;
};

type PageListProps = {
  pdf: PDFDocumentProxy;
  pageSizes: PageSize[];
  axisMode: AxisMode;
  /** Shows pages with inverted colors: light text on a dark page (PROJECT.md D5). */
  darkMode: boolean;
  /** How far one mouse wheel notch or arrow key moves the pages, in CSS px. Null keeps the browser's own step. */
  scrollStep: number | null;
  /** Whether a scroll step glides or moves at once. */
  smoothScroll: boolean;
  /** Every wheel event moves one scroll step, with no check for a trackpad. */
  forceWheelStep: boolean;
  /** Called with the zero-based index of the page at the top of the box, when that page changes. */
  onPageChange: (pageIndex: number) => void;
  /** Called with the zoom once a zoom settles. */
  onZoomChange: (zoom: number) => void;
  /** Where the pages open. Null opens the first page at zoom 1. */
  initialLocation: Schema_ReadingLocation | null;
  /** Called with the reading location each time the pages stop moving. */
  onLocationChange: (location: Schema_ReadingLocation) => void;
  /** Extra content drawn on one page, such as the bookmark ribbon. Scrolls and zooms with the page. */
  pageOverlay: PageOverlay | null;
  ref?: Ref<PageListHandle>;
};

/** A page's box inside the list, in CSS px at the shown zoom. */
export type PageRect = { top: number; left: number; width: number; height: number };

export type PageOverlay = { pageIndex: number; render: (rect: PageRect) => ReactNode };

type Glide = {
  /** The shown zoom when the glide started. */
  from: number;
  target: number;
  /** The box position, in CSS px, that keeps showing the same point of the book. */
  anchorX: number;
  anchorY: number;
  /** The point's horizontal place as a fraction of the page width, moving from one value to the other over the glide. */
  fractionFrom: number;
  fractionTo: number;
  /** The point's distance from the top of the list, at zoom 1. */
  contentY: number;
  frame: number | null;
};

const ARROW_DIRECTIONS: Partial<Record<string, readonly [x: number, y: number]>> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

type Drag = {
  pointerId: number;
  startX: number;
  startY: number;
  scrollLeft: number;
  scrollTop: number;
  /** The axis an Auto mode drag moves along. Null until the pointer has moved far enough to pick one. */
  axis: "x" | "y" | null;
  /** Recent scroll positions with their times, for the speed of a throw. */
  samples: { at: number; left: number; top: number }[];
};

type Throw = {
  startedAt: number;
  /** Where the throw comes to rest. */
  left: number;
  top: number;
  /** The distance left to travel when the throw started. An axis that reaches an edge drops to 0. */
  amplitudeX: number;
  amplitudeY: number;
  frame: number;
};

// Every page of a book in one tall column inside a scrolling box. The browser scrolls the box, so
// the wheel, the trackpad, the scrollbars and the keyboard all work as on any page. A mouse drag
// moves the pages too. Zoom resizes the pages and moves the scroll position so the point under the
// pointer stays put, gliding over a few frames. Only pages near the screen keep a drawn canvas.
export function PageList({
  pdf,
  pageSizes,
  axisMode,
  darkMode,
  scrollStep,
  smoothScroll,
  forceWheelStep,
  onPageChange,
  onZoomChange,
  initialLocation,
  onLocationChange,
  pageOverlay,
  ref,
}: PageListProps) {
  const box = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<{ width: number; height: number } | null>(null);
  const [zoom, setZoom] = useState(initialLocation?.zoom ?? 1);
  // Pages re-render sharper only once a zoom rests, so a pinch never redraws every frame.
  const [renderZoom, setRenderZoom] = useState(zoom);
  const [scrollTop, setScrollTop] = useState(0);
  // The scroll position to apply once the next layout with the new zoom is on screen.
  const pendingScroll = useRef<{ left: number; top: number } | null>(null);
  const reportedPage = useRef(-1);
  const opened = useRef(false);
  const gesture = useRef<{ axis: "x" | "y"; lastAt: number } | null>(null);
  const glide = useRef<Glide | null>(null);
  const drag = useRef<Drag | null>(null);
  // Where a smooth scroll step is heading. Null while no step glides.
  const stepGlide = useRef<{ left: number; top: number; frame: number } | null>(null);
  const throwing = useRef<Throw | null>(null);
  const [dragging, setDragging] = useState(false);
  // The listeners below outlive renders, so they read the latest props through a ref.
  const latest = useRef({ onPageChange, onZoomChange, onLocationChange, axisMode, scrollStep, smoothScroll, forceWheelStep });
  useEffect(() => {
    latest.current = { onPageChange, onZoomChange, onLocationChange, axisMode, scrollStep, smoothScroll, forceWheelStep };
  });

  const columnWidth = Math.min(viewport?.width ?? 0, constants_readerLayout.MAX_COLUMN_WIDTH);
  const layout = pageLayout_compute(pageSizes, columnWidth);
  const view: ScrollView = { columnWidth, viewportWidth: viewport?.width ?? 0, viewportHeight: viewport?.height ?? 0, zoom };
  const pageWidth = columnWidth * zoom;
  const pageLeft = readingLocation_pageLeft(view);
  const contentWidth = Math.max(view.viewportWidth, pageWidth);
  const contentHeight = ((layout.offsets.at(-1) ?? 0) + (layout.heights.at(-1) ?? 0)) * zoom;

  // The geometry of the last committed render, for listeners and the imperative handle. This effect
  // comes before every other layout effect, so each one reads the geometry of its own render.
  const geometry = useRef({ layout, view });
  useLayoutEffect(() => {
    geometry.current = { layout, view };
  });

  useLayoutEffect(() => {
    const element = box.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => {
      setViewport({ width: element.clientWidth, height: element.clientHeight });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function clampZoom(value: number) {
    return Math.min(Math.max(value, constants_readerZoom.MIN), constants_readerZoom.MAX);
  }

  /** Changes the zoom and scrolls to where `scrollFor` says, once the new layout is on screen. */
  function zoomTo(nextZoom: number, scrollFor: (nextView: ScrollView) => { left: number; top: number }) {
    const next = clampZoom(nextZoom);
    pendingScroll.current = scrollFor({ ...geometry.current.view, zoom: next });
    // The shown pages are picked from the scroll position. Setting the new position in the same
    // render keeps the pages on screen mounted, so their canvases never redraw from blank.
    setScrollTop(pendingScroll.current.top);
    setZoom(next);
  }

  /** Starts a glide to `next.target`, replacing any glide still running. */
  function glideTo(next: Omit<Glide, "from" | "frame">) {
    stopGlide();
    stopThrow();
    glide.current = {
      ...next,
      target: clampZoom(next.target),
      from: geometry.current.view.zoom,
      frame: requestAnimationFrame(glideStep),
    };
  }

  function stopGlide() {
    if (glide.current?.frame != null) cancelAnimationFrame(glide.current.frame);
    glide.current = null;
  }

  // One animation frame of a glide. The zoom moves in log steps, so zooming in and zooming out
  // feel the same speed. flushSync draws the frame's layout before the next frame reads it.
  // Docs: https://react.dev/reference/react-dom/flushSync
  function glideStep() {
    const current = glide.current;
    if (current === null) return;
    const shown = geometry.current.view.zoom;
    const gap = Math.log(current.target / shown);
    const done = Math.abs(gap) < Math.log1p(constants_readerZoom.GLIDE_DONE_RATIO);
    const next = done ? current.target : shown * Math.exp(gap * constants_readerZoom.GLIDE_FRACTION);
    const total = Math.log(current.target / current.from);
    const progress = total === 0 ? 1 : Math.log(next / current.from) / total;
    const fraction = current.fractionFrom + (current.fractionTo - current.fractionFrom) * progress;
    flushSync(() =>
      zoomTo(next, (nextView) => ({
        left: fraction * nextView.columnWidth * nextView.zoom + readingLocation_pageLeft(nextView) - current.anchorX,
        top: current.contentY * nextView.zoom - current.anchorY,
      })),
    );
    if (done) glide.current = null;
    else current.frame = requestAnimationFrame(glideStep);
  }

  /** Moves the pages by one scroll step. A smooth step glides, and steps in quick succession add up. */
  function scrollByStep(dx: number, dy: number) {
    const element = box.current;
    if (element === null) return;
    stopThrow();
    if (!latest.current.smoothScroll) {
      element.scrollLeft += dx;
      element.scrollTop += dy;
      return;
    }
    const from = stepGlide.current ?? { left: element.scrollLeft, top: element.scrollTop };
    const left = Math.min(Math.max(from.left + dx, 0), element.scrollWidth - element.clientWidth);
    const top = Math.min(Math.max(from.top + dy, 0), element.scrollHeight - element.clientHeight);
    stepGlide.current = { left, top, frame: stepGlide.current?.frame ?? requestAnimationFrame(stepGlideFrame) };
  }

  function stepGlideFrame() {
    const element = box.current;
    const current = stepGlide.current;
    if (element === null || current === null) return;
    const dx = current.left - element.scrollLeft;
    const dy = current.top - element.scrollTop;
    // The browser rounds scroll positions to whole pixels, so a move under one pixel would never
    // land. The glide finishes in one move instead of pulling against the reader's own scrolling.
    const fraction = constants_readerWheel.STEP_GLIDE_FRACTION;
    if (Math.abs(dx * fraction) < 1 && Math.abs(dy * fraction) < 1) {
      element.scrollLeft = current.left;
      element.scrollTop = current.top;
      stepGlide.current = null;
      return;
    }
    element.scrollLeft += dx * fraction;
    element.scrollTop += dy * fraction;
    current.frame = requestAnimationFrame(stepGlideFrame);
  }

  function stopStepGlide() {
    if (stepGlide.current !== null) cancelAnimationFrame(stepGlide.current.frame);
    stepGlide.current = null;
  }

  // A released drag keeps moving and eases to a stop, after Ariya Hidayat's kinetic scrolling: the
  // throw travels the release speed times a fixed time, and the distance left shrinks exponentially.
  // Docs: https://ariya.io/2013/11/javascript-kinetic-scrolling-part-2
  function startThrow(samples: Drag["samples"], releasedAt: number) {
    const element = box.current;
    const last = samples.at(-1);
    if (element === null || last === undefined || !latest.current.smoothScroll) return;
    // A drag that rested before the release throws nothing.
    if (releasedAt - last.at > constants_readerDrag.THROW_REST_MS) return;
    const first = samples[0] ?? last;
    const elapsed = last.at - first.at;
    if (elapsed <= 0) return;
    const speedX = (last.left - first.left) / elapsed;
    const speedY = (last.top - first.top) / elapsed;
    if (Math.hypot(speedX, speedY) < constants_readerDrag.THROW_MIN_SPEED) return;
    const amplitudeX = speedX * constants_readerDrag.THROW_DISTANCE_MS;
    const amplitudeY = speedY * constants_readerDrag.THROW_DISTANCE_MS;
    throwing.current = {
      startedAt: performance.now(),
      left: element.scrollLeft + amplitudeX,
      top: element.scrollTop + amplitudeY,
      amplitudeX,
      amplitudeY,
      frame: requestAnimationFrame(throwFrame),
    };
  }

  function throwFrame(now: number) {
    const element = box.current;
    const current = throwing.current;
    if (element === null || current === null) return;
    const decay = Math.exp(-(now - current.startedAt) / constants_readerDrag.THROW_TIME_CONSTANT_MS);
    const restX = current.amplitudeX * decay;
    const restY = current.amplitudeY * decay;
    if (Math.abs(restX) < 0.5 && Math.abs(restY) < 0.5) {
      throwing.current = null;
      return;
    }
    element.scrollLeft = current.left - restX;
    element.scrollTop = current.top - restY;
    // The box clamps scrolling at its edges. An axis the box did not scroll as far as asked stops there.
    if (Math.abs(element.scrollLeft - (current.left - restX)) > 1) current.amplitudeX = 0;
    if (Math.abs(element.scrollTop - (current.top - restY)) > 1) current.amplitudeY = 0;
    current.frame = requestAnimationFrame(throwFrame);
  }

  function stopThrow() {
    if (throwing.current !== null) cancelAnimationFrame(throwing.current.frame);
    throwing.current = null;
  }

  useEffect(() => {
    return () => {
      stopGlide();
      stopStepGlide();
      stopThrow();
    };
  }, []);

  function showLocation(location: Schema_ReadingLocation) {
    stopGlide();
    stopStepGlide();
    stopThrow();
    zoomTo(location.zoom, (nextView) =>
      readingLocation_toScroll(geometry.current.layout, nextView, { ...location, zoom: nextView.zoom }),
    );
  }

  // Opens at the initial location once the box has a size.
  useLayoutEffect(() => {
    if (viewport === null || opened.current) return;
    opened.current = true;
    if (initialLocation !== null) showLocation(initialLocation);
    // The initial location only matters when the pages open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewport]);

  // Applies a pending scroll after React drew the pages at the new zoom. The effect runs after every
  // render, and sets state only when a zoom left a scroll pending, so no update loop can start.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const element = box.current;
    const scroll = pendingScroll.current;
    if (element === null || scroll === null) return;
    pendingScroll.current = null;
    element.scrollLeft = scroll.left;
    element.scrollTop = scroll.top;
    setScrollTop(element.scrollTop);
  });

  useEffect(() => {
    const timer = setTimeout(() => setRenderZoom(zoom), constants_readerRender.SETTLE_MS);
    return () => clearTimeout(timer);
  }, [zoom]);

  // Reports the location once scrolling and zooming rest.
  useEffect(() => {
    const element = box.current;
    if (element === null || viewport === null) return;
    const timer = setTimeout(() => {
      const { layout: currentLayout, view: currentView } = geometry.current;
      latest.current.onLocationChange(
        readingLocation_fromScroll(currentLayout, currentView, { left: element.scrollLeft, top: element.scrollTop }),
      );
      latest.current.onZoomChange(currentView.zoom);
    }, constants_readerSettle.MS);
    return () => clearTimeout(timer);
  }, [scrollTop, zoom, viewport]);

  // ctrl+wheel and cmd+wheel zoom. A trackpad pinch arrives as ctrl+wheel in Chrome, Edge and Firefox. A plain
  // wheel scrolls, held to one axis unless the pan mode is free. React's onWheel is passive and
  // cannot cancel the browser's own zoom or scroll, so the listener is added by hand.
  // Docs: https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event
  useEffect(() => {
    const element = box.current;
    if (element === null) return;

    function onWheel(event: WheelEvent) {
      const target = box.current;
      if (target === null) return;
      stopThrow();
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? constants_readerWheel.LINE_PX : 1;

      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        const rect = target.getBoundingClientRect();
        const pointerX = event.clientX - rect.left;
        const pointerY = event.clientY - rect.top;
        const { view: currentView } = geometry.current;
        const pageFractionX =
          (target.scrollLeft + pointerX - readingLocation_pageLeft(currentView)) /
          (currentView.columnWidth * currentView.zoom);
        // A wheel event during a glide moves the glide's target, so fast notches add up.
        const fromZoom = glide.current?.target ?? currentView.zoom;
        glideTo({
          target: fromZoom * Math.exp(-event.deltaY * unit * constants_readerZoom.WHEEL_STEP),
          anchorX: pointerX,
          anchorY: pointerY,
          fractionFrom: pageFractionX,
          fractionTo: pageFractionX,
          contentY: (target.scrollTop + pointerY) / currentView.zoom,
        });
        return;
      }

      const mode = latest.current.axisMode;
      const step = latest.current.scrollStep;
      let dx = event.deltaX * unit;
      let dy = event.deltaY * unit;
      // A mouse wheel notch moves by the scroll step. A trackpad keeps its own scrolling (card 05 W27).
      const largest = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      const notch =
        latest.current.forceWheelStep ||
        event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL ||
        (Number.isInteger(largest) && Math.abs(largest) >= constants_readerWheel.NOTCH_MIN_PX);
      const stepped = notch && step !== null;
      if (mode === AxisModes.Free && !stepped) return;
      event.preventDefault();
      if (mode === AxisModes.Auto) {
        const now = event.timeStamp;
        if (gesture.current === null || now - gesture.current.lastAt > constants_readerWheel.GESTURE_GAP_MS) {
          gesture.current = { axis: Math.abs(dx) > Math.abs(dy) ? "x" : "y", lastAt: now };
        }
        gesture.current.lastAt = now;
        if (gesture.current.axis === "x") dy = 0;
        else dx = 0;
      }
      if (mode === AxisModes.Horizontal) dy = 0;
      if (mode === AxisModes.Vertical) dx = 0;
      if (stepped) {
        scrollByStep(Math.sign(dx) * step, Math.sign(dy) * step);
        return;
      }
      target.scrollLeft += dx;
      target.scrollTop += dy;
    }

    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
    // The listener reads everything that changes through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useImperativeHandle(ref, () => ({
    goToPage: (pageIndex) => {
      stopThrow();
      const offset = geometry.current.layout.offsets[pageIndex];
      // The browser rounds scrollTop down to a whole pixel. Rounding up keeps the top inside the page,
      // instead of a fraction of a pixel above it on the page before.
      if (offset !== undefined) box.current?.scrollTo({ top: Math.ceil(offset * geometry.current.view.zoom) });
    },
    zoomToFit: (left, right) => {
      const element = box.current;
      if (element === null) return;
      const { view: currentView } = geometry.current;
      glideTo({
        target: currentView.viewportWidth / (currentView.columnWidth * (right - left)),
        anchorX: currentView.viewportWidth / 2,
        anchorY: 0,
        fractionFrom:
          (element.scrollLeft + currentView.viewportWidth / 2 - readingLocation_pageLeft(currentView)) /
          (currentView.columnWidth * currentView.zoom),
        fractionTo: (left + right) / 2,
        contentY: element.scrollTop / currentView.zoom,
      });
    },
    zoomToCenter: () => {
      const element = box.current;
      if (element === null) return;
      const { view: currentView } = geometry.current;
      glideTo({
        target: 1,
        anchorX: currentView.viewportWidth / 2,
        anchorY: 0,
        fractionFrom:
          (element.scrollLeft + currentView.viewportWidth / 2 - readingLocation_pageLeft(currentView)) /
          (currentView.columnWidth * currentView.zoom),
        fractionTo: 0.5,
        contentY: element.scrollTop / currentView.zoom,
      });
    },
    zoomBy: (factor) => {
      const element = box.current;
      if (element === null) return;
      const { view: currentView } = geometry.current;
      const middleFraction =
        (element.scrollLeft + currentView.viewportWidth / 2 - readingLocation_pageLeft(currentView)) /
        (currentView.columnWidth * currentView.zoom);
      glideTo({
        target: (glide.current?.target ?? currentView.zoom) * factor,
        anchorX: currentView.viewportWidth / 2,
        anchorY: currentView.viewportHeight / 2,
        fractionFrom: middleFraction,
        fractionTo: middleFraction,
        contentY: (element.scrollTop + currentView.viewportHeight / 2) / currentView.zoom,
      });
    },
    goToLocation: showLocation,
  }));

  const firstRow = pageLayout_rowAt(layout, scrollTop / zoom);
  const lastRow = pageLayout_rowAt(layout, (scrollTop + (viewport?.height ?? 0)) / zoom);
  const first = Math.max(0, firstRow - constants_readerLayout.OVERSCAN_PAGES);
  const last = Math.min(pageSizes.length - 1, lastRow + constants_readerLayout.OVERSCAN_PAGES);

  useEffect(() => {
    if (firstRow === reportedPage.current) return;
    reportedPage.current = firstRow;
    latest.current.onPageChange(firstRow);
  }, [firstRow]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    // A press on the box itself is a press on its scrollbar, which the browser handles.
    if (event.pointerType !== "mouse" || event.button !== 0 || event.target === event.currentTarget) return;
    stopGlide();
    stopStepGlide();
    stopThrow();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: event.currentTarget.scrollLeft,
      scrollTop: event.currentTarget.scrollTop,
      axis: null,
      samples: [],
    };
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (current === null || current.pointerId !== event.pointerId) return;
    let dx = event.clientX - current.startX;
    let dy = event.clientY - current.startY;
    if (axisMode === AxisModes.Auto) {
      if (current.axis === null && Math.hypot(dx, dy) >= constants_readerDrag.AXIS_PICK_PX) {
        current.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }
      if (current.axis === null) return;
      if (current.axis === "x") dy = 0;
      else dx = 0;
    }
    if (axisMode === AxisModes.Horizontal) dy = 0;
    if (axisMode === AxisModes.Vertical) dx = 0;
    event.currentTarget.scrollLeft = current.scrollLeft - dx;
    event.currentTarget.scrollTop = current.scrollTop - dy;
    current.samples.push({
      at: event.timeStamp,
      left: event.currentTarget.scrollLeft,
      top: event.currentTarget.scrollTop,
    });
    // Only the last moments of a drag set the throw speed.
    while ((current.samples[0]?.at ?? event.timeStamp) < event.timeStamp - constants_readerDrag.THROW_SAMPLE_MS) {
      current.samples.shift();
    }
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    if (event.type === "pointerup") startThrow(drag.current.samples, event.timeStamp);
    drag.current = null;
    setDragging(false);
  }

  // The arrow keys move by the scroll step, held to the pan mode's axis. Without a step the browser
  // scrolls by its own amount.
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    stopThrow();
    if (scrollStep === null) return;
    const direction = ARROW_DIRECTIONS[event.key];
    if (direction === undefined) return;
    event.preventDefault();
    const [x, y] = direction;
    if ((x !== 0 && axisMode === AxisModes.Vertical) || (y !== 0 && axisMode === AxisModes.Horizontal)) return;
    scrollByStep(x * scrollStep, y * scrollStep);
  }

  const rows = [];
  if (viewport !== null) {
    for (let index = first; index <= last; index++) {
      const size = pageSizes[index];
      const offset = layout.offsets[index];
      if (size === undefined || offset === undefined) continue;
      const rect = { top: offset * zoom, left: pageLeft, width: pageWidth, height: (pageWidth * size.height) / size.width };
      rows.push(
        <PageCanvas
          key={index}
          pdf={pdf}
          pageIndex={index}
          size={size}
          renderWidth={columnWidth * renderZoom}
          darkMode={darkMode}
          style={rect}
        />,
      );
      if (pageOverlay?.pageIndex === index) rows.push(<Fragment key={`overlay-${index}`}>{pageOverlay.render(rect)}</Fragment>);
    }
  }

  return (
    <div
      ref={box}
      // Popups over the pages, such as the bookmark card, stay inside this box.
      data-reader-pages
      // The box takes keyboard focus, so the arrow keys and Page Down scroll the pages.
      tabIndex={0}
      className={`h-full w-full overflow-auto outline-none select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
    >
      <div className="relative" style={{ width: contentWidth, height: contentHeight }}>
        {rows}
      </div>
    </div>
  );
}

type PageCanvasProps = {
  pdf: PDFDocumentProxy;
  pageIndex: number;
  size: PageSize;
  /** The page width in CSS px to draw at. The canvas holds that many device pixels per CSS px. */
  renderWidth: number;
  darkMode: boolean;
  style: { top: number; left: number; width: number; height: number };
};

function PageCanvas({ pdf, pageIndex, size, renderWidth, darkMode, style }: PageCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    if (element === null || renderWidth <= 0) return;
    let task: RenderTask | null = null;
    let cancelled = false;

    (async () => {
      const page = await pdf.getPage(pageIndex + 1);
      if (cancelled) return;
      const aspect = size.height / size.width;
      // A page bitmap stays under the pixel cap, so a deep zoom on a large page cannot run out of memory.
      const widthPx = Math.min(
        renderWidth * window.devicePixelRatio,
        Math.sqrt(constants_readerRender.MAX_PIXELS / aspect),
      );
      const viewport = page.getViewport({ scale: widthPx / size.width });
      // Draws into a spare canvas and copies the result over, so the old bitmap stays on screen
      // until the sharper one is ready.
      const scratch = document.createElement("canvas");
      scratch.width = Math.floor(viewport.width);
      scratch.height = Math.floor(viewport.height);
      task = page.render({ canvas: scratch, viewport });
      await task.promise;
      if (cancelled) return;
      element.width = scratch.width;
      element.height = scratch.height;
      element.getContext("2d")?.drawImage(scratch, 0, 0);
    })().catch((error: unknown) => {
      // A cancelled render rejects on purpose.
      if (!cancelled) console.warn(`Drawing page ${pageIndex + 1} failed`, error);
    });

    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [pdf, pageIndex, size, renderWidth]);

  return (
    <canvas
      ref={canvas}
      className="absolute bg-paper"
      style={{ ...style, filter: darkMode ? "invert(1) hue-rotate(180deg)" : undefined }}
    />
  );
}
