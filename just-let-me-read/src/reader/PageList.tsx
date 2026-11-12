import { Image } from "expo-image";
import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { PixelRatio, StyleSheet, View } from "react-native";
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import PdfPages, { type PageSize } from "../../modules/pdf-pages";
import { computeRowLayout, PAGE_GAP, rowAt } from "./pageLayout";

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

/**
 * Which directions a swipe may move the pages.
 * - `free`: any direction, diagonals included.
 * - `auto`: one axis per swipe, picked from the swipe's first movement.
 * - `horizontal`: left and right only.
 * - `vertical`: up and down only.
 */
export type AxisMode = "free" | "auto" | "horizontal" | "vertical";

export type PageListHandle = {
  /** Scrolls so the top of the page at `pageIndex` (zero-based) sits at the top of the viewport. */
  goToPage: (pageIndex: number) => void;
  /**
   * Zooms so the horizontal band from `left` to `right` (fractions of the page width, 0 to 1)
   * fills the viewport width, and centers the band. The content at the top of the viewport
   * stays put. `zoomToFit(0, 1)` is zoom 1.
   */
  zoomToFit: (left: number, right: number) => void;
};

type PageListProps = {
  bookUri: string;
  pageSizes: PageSize[];
  /** Width of the viewport in dp. At zoom 1, each page is this wide. */
  width: number;
  axisMode: AxisMode;
  /** Called with the zero-based index of the page at the top of the viewport, when that page changes. */
  onPageChange: (pageIndex: number) => void;
  /** Called with the zoom once a pinch or preset settles. */
  onZoomChange: (zoom: number) => void;
  ref?: Ref<PageListHandle>;
};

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
  onPageChange,
  onZoomChange,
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
  }

  function settleZoom(settledZoom: number) {
    setRenderZoom(renderZoomFor(settledZoom));
    onZoomChange(settledZoom);
  }

  useImperativeHandle(ref, () => ({
    goToPage(pageIndex) {
      const index = clamp(pageIndex, 0, pageSizes.length - 1);
      const bounds = boundsAt(zoom.get());
      stopMotion();
      offsetY.set(
        clamp(-layout.offsets[index] * zoom.get(), bounds.minY, bounds.maxY),
      );
    },
    zoomToFit(left, right) {
      const targetZoom = clamp(1 / (right - left), MIN_ZOOM, MAX_ZOOM);
      const bounds = boundsAt(targetZoom);
      // Center the band. When the zoom hits MAX_ZOOM, the band stays narrower than the viewport.
      const targetX = width / 2 - targetZoom * width * ((left + right) / 2);
      const topContentY = -offsetY.get() / zoom.get();
      const targetY = -topContentY * targetZoom;
      stopMotion();
      offsetX.set(
        withTiming(clamp(targetX, bounds.minX, bounds.maxX), {
          duration: SETTLE_MS,
        }),
      );
      offsetY.set(
        withTiming(clamp(targetY, bounds.minY, bounds.maxY), {
          duration: SETTLE_MS,
        }),
      );
      zoom.set(
        withTiming(targetZoom, { duration: SETTLE_MS }, (finished) => {
          "worklet";
          if (finished) scheduleOnRN(settleZoom, targetZoom);
        }),
      );
    },
  }));

  const pinch = usePinchGesture({
    onActivate: (event) => {
      "worklet";
      stopMotion();
      panInterrupted.set(true);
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
        withTiming(clamp(offsetY.get(), bounds.minY, bounds.maxY), {
          duration: SETTLE_MS,
        }),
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
      if (axisMode === "auto") {
        panAxis.set(
          Math.abs(event.translationX) > Math.abs(event.translationY) ? "x" : "y",
        );
      } else if (axisMode === "horizontal") {
        panAxis.set("x");
      } else if (axisMode === "vertical") {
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
          withDecay({
            velocity: event.velocityX,
            clamp: [bounds.minX, bounds.maxX],
          }),
        );
      }
      if (panAxis.get() !== "x") {
        offsetY.set(
          withDecay({
            velocity: event.velocityY,
            clamp: [bounds.minY, bounds.maxY],
          }),
        );
      }
    },
  });

  const gestures = useSimultaneousGestures(pinch, pan);

  function showRows(first: number, last: number) {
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
      return [rowAt(layout, top), rowAt(layout, bottom)];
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
    mountedRows.push(
      <PageRow
        key={index}
        bookUri={bookUri}
        pageIndex={index}
        pageSize={pageSizes[index]}
        top={layout.offsets[index]}
        width={width}
        height={layout.heights[index] - PAGE_GAP}
        renderZoom={renderZoom}
      />,
    );
  }

  return (
    <GestureDetector gesture={gestures}>
      <View
        style={styles.viewport}
        onLayout={(event) => viewportHeight.set(event.nativeEvent.layout.height)}
      >
        <Animated.View
          style={[styles.content, { width, height: contentHeight }, contentStyle]}
        >
          {mountedRows}
        </Animated.View>
      </View>
    </GestureDetector>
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
    // A row that unmounts before its render finishes ignores the result.
    let cancelled = false;
    // Render at physical pixels for the zoom, so the page stays sharp on high-density screens.
    const maxWidthPx = Math.floor(
      Math.sqrt((MAX_RENDER_PIXELS * pageSize.width) / pageSize.height),
    );
    const widthPx = Math.min(
      Math.round(width * renderZoom * PixelRatio.get()),
      maxWidthPx,
    );
    PdfPages.renderPage(bookUri, pageIndex, widthPx)
      .then((uri) => {
        if (!cancelled) setImageUri(uri);
      })
      .catch((error: unknown) => {
        console.warn(`renderPage failed for page ${pageIndex}`, error);
      });
    return () => {
      cancelled = true;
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
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: "#d4d4d4",
  },
  content: {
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
