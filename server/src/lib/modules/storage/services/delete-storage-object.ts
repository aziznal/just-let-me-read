import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import { s3, s3Bucket } from "#/integrations/s3/s3-client.ts";

/** Removes the object at `key`. A missing object counts as removed, as S3 answers both the same. */
export async function service_storage_deleteObject(args: { key: string }) {
  const [deleteError] = await tryCatch(() => s3.send(new DeleteObjectCommand({ Bucket: s3Bucket, Key: args.key })));
  if (deleteError) {
    console.error("service_storage_deleteObject", deleteError);
    return err({ reason: "storage/delete-object/delete-failed" });
  }

  return ok(undefined);
}
