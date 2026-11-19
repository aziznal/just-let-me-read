import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import { s3_ensureBucket, s3Bucket, s3Public } from "#/integrations/s3/s3-client.ts";

import { checksum_hexToBase64 } from "../checksum.ts";
import { constants_storage } from "../constants.ts";

/**
 * A URL that accepts one PUT of exactly `size` bytes whose SHA-256 is `sha256Hex`. The caller must
 * send the returned headers with the PUT. MinIO rejects bytes with another checksum.
 */
export async function service_storage_presignUpload(args: { key: string; size: number; sha256Hex: string }) {
  const [bucketError] = await tryCatch(() => s3_ensureBucket());
  if (bucketError) {
    console.error("service_storage_presignUpload", bucketError);
    return err({ reason: "storage/presign-upload/bucket-failed" });
  }

  // S3 carries the checksum as base64 of the raw digest, not as hex.
  const checksum = checksum_hexToBase64(args.sha256Hex);
  const [signError, url] = await tryCatch(() =>
    getSignedUrl(
      s3Public,
      new PutObjectCommand({ Bucket: s3Bucket, Key: args.key, ContentLength: args.size, ChecksumSHA256: checksum }),
      // The presigner moves x-amz-* values into the query string by default, where MinIO does not
      // check the checksum. Kept as a signed header, the PUT must carry it and MinIO checks it.
      { expiresIn: constants_storage.URL_EXPIRES_SECONDS, unhoistableHeaders: new Set(["x-amz-checksum-sha256"]) },
    ),
  );
  if (signError) {
    console.error("service_storage_presignUpload", signError);
    return err({ reason: "storage/presign-upload/sign-failed" });
  }

  return ok({ url, headers: { "x-amz-checksum-sha256": checksum } });
}
