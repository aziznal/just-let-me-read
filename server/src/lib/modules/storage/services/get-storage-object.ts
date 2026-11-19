import { HeadObjectCommand } from "@aws-sdk/client-s3";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import { s3, s3Bucket } from "#/integrations/s3/s3-client.ts";

import { checksum_base64ToHex } from "../checksum.ts";

/** The stored object's size and SHA-256 in hex, or not-found. */
export async function service_storage_getObject(args: { key: string }) {
  const [headError, head] = await tryCatch(() =>
    s3.send(new HeadObjectCommand({ Bucket: s3Bucket, Key: args.key, ChecksumMode: "ENABLED" })),
  );
  if (headError) {
    if ((headError.originalError as { name?: string }).name === "NotFound") return err({ reason: "storage/get-object/not-found" });
    console.error("service_storage_getObject", headError);
    return err({ reason: "storage/get-object/load-failed" });
  }

  return ok({
    size: head.ContentLength ?? 0,
    sha256Hex: head.ChecksumSHA256 ? checksum_base64ToHex(head.ChecksumSHA256) : null,
  });
}
