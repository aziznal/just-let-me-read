import { CreateBucketCommand, HeadBucketCommand, S3Client } from "@aws-sdk/client-s3";

import { env } from "#/lib/env.ts";

// Two clients for one MinIO. A presigned URL's signature covers its host, so URLs for devices are
// signed with the public address. The server's own calls use the address it can reach, which
// differs inside compose. Presigning makes no request, so the public client never needs a route.
// Docs: https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/client/s3/
function s3Client(endpoint: string) {
  return new S3Client({
    endpoint,
    // MinIO ignores the region, but the SDK signs with one.
    region: "us-east-1",
    // MinIO serves buckets as paths (host/bucket/key), not as subdomains (bucket.host/key).
    forcePathStyle: true,
    credentials: { accessKeyId: env.JLMR_MINIO_ROOT_USER, secretAccessKey: env.JLMR_MINIO_ROOT_PASSWORD },
  });
}

export const s3 = s3Client(env.JLMR_MINIO_URL);
export const s3Public = s3Client(env.JLMR_MINIO_PUBLIC_URL);
export const s3Bucket = env.JLMR_MINIO_BUCKET;

let bucketReady: Promise<void> | null = null;

/** Creates the bucket on first use when it is missing. Later calls reuse the first answer. */
export function s3_ensureBucket(): Promise<void> {
  bucketReady ??= (async () => {
    try {
      await s3.send(new HeadBucketCommand({ Bucket: s3Bucket }));
    } catch (error) {
      if ((error as { name?: string }).name !== "NotFound") throw error;
      await s3.send(new CreateBucketCommand({ Bucket: s3Bucket }));
    }
  })().catch((error: unknown) => {
    // A failed check runs again on the next call instead of failing forever.
    bucketReady = null;
    throw error;
  });
  return bucketReady;
}
