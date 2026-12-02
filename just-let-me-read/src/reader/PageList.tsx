import { Image } from "expo-image";
import { type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { PixelRatio, StyleSheet, View } from "react-native";
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";

import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { type AxisMode, AxisModes } from "@jlmr/shared/modules/reader/types/axis-mode";

import type { PageSize } from "../../modules/pdf-pages";
import { computeRowLayout, PAGE_GAP, rowAt } from "./pageLayout";
import {
  locationFromTransform,
  transformFromLocation,
} from "./readingLocation";
import { requestRender, setFocusPage } from "./renderQueue";

// Zoom 1 fits a page to the viewport width. Below 1, pages shrink and sit centered.
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 8;

// Largest page bitmap we ask Kotlin for: 16 megapixels, 64 MB. Android refuses to draw a
// bitmap over 100 MB, and a 4096 px wide book page is just over that. Rendering only the
// visible part of a page (tiles) would lift this cap, and is a later step.
const MAX_RENDER_PIXELS = 4096 * 4096;

// Pages kept mounted above and below the screen, so a short scroll never shows a blank page.
const OVERSCAN_PAGES = 1;

// Duration of preset zooms and of the snap back into bounds after a pinch.
const SETTLE_MS = 200;

// A center tap counts only in the middle of the viewport: this fraction of the width and of the height.
const CENTER_TAP_FRACTION = 1 / 3;
// A finger that moves further than this, in dp, is starting a pan, so the tap fails.
const TAP_MAX_DISTANCE = 10;

/**
 * Which directions a swipe may move the pages.
 * - `free`: any direction, diagonals included.
 * - `auto`: one axis per swipe, picked from the swipe's first movement.
 * - `horizontal`: left and right only.
 * - `vertical`: up and down only.
 */

export type PageListHandle = {
  /** Scrolls so the top of the page at `pageIndex` (zero-based) sits at the top of the viewport. */
  goToPage: (pageIndex: number) => void;
  /**
   * Zooms so the horizontal band from `left` to `right` (fractions of the page width, 0 to 1)
   * fills the viewport width, and centers the band. The content at the top of the viewport
   * stays put. `zoomToFit(0, 1)` is zoom 1.
   */
  zoomToFit: (left: number, right: number) => void;
  /** Shows `location`, with its zoom. */
  goToLocation: (location: Schema_ReadingLocation) => void;
};

type PageListProps = {
  bookUri: string;
  pageSizes: PageSize[];
  /** Width of the viewport in dp. At zoom 1, each page is this wide. */
  width: number;
  axisMode: AxisMode;
  /** Shows pages with inverted colors: light text on a dark page. */
  darkMode: boolean;
  /** Called with the zero-based index of the page at the top of the viewport, when that page changes. */
  onPageChange: (pageIndex: number) => void;
  /** Called with the zoom once a pinch or preset settles. */
  onZoomChange: (zoom: number) => void;
  /** Where the pages open. Null opens the first page at zoom 1. */
  initialLocation: Schema_ReadingLocation | null;
  /** Called with the reading location each time the pages stop moving. */
  onLocationChange: (location: Schema_ReadingLocation) => void;
  /** Extra content drawn on one page, such as the bookmark ribbon. Pans and zooms with the page. */
  pageOverlay: PageOverlay | null;
  /** Called on a tap in the middle of the viewport, which shows or hides the toolbar. */
  onCenterTap: () => void;
  ref?: Ref<PageListHandle>;
};

/** A page's box inside the content, in dp at zoom 1. */
export type PageRect = { top: number; left: number; width: number; height: number };

export type PageOverlay = { pageIndex: number; render: (rect: PageRect) => ReactNode };

// Every page of a book in one tall column, with pinch zoom and panning.
//
// Pages lay out once, at zoom 1. Zoom and pan are one transform on the content, held in three
// UI-thread values: a point at (x, y) in the content shows on screen at
// (offsetX + zoom * x, offsetY + zoom * y). Gestures write those values on the UI thread.
// The layout never changes during or after a zoom, so nothing can land a frame late.
//
// When a zoom settles, pages re-render at a sharper resolution. The new bitmap replaces the
// old one at the same size in the layout, so the swap shows no movement.
export function PageList({
  bookUri,
  pageSizes,
  width,
  axisMode,
  darkMode,
  onPageChange,
  onZoomChange,
  initialLocation,
  onLocationChange,
  pageOverlay,
  onCenterTap,
  ref,
}: PageListProps) {
  const layout = computeRowLayout(pageSizes, width);
  const contentHeight = layout.offsets.at(-1)! + layout.heights.at(-1)!;

  // Rows on screen, from the transform. Only these rows (plus overscan) stay mounted.
  const [visibleRows, setVisibleRows] = useState({ first: 0, last: 0 });
  const [renderZoom, setRenderZoom] = useState(1);
  const reportedPage = useRef(0);

  // The transform, on the UI thread.
  const zoom = useSharedValue(1);
  const offsetX = useSharedValue(0);
  const offsetY = useSharedValue(0);
  const viewportWidth = useSharedValue(0);
  const viewportHeight = useSharedValue(0);

  // Gesture state, on the UI thread.
  const startZoom = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const startFocalX = useSharedValue(0);
  const startFocalY = useSharedValue(0);
  const panAxis = useSharedValue<"x" | "y" | "both">("both");
  // Set when a pinch starts during a pan. The pan then ignores the rest of its movement,
  // because the pinch moved the content under the finger.
  const panInterrupted = useSharedValue(false);
  // Set once the first layout has applied initialLocation.
  const opened = useSharedValue(false);
  // Where the pages last settled, kept so a rotation can restore it (keepLocation).
  const settledLocation = useSharedValue<Schema_ReadingLocation | null>(null);
  // The band of the last preset zoom, until a pinch picks a zoom of its own.
  const preset = useSharedValue<{ left: number; right: number } | null>(null);

  // Preset animation, on the UI thread. One value runs from 0 to 1, and a reaction below
  // moves the transform from glideFrom to glideTo in step with it.
  const glide = useSharedValue(1);
  const glideFrom = useSharedValue({ zoom: 1, x: 0, y: 0 });
  const glideTo = useSharedValue({ zoom: 1, x: 0, y: 0 });

  // The range each offset may take at a given zoom. Content narrower or shorter than the
  // viewport sits centered horizontally and at the top vertically.
  function boundsAt(atZoom: number) {
    "worklet";
    const shownWidth = width * atZoom;
    const shownHeight = contentHeight * atZoom;
    const centeredX = (width - shownWidth) / 2;
    return {
      minX: shownWidth <= width ? centeredX : width - shownWidth,
      maxX: shownWidth <= width ? centeredX : 0,
      minY: Math.min(0, viewportHeight.get() - shownHeight),
      maxY: 0,
    };
  }

  function stopMotion() {
    "worklet";
    cancelAnimation(zoom);
    cancelAnimation(offsetX);
    cancelAnimation(offsetY);
    cancelAnimation(glide);
  }

  function settleZoom(settledZoom: number) {
    setRenderZoom(renderZoomFor(settledZoom));
    onZoomChange(settledZoom);
  }

  // The offsetX that centers a band (fractions of the page width) in the viewport.
  function bandCenteredX(left: number, right: number, atZoom: number) {
    "worklet";
    return width / 2 - atZoom * width * ((left + right) / 2);
  }

  function rememberLocation() {
    "worklet";
    settledLocation.set(
      locationFromTransform(layout, width, viewportHeight.get(), zoom.get(), offsetX.get(), offsetY.get()),
    );
  }

  function sendLocation() {
    "worklet";
    scheduleOnRN(
      onLocationChange,
      locationFromTransform(layout, width, viewportHeight.get(), zoom.get(), offsetX.get(), offsetY.get()),
    );
  }

  // Runs once the pages stop moving, never per frame, so the JS side gets one call per pan,
  // fling, pinch, preset, or page jump.
  function reportLocation() {
    "worklet";
    rememberLocation();
    sendLocation();
  }

  function goToPageOnUI(pageIndex: number) {
    "worklet";
    const index = clamp(pageIndex, 0, layout.offsets.length - 1);
    const bounds = boundsAt(zoom.get());
    stopMotion();
    offsetY.set(
      clamp(-(layout.offsets[index] ?? 0) * zoom.get(), bounds.minY, bounds.maxY),
    );
    reportLocation();
  }

  function applyLocation(location: Schema_ReadingLocation) {
    "worklet";
    const targetZoom = clamp(location.zoom, MIN_ZOOM, MAX_ZOOM);
    const target = transformFromLocation(layout, width, viewportHeight.get(), {
      ...location,
      zoom: targetZoom,
    });
    const bounds = boundsAt(targetZoom);
    stopMotion();
    zoom.set(targetZoom);
    offsetX.set(clamp(target.offsetX, bounds.minX, bounds.maxX));
    offsetY.set(clamp(target.offsetY, bounds.minY, bounds.maxY));
    scheduleOnRN(settleZoom, targetZoom);
  }

  // A rotation changes the width, and every offset with it. This puts the content that sat under
  // the reading line back under the reading line, and re-applies the last preset zoom. The location
  // comes from where the pages last settled and is never re-read after a rotation, so rotating
  // back and forth lands on the same spot even when the bounds clamp one of the rotations.
  //
  // Called on the new layout and on the new width, because either can arrive first. Each call
  // reads the same remembered location, so the last call wins.
  function keepLocation() {
    "worklet";
    const location = settledLocation.get();
    if (location === null) return;
    const band = preset.get();
    const targetZoom =
      band === null ? zoom.get() : clamp(1 / (band.right - band.left), MIN_ZOOM, MAX_ZOOM);
    const target = transformFromLocation(layout, width, viewportHeight.get(), { ...location, zoom: targetZoom });
    const targetX =
      band === null ? target.offsetX : bandCenteredX(band.left, band.right, targetZoom);
    const bounds = boundsAt(targetZoom);
    stopMotion();
    zoom.set(targetZoom);
    offsetX.set(clamp(targetX, bounds.minX, bounds.maxX));
    offsetY.set(clamp(target.offsetY, bounds.minY, bounds.maxY));
    scheduleOnRN(settleZoom, targetZoom);
    sendLocation();
  }

  // keepLocation reads `layout` and `width` from the render that scheduled it, so it runs again
  // once a new width has rendered. The function is new on every render, so it stays out of the
  // dependencies.
  useEffect(() => {
    scheduleOnUI(keepLocation);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  // The first layout gives the viewport height, which the bounds need, so the initial location
  // waits for the first layout. A later layout with a new width is a rotation. A new height
  // alone, such as the keyboard opening, leaves the pages where they are.
  function applyViewportSize(newWidth: number, newHeight: number) {
    "worklet";
    const widthChanged = newWidth !== viewportWidth.get();
    viewportWidth.set(newWidth);
    viewportHeight.set(newHeight);
    if (opened.get()) {
      if (widthChanged) keepLocation();
      return;
    }
    opened.set(true);
    if (initialLocation !== null) applyLocation(initialLocation);
    rememberLocation();
  }

  function goToLocationOnUI(location: Schema_ReadingLocation) {
    "worklet";
    preset.set(null);
    applyLocation(location);
    reportLocation();
  }

  function zoomToFitOnUI(left: number, right: number) {
    "worklet";
    const targetZoom = clamp(1 / (right - left), MIN_ZOOM, MAX_ZOOM);
    const bounds = boundsAt(targetZoom);
    preset.set({ left, right });
    // Center the band. When the zoom hits MAX_ZOOM, the band stays narrower than the viewport.
    const targetX = bandCenteredX(left, right, targetZoom);
    const topContentY = -offsetY.get() / zoom.get();
    const targetY = -topContentY * targetZoom;
    stopMotion();
    glideFrom.set({ zoom: zoom.get(), x: offsetX.get(), y: offsetY.get() });
    glideTo.set({
      zoom: targetZoom,
      x: clamp(targetX, bounds.minX, bounds.maxX),
      y: clamp(targetY, bounds.minY, bounds.maxY),
    });
    glide.set(0);
    glide.set(
      withTiming(1, { duration: SETTLE_MS }, (finished) => {
        "worklet";
        if (!finished) return;
        // This callback runs before the reaction below applies the last frame. Apply the
        // last frame here, so the location report sees the final spot.
        const to = glideTo.get();
        zoom.set(to.zoom);
        offsetX.set(to.x);
        offsetY.set(to.y);
        scheduleOnRN(settleZoom, targetZoom);
        reportLocation();
      }),
    );
  }

  // A preset moves offsetY by zoom × (distance down the book), hundreds of thousands of px
  // deep into a book, so offsetY and zoom must move in exact step. Three withTiming calls
  // would not: each reads the clock when it starts, and a 1 ms gap between them is a
  // 500 px bounce. Every frame of a preset sets all three from the one glide value.
  useAnimatedReaction(
    () => glide.get(),
    (progress, previous) => {
      // The first run happens at mount, before any preset.
      if (previous === null) return;
      const from = glideFrom.get();
      const to = glideTo.get();
      zoom.set(from.zoom + (to.zoom - from.zoom) * progress);
      offsetX.set(from.x + (to.x - from.x) * progress);
      offsetY.set(from.y + (to.y - from.y) * progress);
    },
  );

  // The handle methods run their work on the UI thread in one call, so a preset reads the
  // transform as it is on screen, not as it was when the JS thread last heard about it.
  useImperativeHandle(ref, () => ({
    goToPage(pageIndex) {
      scheduleOnUI(goToPageOnUI, pageIndex);
    },
    zoomToFit(left, right) {
      scheduleOnUI(zoomToFitOnUI, left, right);
    },
    goToLocation(location) {
      scheduleOnUI(goToLocationOnUI, location);
    },
  }));

  const pinch = usePinchGesture({
    onActivate: (event) => {
      "worklet";
      stopMotion();
      panInterrupted.set(true);
      preset.set(null);
      startZoom.set(zoom.get());
      startX.set(offsetX.get());
      startY.set(offsetY.get());
      startFocalX.set(event.focalX);
      startFocalY.set(event.focalY);
    },
    onUpdate: (event) => {
      "worklet";
      // Android ends a pinch only when the last finger lifts. Once the first finger lifts,
      // the focal point moves onto the finger still down, and following it would jump the
      // page sideways by half the distance between the fingers. Ignore those updates.
      if (event.numberOfPointers < 2) return;
      const newZoom = clamp(startZoom.get() * event.scale, MIN_ZOOM, MAX_ZOOM);
      // The content point that sat under the fingers when the pinch started stays under the
      // fingers, so the page follows the fingers when they move as well as spread.
      const contentX = (startFocalX.get() - startX.get()) / startZoom.get();
      const contentY = (startFocalY.get() - startY.get()) / startZoom.get();
      zoom.set(newZoom);
      offsetX.set(event.focalX - newZoom * contentX);
      offsetY.set(event.focalY - newZoom * contentY);
    },
    onDeactivate: () => {
      "worklet";
      // A pinch may push the content past its bounds. Glide back in.
      const bounds = boundsAt(zoom.get());
      offsetX.set(
        withTiming(clamp(offsetX.get(), bounds.minX, bounds.maxX), {
          duration: SETTLE_MS,
        }),
      );
      offsetY.set(
        withTiming(
          clamp(offsetY.get(), bounds.minY, bounds.maxY),
          { duration: SETTLE_MS },
          (finished) => {
            "worklet";
            if (finished) reportLocation();
          },
        ),
      );
      scheduleOnRN(settleZoom, zoom.get());
    },
  });

  const pan = usePanGesture({
    // Two fingers belong to the pinch.
    maxPointers: 1,
    onActivate: (event) => {
      "worklet";
      stopMotion();
      panInterrupted.set(false);
      startX.set(offsetX.get());
      startY.set(offsetY.get());
      if (axisMode === AxisModes.Auto) {
        panAxis.set(
          Math.abs(event.translationX) > Math.abs(event.translationY) ? "x" : "y",
        );
      } else if (axisMode === AxisModes.Horizontal) {
        panAxis.set("x");
      } else if (axisMode === AxisModes.Vertical) {
        panAxis.set("y");
      } else {
        panAxis.set("both");
      }
    },
    onUpdate: (event) => {
      "worklet";
      if (panInterrupted.get()) return;
      const bounds = boundsAt(zoom.get());
      if (panAxis.get() !== "y") {
        offsetX.set(
          clamp(startX.get() + event.translationX, bounds.minX, bounds.maxX),
        );
      }
      if (panAxis.get() !== "x") {
        offsetY.set(
          clamp(startY.get() + event.translationY, bounds.minY, bounds.maxY),
        );
      }
    },
    onDeactivate: (event) => {
      "worklet";
      if (panInterrupted.get()) return;
      // Fling: keep moving at the release speed, slowing down, and stop at the bounds.
      const bounds = boundsAt(zoom.get());
      if (panAxis.get() !== "y") {
        offsetX.set(
          withDecay(
            { velocity: event.velocityX, clamp: [bounds.minX, bounds.maxX] },
            (finished) => {
              "worklet";
              // A Free-mode fling runs two decays, and both report. The second call is the final spot.
              if (finished) reportLocation();
            },
          ),
        );
      }
      if (panAxis.get() !== "x") {
        offsetY.set(
          withDecay(
            { velocity: event.velocityY, clamp: [bounds.minY, bounds.maxY] },
            (finished) => {
              "worklet";
              if (finished) reportLocation();
            },
          ),
        );
      }
    },
  });

  // The tap fails once the finger moves, so a pan or a pinch never toggles the toolbar.
  const tap = useTapGesture({
    maxDistance: TAP_MAX_DISTANCE,
    onActivate: (event) => {
      "worklet";
      const margin = (1 - CENTER_TAP_FRACTION) / 2;
      const x = event.x / viewportWidth.get();
      const y = event.y / viewportHeight.get();
      if (x >= margin && x <= 1 - margin && y >= margin && y <= 1 - margin) scheduleOnRN(onCenterTap);
    },
  });

  const gestures = useSimultaneousGestures(pinch, pan, tap);

  function showRows(first: number, last: number) {
    // Before the rows mount, so their render requests already see the new focus.
    setFocusPage(first);
    setVisibleRows({ first, last });
    if (first !== reportedPage.current) {
      reportedPage.current = first;
      onPageChange(first);
    }
  }

  // Works out which rows are on screen from the transform, and tells the JS side only when
  // the range changes. Runs on every frame of a pan, pinch, or fling.
  useAnimatedReaction(
    () => {
      const top = -offsetY.get() / zoom.get();
      const bottom = (viewportHeight.get() - offsetY.get()) / zoom.get();
      return [rowAt(layout, top), rowAt(layout, bottom)] as const;
    },
    (rows, previous) => {
      if (previous !== null && rows[0] === previous[0] && rows[1] === previous[1]) {
        return;
      }
      scheduleOnRN(showRows, rows[0], rows[1]);
    },
  );

  const contentStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: offsetX.get() },
      { translateY: offsetY.get() },
      { scale: zoom.get() },
    ],
  }));

  const firstMounted = Math.max(0, visibleRows.first - OVERSCAN_PAGES);
  const lastMounted = Math.min(
    pageSizes.length - 1,
    visibleRows.last + OVERSCAN_PAGES,
  );
  const mountedRows = [];
  for (let index = firstMounted; index <= lastMounted; index++) {
    const pageSize = pageSizes[index];
    const top = layout.offsets[index];
    const height = layout.heights[index];
    if (pageSize === undefined || top === undefined || height === undefined) continue;
    mountedRows.push(
      <PageRow
        key={index}
        bookUri={bookUri}
        pageIndex={index}
        pageSize={pageSize}
        top={top}
        width={width}
        height={height - PAGE_GAP}
        renderZoom={renderZoom}
      />,
    );
  }

  const overlayTop = pageOverlay === null ? undefined : layout.offsets[pageOverlay.pageIndex];
  const overlayHeight = pageOverlay === null ? undefined : layout.heights[pageOverlay.pageIndex];

  return (
    <View style={styles.frame}>
    <GestureDetector gesture={gestures}>
      {/* Dark mode filters the viewport, because the viewport is screen-sized. Android draws a
          filtered view into an offscreen buffer the size of that view. The content view is the
          whole book, and a filter on each page would apply before the zoom and soften the text. */}
      <View
        style={[styles.viewport, darkMode && styles.dark]}
        onLayout={(event) =>
          scheduleOnUI(
            applyViewportSize,
            event.nativeEvent.layout.width,
            event.nativeEvent.layout.height,
          )
        }
      >
        <Animated.View
          style={[styles.content, { width, height: contentHeight }, contentStyle]}
        >
          {mountedRows}
        </Animated.View>
      </View>
    </GestureDetector>
      {/* The overlay copies the content transform but sits outside the dark mode filter, so the
          overlay keeps its own colors. box-none lets touches between overlay views reach the pages. */}
      {pageOverlay !== null && overlayTop !== undefined && overlayHeight !== undefined && (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.overlay, { width, height: contentHeight }, contentStyle]}
        >
          {pageOverlay.render({ top: overlayTop, left: 0, width, height: overlayHeight - PAGE_GAP })}
        </Animated.View>
      )}
    </View>
  );
}

function clamp(value: number, min: number, max: number) {
  "worklet";
  return Math.min(Math.max(value, min), max);
}

// Snaps a zoom up to the next step of a √2 ladder (…, 0.71, 1, 1.41, 2, 2.83, …). Pages then
// render at most √2 sharper than needed, and small zoom changes reuse the cached bitmaps.
function renderZoomFor(zoom: number) {
  return 2 ** (Math.ceil(Math.log2(zoom) * 2) / 2);
}

type PageRowProps = {
  bookUri: string;
  pageIndex: number;
  pageSize: PageSize;
  /** Distance from the top of the content to the top of this page, in dp at zoom 1. */
  top: number;
  width: number;
  height: number;
  /** Zoom the bitmap is rendered for. The page's size in the layout does not change with it. */
  renderZoom: number;
};

function PageRow({
  bookUri,
  pageIndex,
  pageSize,
  top,
  width,
  height,
  renderZoom,
}: PageRowProps) {
  const [imageUri, setImageUri] = useState<string | null>(null);

  useEffect(() => {
    // A row that unmounts takes its request out of the render queue. A render Kotlin already
    // started still finishes, and the row ignores the result.
    let cancelled = false;
    // Render at physical pixels for the zoom, so the page stays sharp on high-density screens.
    const maxWidthPx = Math.floor(
      Math.sqrt((MAX_RENDER_PIXELS * pageSize.width) / pageSize.height),
    );
    const widthPx = Math.min(
      Math.round(width * renderZoom * PixelRatio.get()),
      maxWidthPx,
    );
    const request = requestRender(bookUri, pageIndex, widthPx);
    request.promise
      .then((uri) => {
        if (!cancelled) setImageUri(uri);
      })
      .catch((error: unknown) => {
        console.warn(`renderPage failed for page ${pageIndex}`, error);
      });
    return () => {
      cancelled = true;
      request.cancel();
    };
  }, [bookUri, pageIndex, pageSize, width, renderZoom]);

  // After a zoom, the previous bitmap stays up until the sharper one arrives.
  return (
    <View style={[styles.row, { top, width, height }]}>
      {imageUri === null ? (
        <View style={[styles.placeholder, { width, height }]} />
      ) : (
        <Image
          source={{ uri: imageUri }}
          style={{ width, height }}
          // expo-image shrinks bitmaps to the view's size in the layout by default. The view
          // stays at zoom-1 size while the transform scales it up, so keep every pixel.
          allowDownscaling={false}
          // Kotlin already keeps every page PNG in its own cache folder. expo-image's disk
          // cache would store a second copy of each one.
          cachePolicy="memory"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    overflow: "hidden",
  },
  viewport: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: "#d4d4d4",
  },
  // Invert turns white paper black and black text white. Invert also flips every hue to its
  // opposite (red to cyan), so a 180° hue rotation turns colors back to roughly their own hue.
  // Needs Android 12 (API 31) or newer. Older versions ignore the filter.
  dark: {
    filter: [{ invert: 1 }, { hueRotate: "180deg" }],
  },
  content: {
    transformOrigin: "left top",
  },
  overlay: {
    position: "absolute",
    left: 0,
    top: 0,
    transformOrigin: "left top",
  },
  row: {
    position: "absolute",
    left: 0,
  },
  placeholder: {
    backgroundColor: "#ffffff",
  },
});
