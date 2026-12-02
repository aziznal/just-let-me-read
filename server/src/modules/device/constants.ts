export const constants_browserDevice = {
  STORAGE_KEY: "jlmr-device",
  // Shown when the browser's user agent names no known browser.
  FALLBACK_NAME: "Web browser",
  // Order counts: Edge and Opera user agents also contain "Chrome", and Chrome's contains "Safari".
  BROWSERS: [
    ["Edg/", "Edge"],
    ["OPR/", "Opera"],
    ["Firefox/", "Firefox"],
    ["Chrome/", "Chrome"],
    ["Safari/", "Safari"],
  ] as const,
  // Order counts: Android user agents also contain "Linux".
  SYSTEMS: [
    ["Android", "Android"],
    ["iPhone", "iOS"],
    ["iPad", "iPadOS"],
    ["Mac OS X", "macOS"],
    ["Windows", "Windows"],
    ["Linux", "Linux"],
  ] as const,
};
