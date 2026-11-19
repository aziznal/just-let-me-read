import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import { s3Bucket, s3Public } from "#/integrations/s3/s3-client.ts";

import { constants_storage } from "../constants.ts";

/** A URL that serves one GET of the object at `key`. */
export async function service_storage_presignDownload(args: { key: string }) {
  const [signError, url] = await tryCatch(() =>
    getSignedUrl(s3Public, new GetObjectCommand({ Bucket: s3Bucket, Key: args.key }), {
      expiresIn: constants_storage.URL_EXPIRES_SECONDS,
    }),
  );
  if (signError) {
    console.error("service_storage_presignDownload", signError);
    return err({ reason: "storage/presign-download/sign-failed" });
  }

  return ok({ url });
}
