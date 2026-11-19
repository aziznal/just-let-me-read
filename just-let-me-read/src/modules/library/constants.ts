export const constants_bookUploadSender = {
  // Sending stops after this many books in one run, so a large backfill yields to other work.
  MAX_BOOKS_PER_RUN: 20,
};

export const constants_bookDownloader = {
  // A download starts only while the device keeps this much free space after the file.
  FREE_SPACE_HEADROOM_BYTES: 200 * 1024 * 1024,
};
