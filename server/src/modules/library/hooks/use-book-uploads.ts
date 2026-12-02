import { useSyncExternalStore } from "react";

import { bookUploadSender_snapshot, bookUploadSender_subscribe } from "../book-upload-sender.ts";

export function useBookUploads() {
  return useSyncExternalStore(bookUploadSender_subscribe, bookUploadSender_snapshot, bookUploadSender_snapshot);
}
