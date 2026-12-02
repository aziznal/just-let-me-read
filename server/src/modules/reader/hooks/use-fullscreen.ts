import { useSyncExternalStore } from "react";

/**
 * Whether the page fills the screen, and a toggle for it. The Fullscreen API hides the browser's
 * tabs and address bar. Escape leaves fullscreen too, so the state follows `fullscreenchange`.
 * Docs: https://developer.mozilla.org/en-US/docs/Web/API/Fullscreen_API
 */
export function useFullscreen() {
  const fullscreen = useSyncExternalStore(
    (onChange) => {
      document.addEventListener("fullscreenchange", onChange);
      return () => document.removeEventListener("fullscreenchange", onChange);
    },
    () => document.fullscreenElement !== null,
  );

  function toggleFullscreen() {
    const change = fullscreen ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    change.catch((error: unknown) => console.warn("Changing fullscreen failed", error));
  }

  return { fullscreen, toggleFullscreen };
}
