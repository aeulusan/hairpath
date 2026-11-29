import fs from "node:fs";
import path from "node:path";

// Photo storage adapter. With STORAGE_S3_* env set (production: Supabase
// Storage via its S3-compatible API, or AWS S3), photos go to a private
// bucket and are served through short-lived signed URLs. Without it, local
// disk under data/uploads (gitignored, NOT public/) keeps dev zero-setup.

export interface PhotoStorage {
  save(key: string, buffer: Buffer): Promise<void>;
  read(key: string): Promise<Buffer>;
  /** Present only on drivers that can hand out expiring read URLs. */
  getSignedReadUrl?(key: string): Promise<string>;
}

function usingS3(): boolean {
  return !!(
    process.env.STORAGE_S3_BUCKET &&
    process.env.STORAGE_S3_ACCESS_KEY_ID &&
    process.env.STORAGE_S3_SECRET_ACCESS_KEY
  );
}

// ------------------------------------------------------------- local disk --

const uploadsDir = path.join(process.cwd(), "data", "uploads");

function resolveSafe(key: string): string {
  const full = path.resolve(uploadsDir, key);
  if (!full.startsWith(uploadsDir + path.sep)) {
    throw new Error("Invalid storage key");
  }
  return full;
}

const localStorage: PhotoStorage = {
  async save(key, buffer) {
    const full = resolveSafe(key);
    await fs.promises.mkdir(path.dirname(full), { recursive: true });
    await fs.promises.writeFile(full, buffer);
  },
  async read(key) {
    return fs.promises.readFile(resolveSafe(key));
  },
};

// --------------------------------------------------------------------- s3 --

function s3Storage(): PhotoStorage {
  const bucket = process.env.STORAGE_S3_BUCKET!;
  // Lazy client: the SDK loads only when S3 is actually configured.
  let clientPromise:
    | Promise<{
        client: import("@aws-sdk/client-s3").S3Client;
        GetObjectCommand: typeof import("@aws-sdk/client-s3").GetObjectCommand;
        PutObjectCommand: typeof import("@aws-sdk/client-s3").PutObjectCommand;
        getSignedUrl: typeof import("@aws-sdk/s3-request-presigner").getSignedUrl;
      }>
    | null = null;
  const get = () =>
    (clientPromise ??= (async () => {
      const { S3Client, GetObjectCommand, PutObjectCommand } = await import("@aws-sdk/client-s3");
      const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
      return {
        client: new S3Client({
          region: process.env.STORAGE_S3_REGION || "us-east-1",
          endpoint: process.env.STORAGE_S3_ENDPOINT || undefined,
          // Supabase's S3-compatible endpoint requires path-style addressing.
          forcePathStyle: !!process.env.STORAGE_S3_ENDPOINT,
          credentials: {
            accessKeyId: process.env.STORAGE_S3_ACCESS_KEY_ID!,
            secretAccessKey: process.env.STORAGE_S3_SECRET_ACCESS_KEY!,
          },
        }),
        GetObjectCommand,
        PutObjectCommand,
        getSignedUrl,
      };
    })());

  return {
    async save(key, buffer) {
      const { client, PutObjectCommand } = await get();
      await client.send(
        new PutObjectCommand({ Bucket: bucket, Key: key, Body: buffer }),
      );
    },
    async read(key) {
      const { client, GetObjectCommand } = await get();
      const res = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      const bytes = await res.Body!.transformToByteArray();
      return Buffer.from(bytes);
    },
    async getSignedReadUrl(key) {
      const { client, GetObjectCommand, getSignedUrl } = await get();
      return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), {
        expiresIn: 300, // 5 minutes
      });
    },
  };
}

export const storage: PhotoStorage = usingS3() ? s3Storage() : localStorage;
