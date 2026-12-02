import { constants_textLength } from "@jlmr/shared/constants/text-length";
import { constants_bookFile } from "@jlmr/shared/modules/library/constants";
import { schema_startUpload } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "#/integrations/orpc/client.ts";
import { loadPdfjs } from "#/integrations/pdfjs/pdfjs.ts";

/**
 * Uploads one PDF from the browser: `startUpload`, a PUT straight to storage when the server needs
 * the file, then `finishUpload`. Resolves with `already-uploaded` when the server already holds the
 * same file.
 */
export async function service_browserBook_upload(
  ctx: { orpc: typeof orpcClient },
  args: {
    file: File;
    /** Called as the PUT sends bytes, with the share sent so far, from 0 to 1. */
    onProgress: (fraction: number) => void;
  },
) {
  // A larger PDF is rejected before any bytes move (card 03 LS30).
  if (args.file.size > constants_bookFile.MAX_BYTES) return err({ reason: "browser-book/upload/too-large" });

  const [readError, bytes] = await tryCatch(() => args.file.arrayBuffer());
  if (readError) return err({ reason: "browser-book/upload/read-failed" });

  // SHA-256 in lowercase hex.
  const [hashError, contentHash] = await tryCatch(async () => {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  });
  if (hashError) return err({ reason: "browser-book/upload/hash-failed" });

  const [pageCountError, pageCount] = await tryCatch(async () => {
    const pdfjs = await loadPdfjs();
    // pdf.js takes ownership of the bytes it receives, so it gets a copy.
    const loadingTask = pdfjs.getDocument({ data: bytes.slice(0) });
    try {
      return (await loadingTask.promise).numPages;
    } finally {
      await loadingTask.destroy();
    }
  });
  if (pageCountError) return err({ reason: "browser-book/upload/page-count-failed" });

  const book = schema_startUpload.safeParse({
    contentHash,
    title: args.file.name.replace(/\.pdf$/i, "").trim().slice(0, constants_textLength.TITLE) || "Untitled",
    pageCount,
    fileSize: args.file.size,
  });
  if (!book.success) return err({ reason: "browser-book/upload/invalid-book" });

  const [startError, start] = await tryCatch(() => ctx.orpc.library.startUpload(book.data));
  if (startError) return err({ reason: "browser-book/upload/start-request-failed" });
  const [startRejected, started] = start;
  if (startRejected) return err({ reason: "browser-book/upload/start-rejected" });
  if (started.status === "uploaded") return ok({ title: book.data.title, status: "already-uploaded" as const });

  // The headers carry the checksum that storage checks against the bytes (card 03 LS26).
  const [putError, status] = await tryCatch(() => putWithProgress(started.url, started.headers, args.file, args.onProgress));
  if (putError) return err({ reason: "browser-book/upload/put-failed" });
  if (status !== 200) return err({ reason: "browser-book/upload/put-rejected" });

  const [finishError, finish] = await tryCatch(() =>
    ctx.orpc.library.finishUpload({ contentHash: book.data.contentHash }),
  );
  if (finishError) return err({ reason: "browser-book/upload/finish-request-failed" });
  const [finishRejected] = finish;
  if (finishRejected) return err({ reason: "browser-book/upload/finish-rejected" });

  return ok({ title: book.data.title, status: "uploaded" as const });
}

/**
 * A PUT with upload progress. fetch reports no upload progress, so the PUT uses XMLHttpRequest.
 * Resolves with the HTTP status.
 * Docs: https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequestUpload/progress_event
 */
function putWithProgress(url: string, headers: Record<string, string>, body: Blob, onProgress: (fraction: number) => void) {
  return new Promise<number>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    request.setRequestHeader("Content-Type", "application/pdf");
    request.upload.onprogress = (event) => onProgress(event.total > 0 ? event.loaded / event.total : 0);
    request.onload = () => resolve(request.status);
    request.onerror = () => reject(new Error("The upload request failed."));
    request.send(body);
  });
}
