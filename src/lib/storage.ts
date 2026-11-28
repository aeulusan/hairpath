import fs from "node:fs";
import path from "node:path";

// Storage adapter. MVP: local disk under data/uploads (gitignored, NOT public/).
// Production: replace with S3 (us-east-1) or Supabase Storage using signed URLs;
// keep this interface so call sites don't change.

export interface PhotoStorage {
  save(key: string, buffer: Buffer): Promise<void>;
  read(key: string): Promise<Buffer>;
}

const uploadsDir = path.join(process.cwd(), "data", "uploads");

function resolveSafe(key: string): string {
  const full = path.resolve(uploadsDir, key);
  if (!full.startsWith(uploadsDir + path.sep)) {
    throw new Error("Invalid storage key");
  }
  return full;
}

export const storage: PhotoStorage = {
  async save(key, buffer) {
    const full = resolveSafe(key);
    await fs.promises.mkdir(path.dirname(full), { recursive: true });
    await fs.promises.writeFile(full, buffer);
  },
  async read(key) {
    return fs.promises.readFile(resolveSafe(key));
  },
};
