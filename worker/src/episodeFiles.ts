import { DurableObject } from 'cloudflare:workers';

import { notebookOf, type Env } from './env';
import { isFull } from './refuse';

const DAY = 24 * 60 * 60_000;

/**
 * The transcript and the audio of one episode. The audio comes in parts, because a row holds at most
 * 2 MB. Each episode has a database of its own, because one database holds at most 1 GB.
 */
export class EpisodeFiles extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;

  /** Resolves to false when Cloudflare has no room left. */
  async put(episodeId: string, name: string, data: ArrayBuffer): Promise<boolean> {
    try {
      this.prepare();
      this.sql.exec('INSERT OR REPLACE INTO files VALUES (?, ?)', name, data);
      this.ctx.storage.kv.put('episode', episodeId);
      await this.ctx.storage.setAlarm(Date.now() + DAY);
      return true;
    } catch (error) {
      if (!isFull(error)) throw error;
      // Half an episode is of no use, and words and log-ins need the room.
      await this.alarm();
      return false;
    }
  }

  async read(name: string): Promise<ArrayBuffer | null> {
    this.prepare();
    const [file] = this.sql.exec<{ data: ArrayBuffer }>('SELECT data FROM files WHERE name = ?', name);
    return file?.data ?? null;
  }

  async clear(): Promise<void> {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  /** A day after the last part: a device may have stopped halfway and never come back. */
  async alarm(): Promise<void> {
    const episodeId = this.ctx.storage.kv.get<string>('episode');
    if (!episodeId || !(await notebookOf(this.env).hasEpisode(episodeId))) await this.clear();
  }

  private prepare() {
    this.sql.exec('CREATE TABLE IF NOT EXISTS files (name TEXT PRIMARY KEY, data BLOB)');
  }
}
