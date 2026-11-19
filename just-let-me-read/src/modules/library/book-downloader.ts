import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { type OkValue, tryCatch } from "@jlmr/shared/result";
import * as Network from "expo-network";

import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";

import { service_bookDownload_download } from "./services/download-library-book";
import { service_bookDownload_listMissing } from "./services/list-missing-book-downloads";

// Downloads the books the server holds and this device lacks (card 03 U5, LS29). On Wi-Fi or
// ethernet the downloads start on their own. On any other network the downloader asks once per
// app launch: "Download" holds until the app closes, and "Not now" holds until the app closes or
// Wi-Fi returns. A tap on one server-only book downloads that book on any network, because the tap
// is the user's yes (U7). The network is checked again before each book, so a move from Wi-Fi to
// mobile data mid-run stops and asks. Like the upload sender, one run goes at a time, and a request
// during a run makes the run go once more. A failed run waits for the next trigger.
// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/network/

export type MissingBook = OkValue<Awaited<ReturnType<typeof service_bookDownload_listMissing>>>[number];

/** "waiting" means the run stopped for the mobile-data question, or after "Not now". */
export type DownloadRunOutcome = "done" | "waiting" | "failed";

export type BookDownloaderState =
  | { status: "idle" }
  | { status: "asking"; bookCount: number; totalBytes: number }
  | { status: "downloading"; done: number; total: number };

/**
 * What the library screen reads. `serverOnly` lists the books the device lacks, as of the last
 * check. `current` is the book downloading now. `added` counts the books downloaded since launch.
 */
export type BookDownloaderSnapshot = {
  state: BookDownloaderState;
  serverOnly: MissingBook[];
  current: { contentHash: Schema_Book["contentHash"]; percent: number } | null;
  added: number;
};

let snapshot: BookDownloaderSnapshot = { state: { status: "idle" }, serverOnly: [], current: null, added: 0 };
const listeners = new Set<() => void>();
let running: Promise<DownloadRunOutcome> | null = null;
let requestedAgain = false;
let mobileDataAnswer: "download" | "not-now" | null = null;
const tapped = new Set<Schema_Book["contentHash"]>();

export function bookDownloader_subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function bookDownloader_snapshot() {
  return snapshot;
}

export function bookDownloader_request(userId: Schema_User["id"]) {
  void bookDownloader_requestAndWait(userId);
}

/** Asks for a download run and resolves with how the run ended. */
export function bookDownloader_requestAndWait(userId: Schema_User["id"]) {
  if (running) {
    requestedAgain = true;
    return running;
  }
  running = downloadUntilQuiet(userId).finally(() => {
    running = null;
  });
  return running;
}

/**
 * The user asked to sync. An earlier "Not now" is forgotten, so on mobile data the user is asked
 * again rather than the books staying put without a word.
 */
export function bookDownloader_syncNow(userId: Schema_User["id"]) {
  if (mobileDataAnswer === "not-now") mobileDataAnswer = null;
  return bookDownloader_requestAndWait(userId);
}

/** The user tapped "Download" while on mobile data. */
export function bookDownloader_allowMobileData(userId: Schema_User["id"]) {
  mobileDataAnswer = "download";
  bookDownloader_request(userId);
}

/** The user tapped "Not now" while on mobile data. */
export function bookDownloader_declineMobileData() {
  mobileDataAnswer = "not-now";
  update({ state: { status: "idle" } });
}

/** The user tapped one server-only book. */
export function bookDownloader_downloadOne(userId: Schema_User["id"], contentHash: Schema_Book["contentHash"]) {
  tapped.add(contentHash);
  bookDownloader_request(userId);
}

async function downloadUntilQuiet(userId: Schema_User["id"]): Promise<DownloadRunOutcome> {
  let outcome: DownloadRunOutcome;
  do {
    requestedAgain = false;
    outcome = await downloadMissing(userId);
    if (outcome !== "done") return outcome;
  } while (requestedAgain);
  return outcome;
}

async function downloadMissing(userId: Schema_User["id"]): Promise<DownloadRunOutcome> {
  const ctx = { db: appDb(), orpc: orpcClient };
  const [listError, missing] = await service_bookDownload_listMissing(ctx);
  if (listError) {
    console.warn("Listing the books to download failed", listError.reason);
    update({ state: { status: "idle" } });
    return "failed";
  }
  update({ serverOnly: missing });

  // Tapped books go first, so a tap does not wait behind a long queue.
  const queue = [...missing].sort((a, b) => Number(tapped.has(b.contentHash)) - Number(tapped.has(a.contentHash)));
  const waiting: MissingBook[] = [];
  // The banner's "1 of 3" counts the books this run expects to fetch, judged by the network now.
  const unmeteredAtStart = (await networkKind()) === "unmetered";
  const total = queue.filter(
    (book) => unmeteredAtStart || mobileDataAnswer === "download" || tapped.has(book.contentHash),
  ).length;
  let done = 0;
  for (const book of queue) {
    const network = await networkKind();
    if (network === "offline") {
      update({ state: { status: "idle" } });
      return "failed";
    }
    if (network === "unmetered") {
      // "Not now" on mobile data does not carry over to the next time Wi-Fi drops.
      if (mobileDataAnswer === "not-now") mobileDataAnswer = null;
    } else if (mobileDataAnswer !== "download" && !tapped.has(book.contentHash)) {
      waiting.push(book);
      continue;
    }

    update({
      state: { status: "downloading", done, total },
      current: { contentHash: book.contentHash, percent: 0 },
    });
    const [downloadError] = await service_bookDownload_download(ctx, {
      userId,
      book,
      onProgress: (fraction) => {
        // Progress events arrive many times a second. Only a new whole percent re-renders.
        const percent = Math.floor(fraction * 100);
        if (snapshot.current?.percent === percent) return;
        update({ current: { contentHash: book.contentHash, percent } });
      },
    });
    if (downloadError) {
      console.warn("Downloading a book failed", downloadError.reason);
      update({ state: { status: "idle" }, current: null });
      return "failed";
    }
    tapped.delete(book.contentHash);
    done += 1;
    update({
      serverOnly: snapshot.serverOnly.filter((serverBook) => serverBook.contentHash !== book.contentHash),
      current: null,
      added: snapshot.added + 1,
    });
  }

  if (waiting.length > 0) {
    update({
      state:
        mobileDataAnswer === "not-now"
          ? { status: "idle" }
          : {
              status: "asking",
              bookCount: waiting.length,
              totalBytes: waiting.reduce((sum, book) => sum + book.fileSize, 0),
            },
    });
    return "waiting";
  }
  update({ state: { status: "idle" } });
  return "done";
}

async function networkKind(): Promise<"offline" | "unmetered" | "metered"> {
  const [stateError, state] = await tryCatch(() => Network.getNetworkStateAsync());
  if (stateError || !state.isInternetReachable) return "offline";
  // Unknown networks count as metered, so the user is asked rather than billed.
  const unmetered = state.type === Network.NetworkStateType.WIFI || state.type === Network.NetworkStateType.ETHERNET;
  return unmetered ? "unmetered" : "metered";
}

function update(change: Partial<BookDownloaderSnapshot>) {
  snapshot = { ...snapshot, ...change };
  for (const listener of listeners) listener();
}
