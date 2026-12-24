import { DurableObject } from 'cloudflare:workers';

import { notebookOf, type Env } from './env';
import { isFull } from './refuse';

const TRANSCRIPT = 'transcript';
const DAY = 24 * 60 * 60_000;

/** The transcript of one episode. Its audio stays with the podcast. */
export class EpisodeFiles extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;

  /** Resolves to false when Cloudflare has no room left. */
  async put(episodeId: string, transcript: ArrayBuffer): Promise<boolean> {
    try {
      this.prepare();
      this.sql.exec('INSERT OR REPLACE INTO files VALUES (?, ?)', TRANSCRIPT, transcript);
      this.ctx.storage.kv.put('episode', episodeId);
      await this.ctx.storage.setAlarm(Date.now() + DAY);
      return true;
    } catch (error) {
      if (!isFull(error)) throw error;
      // Words and log-ins need the room.
      await this.alarm();
      return false;
    }
  }

  async read(): Promise<ArrayBuffer | null> {
    this.prepare();
    const [file] = this.sql.exec<{ data: ArrayBuffer }>('SELECT data FROM files WHERE name = ?', TRANSCRIPT);
    return file?.data ?? null;
  }

  async clear(): Promise<void> {
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  /** Deletes what the server kept beside the transcript before. */
  async deleteAudio(): Promise<void> {
    this.prepare();
    this.sql.exec('DELETE FROM files WHERE name <> ?', TRANSCRIPT);
  }

  /** A day after the transcript came: the device may never have said which episode it belongs to. */
  async alarm(): Promise<void> {
    const episodeId = this.ctx.storage.kv.get<string>('episode');
    if (!episodeId || !(await notebookOf(this.env).hasEpisode(episodeId))) await this.clear();
  }

  private prepare() {
    this.sql.exec('CREATE TABLE IF NOT EXISTS files (name TEXT PRIMARY KEY, data BLOB)');
  }
}
