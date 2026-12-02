import { type ErrValue } from "@jlmr/shared/result";

import { orpcClient } from "#/integrations/orpc/client.ts";

import { service_browserBook_upload } from "./services/upload-browser-book.ts";

type UploadReason = ErrValue<Awaited<ReturnType<typeof service_browserBook_upload>>>["reason"];

export type BookUploadSnapshot = {
  current: { fileName: string; percent: number } | null;
  /** Files waiting behind the current one. */
  queued: number;
  /** Books the server confirmed since the page loaded. The library reloads when this changes. */
  confirmed: number;
  /** What the last finished batch skipped or failed on. Null until a batch finishes. */
  lastBatch: {
    id: number;
    alreadyUploaded: string[];
    failed: { fileName: string; reason: UploadReason }[];
  } | null;
};

let snapshot: BookUploadSnapshot = { current: null, queued: 0, confirmed: 0, lastBatch: null };
const listeners = new Set<() => void>();
const queue: File[] = [];
let running = false;
let batch: { alreadyUploaded: string[]; failed: { fileName: string; reason: UploadReason }[] } = {
  alreadyUploaded: [],
  failed: [],
};

export function bookUploadSender_subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function bookUploadSender_snapshot() {
  return snapshot;
}

/** Queues the files and starts uploading when no upload runs. */
export function bookUploadSender_add(files: File[]) {
  queue.push(...files);
  setSnapshot({ ...snapshot, queued: queue.length });
  if (!running) void sendQueue();
}

async function sendQueue() {
  running = true;
  for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
    const fileName = file.name;
    setSnapshot({ ...snapshot, current: { fileName, percent: 0 }, queued: queue.length });
    const [uploadError, upload] = await service_browserBook_upload(
      { orpc: orpcClient },
      {
        file,
        onProgress: (fraction) => {
          // Progress events arrive many times a second. Only a new whole percent re-renders.
          const percent = Math.floor(fraction * 100);
          if (snapshot.current?.percent === percent) return;
          setSnapshot({ ...snapshot, current: { fileName, percent } });
        },
      },
    );
    if (uploadError) {
      console.warn("Uploading a book failed", uploadError.reason);
      batch.failed.push({ fileName, reason: uploadError.reason });
    } else if (upload.status === "already-uploaded") {
      batch.alreadyUploaded.push(upload.title);
    } else {
      setSnapshot({ ...snapshot, confirmed: snapshot.confirmed + 1 });
    }
  }
  running = false;
  setSnapshot({
    ...snapshot,
    current: null,
    queued: 0,
    lastBatch: { id: (snapshot.lastBatch?.id ?? 0) + 1, ...batch },
  });
  batch = { alreadyUploaded: [], failed: [] };
}

function setSnapshot(next: BookUploadSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}
