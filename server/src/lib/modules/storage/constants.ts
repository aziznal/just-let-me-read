export const constants_storage = {
  // A presigned URL stops working after this long, so a leaked link soon goes dead (card 03 LS27).
  URL_EXPIRES_SECONDS: 15 * 60,
} as const;
