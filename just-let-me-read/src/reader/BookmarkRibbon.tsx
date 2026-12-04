import { jlmrDate_timeAgo } from "@jlmr/shared/date-and-time/time-ago";
import type { StoppedAt } from "@jlmr/shared/modules/tracking/opening-spot";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { ClipPath, Defs, G, Line, LinearGradient, Path, Pattern, Rect, Stop } from "react-native-svg";

import type { HorizontalBand } from "./contentBounds";
import type { PageRect } from "./PageList";
import { jlmrText } from "@/lib/design-tokens/text";

// The ribbon's width as a fraction of the page width, held between a minimum and maximum in dp.
const RIBBON_WIDTH_FRACTION = 0.07;
const RIBBON_MIN_WIDTH = 28;
const RIBBON_MAX_WIDTH = 64;
// How far the ribbon starts above the page top, as if tucked into the binding, in dp.
const RIBBON_TUCK = 14;
// The shortest ribbon, in dp, so a spot near the page top still shows a ribbon.
const RIBBON_MIN_LENGTH = 56;
// The depth of the V notch cut from the ribbon's tail, as a fraction of the ribbon width.
const NOTCH_FRACTION = 0.45;
// How far the ribbon's touch area reaches past the drawn ribbon on each side, in dp at zoom 1.
const RIBBON_HIT_SLOP = 16;
// The shadow's offset to the right and down, in dp.
const SHADOW_X = 2;
const SHADOW_Y = 3;

const CARD_WIDTH = 256;
// Close to the card's drawn height, used to keep the card on screen.
const CARD_HEIGHT = 150;
// The gap between the tap and the card, and between the card and the screen edge, in dp.
const CARD_GAP = 12;

type BookmarkRibbonProps = {
  stoppedAt: StoppedAt;
  page: PageRect;
  /** The page's text band, as fractions of the page width. Null until the scan finishes. */
  textBand: HorizontalBand | null;
  /** The screen area the card must stay inside, such as the pages below the toolbar, in dp. */
  cardArea: ScreenArea;
  onHide: () => void;
};

export type ScreenArea = { top: number; bottom: number };

/**
 * A cloth ribbon hanging from the top of the page where the reader last stopped. The notched tail
 * ends at the saved line. The ribbon sits in the right margin beside the text. A tap opens a card
 * beside the ribbon, at the height of the tap, with when and where the reader stopped and a button
 * to hide the ribbon.
 *
 * The ribbon is drawn in SVG, because React Native has no clip-path to cut the notch.
 */
export function BookmarkRibbon({ stoppedAt, page, textBand, cardArea, onHide }: BookmarkRibbonProps) {
  const window = useWindowDimensions();
  // Where the tap landed on screen, in dp. Null while the card is closed.
  const [tap, setTap] = useState<{ x: number; y: number } | null>(null);

  const width = Math.min(Math.max(page.width * RIBBON_WIDTH_FRACTION, RIBBON_MIN_WIDTH), RIBBON_MAX_WIDTH);
  const left = page.left + ribbonCenter(page.width, width, textBand) - width / 2;
  const top = page.top - RIBBON_TUCK;
  const height = Math.max(stoppedAt.location.pageY * page.height + RIBBON_TUCK, RIBBON_MIN_LENGTH);
  const notch = width * NOTCH_FRACTION;
  const outline = `M0 0 H${width} V${height} L${width / 2} ${height - notch} L0 ${height} Z`;

  // The card opens on the tap's side nearer the middle of the screen, and stays inside the card area.
  const card =
    tap === null
      ? null
      : {
          left:
            tap.x > window.width / 2
              ? Math.max(tap.x - CARD_GAP - CARD_WIDTH, CARD_GAP)
              : Math.min(tap.x + CARD_GAP, window.width - CARD_WIDTH - CARD_GAP),
          top: Math.min(
            Math.max(tap.y - CARD_HEIGHT / 2, cardArea.top + CARD_GAP),
            cardArea.bottom - CARD_HEIGHT - CARD_GAP,
          ),
        };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Bookmark: where you last stopped"
        // The ribbon is narrow, and narrower still when zoomed out, so the touch area reaches past it.
        hitSlop={RIBBON_HIT_SLOP}
        onPress={(event) => setTap({ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY })}
        style={({ pressed }) => [
          styles.ribbon,
          { left, top, width: width + SHADOW_X, height: height + SHADOW_Y },
          // A press dips the ribbon a little, as if tugged.
          pressed && styles.pressed,
        ]}
      >
        <Svg width={width + SHADOW_X} height={height + SHADOW_Y}>
          <Defs>
            <ClipPath id="cloth">
              <Path d={outline} />
            </ClipPath>
            {/* A satin sheen across the width. */}
            <LinearGradient id="satin" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#4f101b" />
              <Stop offset="0.22" stopColor="#7e1f2d" />
              <Stop offset="0.48" stopColor="#9c2a3a" />
              <Stop offset="0.52" stopColor="#a83142" />
              <Stop offset="0.78" stopColor="#7e1f2d" />
              <Stop offset="1" stopColor="#4f101b" />
            </LinearGradient>
            {/* A dark fold where the ribbon comes out of the binding. */}
            <LinearGradient id="fold" x1="0" y1="0" x2="0" y2="16" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#000000" stopOpacity="0.38" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0" />
            </LinearGradient>
            {/* A fine weave: light and dark threads one dp apart. */}
            <Pattern id="weave" width="2" height="3" patternUnits="userSpaceOnUse">
              <Rect x="0" y="0" width="1" height="3" fill="#ffffff" fillOpacity="0.07" />
              <Rect x="1" y="0" width="1" height="3" fill="#000000" fillOpacity="0.07" />
              <Rect x="0" y="0" width="2" height="1" fill="#ffffff" fillOpacity="0.05" />
            </Pattern>
          </Defs>
          <Path d={outline} fill="rgb(40, 10, 14)" fillOpacity="0.3" transform={`translate(${SHADOW_X}, ${SHADOW_Y})`} />
          <G clipPath="url(#cloth)">
            <Rect x="0" y="0" width={width} height={height} fill="url(#satin)" />
            <Rect x="0" y="0" width={width} height={height} fill="url(#weave)" />
            <Rect x="0" y="0" width={width} height={16} fill="url(#fold)" />
            {/* Stitches down both edges. */}
            {[4, width - 4].map((x) => (
              <Line
                key={x}
                x1={x}
                y1={14}
                x2={x}
                y2={height - notch - 6}
                stroke="rgb(255, 214, 196)"
                strokeOpacity="0.38"
                strokeWidth="1"
                strokeDasharray="3 2"
              />
            ))}
          </G>
        </Svg>
      </Pressable>
      {card !== null && (
        <Modal transparent animationType="fade" onRequestClose={() => setTap(null)}>
          {/* A tap outside the card closes the card. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setTap(null)} accessibilityLabel="Close bookmark" />
          <View style={[styles.card, card]} accessibilityViewIsModal>
            <View style={styles.cardText}>
              <Text style={styles.title}>Last stopped here</Text>
              <Text style={styles.detail}>
                {jlmrDate_timeAgo(stoppedAt.at)} · {stoppedAt.deviceName ?? "this device"}
              </Text>
              <Text style={styles.detail}>Page {stoppedAt.location.page + 1}</Text>
            </View>
            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                style={[styles.button, styles.grow]}
                onPress={() => {
                  setTap(null);
                  onHide();
                }}
              >
                <Text>Hide this mark</Text>
              </Pressable>
              <Pressable accessibilityRole="button" style={styles.button} onPress={() => setTap(null)}>
                <Text>Close</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}

/** Where the ribbon's middle goes, in dp from the page's left edge. */
function ribbonCenter(pageWidth: number, ribbonWidth: number, textBand: HorizontalBand | null) {
  const band = textBand ?? { left: 0, right: 1 };
  const leftMargin = band.left * pageWidth;
  const rightMargin = (1 - band.right) * pageWidth;
  // The right margin takes the ribbon, centred in the margin, as in a printed book. The left margin
  // is the fallback. A ribbon wider than both margins sits inside the right page edge, over the text.
  if (rightMargin >= ribbonWidth) return band.right * pageWidth + rightMargin / 2;
  if (leftMargin >= ribbonWidth) return leftMargin / 2;
  return pageWidth - ribbonWidth / 2;
}

const styles = StyleSheet.create({
  ribbon: {
    position: "absolute",
  },
  pressed: {
    transform: [{ translateY: 4 }],
  },
  card: {
    position: "absolute",
    width: CARD_WIDTH,
    gap: 12,
    padding: 16,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    elevation: 8,
  },
  cardText: {
    gap: 4,
  },
  title: {
    fontWeight: "600",
  },
  detail: {
    ...jlmrText.small,
    color: "#595959",
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  button: {
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#a3a3a3",
    borderRadius: 6,
  },
  grow: {
    flexGrow: 1,
  },
});
