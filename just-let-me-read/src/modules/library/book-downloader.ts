import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { type OkValue, tryCatch } from "@jlmr/shared/result";
import * as Network from "expo-network";

import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";

import { service_bookDownload_download } from "./services/download-library-book";
import { service_bookDownload_listMissing } from "./services/list-missing-book-downloads";
import { BookDownloaderStatuses } from "./types/book-downloader-status";
import { type DownloadRunOutcome, DownloadRunOutcomes } from "./types/download-run-outcome";
import { type MobileDataAnswer, MobileDataAnswers } from "./types/mobile-data-answer";

// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/network/

export type MissingBook = OkValue<Awaited<ReturnType<typeof service_bookDownload_listMissing>>>[number];

export type BookDownloaderState =
  | { status: typeof BookDownloaderStatuses.Idle }
  | { status: typeof BookDownloaderStatuses.Asking; bookCount: number; totalBytes: number }
  | { status: typeof BookDownloaderStatuses.Downloading; done: number; total: number };

export type BookDownloaderSnapshot = {
  state: BookDownloaderState;
  // The books the device lacks, as of the last check.
  serverOnly: MissingBook[];
  current: { contentHash: Schema_Book["contentHash"]; percent: number } | null;
  // Books downloaded since launch.
  added: number;
};

let snapshot: BookDownloaderSnapshot = { state: { status: BookDownloaderStatuses.Idle }, serverOnly: [], current: null, added: 0 };
const listeners = new Set<() => void>();
let running: Promise<DownloadRunOutcome> | null = null;
let requestedAgain = false;
let mobileDataAnswer: MobileDataAnswer | null = null;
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

export function bookDownloader_syncNow(userId: Schema_User["id"]) {
  if (mobileDataAnswer === MobileDataAnswers.NotNow) mobileDataAnswer = null;
  return bookDownloader_requestAndWait(userId);
}

export function bookDownloader_allowMobileData(userId: Schema_User["id"]) {
  mobileDataAnswer = MobileDataAnswers.Download;
  bookDownloader_request(userId);
}

export function bookDownloader_declineMobileData() {
  mobileDataAnswer = MobileDataAnswers.NotNow;
  update({ state: { status: BookDownloaderStatuses.Idle } });
}

export function bookDownloader_downloadOne(userId: Schema_User["id"], contentHash: Schema_Book["contentHash"]) {
  tapped.add(contentHash);
  bookDownloader_request(userId);
}

async function downloadUntilQuiet(userId: Schema_User["id"]): Promise<DownloadRunOutcome> {
  let outcome: DownloadRunOutcome;
  do {
    requestedAgain = false;
    outcome = await downloadMissing(userId);
    if (outcome !== DownloadRunOutcomes.Done) return outcome;
  } while (requestedAgain);
  return outcome;
}

async function downloadMissing(userId: Schema_User["id"]): Promise<DownloadRunOutcome> {
  const ctx = { db: appDb(), orpc: orpcClient };
  const [listError, missing] = await service_bookDownload_listMissing(ctx);
  if (listError) {
    console.warn("Listing the books to download failed", listError.reason);
    update({ state: { status: BookDownloaderStatuses.Idle } });
    return DownloadRunOutcomes.Failed;
  }
  update({ serverOnly: missing });

  // Tapped books go first, so a tap does not wait behind a long queue.
  const queue = [...missing].sort((a, b) => Number(tapped.has(b.contentHash)) - Number(tapped.has(a.contentHash)));
  const waiting: MissingBook[] = [];
  // The books this run expects to fetch, judged by the network at the start.
  const unmeteredAtStart = (await networkKind()) === "unmetered";
  const total = queue.filter(
    (book) => unmeteredAtStart || mobileDataAnswer === MobileDataAnswers.Download || tapped.has(book.contentHash),
  ).length;
  let done = 0;
  for (const book of queue) {
    const network = await networkKind();
    if (network === "offline") {
      update({ state: { status: BookDownloaderStatuses.Idle } });
      return DownloadRunOutcomes.Failed;
    }
    if (network === "unmetered") {
      // "Not now" on mobile data does not carry over to the next time Wi-Fi drops.
      if (mobileDataAnswer === MobileDataAnswers.NotNow) mobileDataAnswer = null;
    } else if (mobileDataAnswer !== MobileDataAnswers.Download && !tapped.has(book.contentHash)) {
      waiting.push(book);
      continue;
    }

    update({
      state: { status: BookDownloaderStatuses.Downloading, done, total },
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
      update({ state: { status: BookDownloaderStatuses.Idle }, current: null });
      return DownloadRunOutcomes.Failed;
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
        mobileDataAnswer === MobileDataAnswers.NotNow
          ? { status: BookDownloaderStatuses.Idle }
          : {
              status: BookDownloaderStatuses.Asking,
              bookCount: waiting.length,
              totalBytes: waiting.reduce((sum, book) => sum + book.fileSize, 0),
            },
    });
    return DownloadRunOutcomes.Waiting;
  }
  update({ state: { status: BookDownloaderStatuses.Idle } });
  return DownloadRunOutcomes.Done;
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
