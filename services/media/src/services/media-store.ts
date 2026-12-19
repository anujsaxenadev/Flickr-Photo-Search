import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface StoredImage {
  data: Buffer;
  contentType: string;
}

/** Storage contract for cached media so the service can use memory or disk implementations. */
export interface MediaStore {
  get(key: string): Promise<StoredImage | null>;
  set(key: string, image: StoredImage): Promise<void>;
}

interface DiskEntry {
  contentType: string;
  savedAt: number;
  dataBase64: string;
}

/** Disk-backed cache. Each entry is one JSON file with a content hash name. */
export class DiskMediaStore implements MediaStore {
  private readonly dir: string;
  private readonly ttlMs: number;

  constructor(options: { dir: string; ttlMs: number }) {
    this.dir = options.dir;
    this.ttlMs = options.ttlMs;
  }

  static keyFor(url: string): string {
    return createHash('sha256').update(url).digest('hex');
  }

  private pathFor(key: string): string {
    return join(this.dir, `${key}.json`);
  }

  async get(key: string): Promise<StoredImage | null> {
    const path = this.pathFor(key);
    try {
      const stats = await stat(path);
      if (Date.now() - stats.mtimeMs > this.ttlMs) {
        await unlink(path).catch(() => undefined);
        return null;
      }
      const entry = JSON.parse(await readFile(path, 'utf8')) as DiskEntry;
      return { data: Buffer.from(entry.dataBase64, 'base64'), contentType: entry.contentType };
    } catch {
      return null;
    }
  }

  async set(key: string, image: StoredImage): Promise<void> {
    await mkdir(this.dir, { recursive: true });
    const entry: DiskEntry = {
      contentType: image.contentType,
      savedAt: Date.now(),
      dataBase64: image.data.toString('base64'),
    };
    const path = this.pathFor(key);
    const tempPath = `${path}.${process.pid}.tmp`;
    await writeFile(tempPath, JSON.stringify(entry));
    await rename(tempPath, path);
  }
}
