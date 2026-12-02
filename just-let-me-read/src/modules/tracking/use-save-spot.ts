import { constants_saveSpot } from "@jlmr/shared/modules/tracking/constants";
import { useEffect, useState } from "react";

export type SaveSpotStatus = "idle" | "saving" | "saved" | "failed";

/**
 * Runs the reader's "Save spot" button. `keepJump` commits a pending big jump first, so the button
 * saves where the reader is now. `saveNow` sends the spot to the server. `onSaved` runs once the
 * server has the spot, for example to move the bookmark there.
 */
export function useSaveSpot(keepJump: () => void, saveNow: () => Promise<boolean>, onSaved: () => void = () => {}) {
  const [status, setStatus] = useState<SaveSpotStatus>("idle");

  useEffect(() => {
    if (status !== "saved" && status !== "failed") return;
    const timer = setTimeout(() => setStatus("idle"), constants_saveSpot.RESULT_MS);
    return () => clearTimeout(timer);
  }, [status]);

  function saveSpot() {
    if (status === "saving") return;
    keepJump();
    setStatus("saving");
    saveNow()
      .then((sent) => {
        setStatus(sent ? "saved" : "failed");
        if (sent) onSaved();
      })
      .catch((error: unknown) => {
        console.warn("Saving the spot failed", error);
        setStatus("failed");
      });
  }

  return { status, saveSpot };
}

export function saveSpotStatus_label(status: SaveSpotStatus) {
  switch (status) {
    case "idle":
      return "Save spot";
    case "saving":
      return "Saving…";
    case "saved":
      return "Saved";
    case "failed":
      return "Not saved";
  }
}
