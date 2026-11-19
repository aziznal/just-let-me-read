import PdfPages from "../../modules/pdf-pages";

// Page renders wait here and go to Kotlin one at a time. Kotlin renders one page at a time
// anyway (R5), so the queue costs no speed. In exchange, a page that unmounts can take its
// request back before Kotlin starts it. A fast fling mounts and unmounts every page it
// passes, and without the queue the page you land on waits behind all of them.

type RenderJob = {
  bookUri: string;
  pageIndex: number;
  widthPx: number;
  resolve: (uri: string) => void;
  reject: (error: unknown) => void;
};

const waiting: RenderJob[] = [];
let running = false;
let focusPage = 0;

/** Sets the page the reader is looking at. The queue renders the page closest to it first. */
export function setFocusPage(pageIndex: number) {
  focusPage = pageIndex;
}

export type RenderRequest = {
  /** Resolves with the PNG's file:// URI. Never settles once cancelled. */
  promise: Promise<string>;
  /** Takes the request out of the queue. A render Kotlin already started still finishes. */
  cancel: () => void;
};

/** Queues a render of one page, `widthPx` pixels wide. */
export function requestRender(
  bookUri: string,
  pageIndex: number,
  widthPx: number,
): RenderRequest {
  let job!: RenderJob;
  const promise = new Promise<string>((resolve, reject) => {
    job = { bookUri, pageIndex, widthPx, resolve, reject };
  });
  waiting.push(job);
  void runNext();
  return {
    promise,
    cancel() {
      const index = waiting.indexOf(job);
      if (index !== -1) waiting.splice(index, 1);
    },
  };
}

async function runNext() {
  if (running) return;
  if (waiting.length === 0) return;
  // Closest to the focus page first. On a tie, the newest request wins.
  let best = waiting.length - 1;
  for (let i = waiting.length - 2; i >= 0; i--) {
    const candidate = waiting[i];
    const current = waiting[best];
    if (
      candidate &&
      current &&
      Math.abs(candidate.pageIndex - focusPage) <
        Math.abs(current.pageIndex - focusPage)
    ) {
      best = i;
    }
  }
  const [job] = waiting.splice(best, 1);
  if (!job) return;
  running = true;
  try {
    job.resolve(
      await PdfPages.renderPage(job.bookUri, job.pageIndex, job.widthPx),
    );
  } catch (error) {
    job.reject(error);
  } finally {
    running = false;
    void runNext();
  }
}
