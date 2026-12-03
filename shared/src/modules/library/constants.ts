export const constants_bookFile = {
  // A larger PDF is rejected before any bytes move (card 03 LS30).
  MAX_BYTES: 200 * 1024 * 1024,
};

export const constants_coverHue = {
  // The hues a reader can pick for a cover: twelve steps around the color wheel.
  CHOICES: [0, 25, 45, 75, 110, 150, 185, 215, 245, 275, 305, 335],
};
