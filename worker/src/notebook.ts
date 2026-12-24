import { DurableObject } from 'cloudflare:workers';

import type { Env } from './env';
import { findAudio, type ListedAudio } from './feed';

export const KINDS = ['word', 'episode', 'sentence'] as const;

/** A saved word or sentence, or an episode without its files. Its content never changes, only its place. */
export interface Item {
  kind: (typeof KINDS)[number];
  id: string;
  /** Two items of one kind with the same text here are the same thing, saved on two devices. */
  same: string;
  value: object;
}

/** Where the owner stopped listening, and when that was. */
export interface Position {
  id: string;
  seconds: number;
  at: number;
}

export interface Changes {
  /** The last revision the device has seen. 0 is none. */
  since: number;
  /** What the device can keep. The first version of Heft named none: it knew words and episodes. */
  kinds?: string[];
  added: Item[];
  removed: string[];
  positions: Position[];
}

export interface News {
  revision: number;
  added: Omit<Item, 'same'>[];
  removed: string[];
  positions: Position[];
}

type Row = { id: string; kind: Item['kind']; value: string | null };

/**
 * The owner's words, sentences and episodes. Every change gets a higher revision, so a device asks for what is
 * new since its last visit. A removed item stays as an empty row: it never comes back, not even from
 * a device that has been offline for a long time.
 */
export class Notebook extends DurableObject<Env> {
  private sql = this.ctx.storage.sql;

  constructor(state: DurableObjectState, env: Env) {
    super(state, env);
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS items (id TEXT PRIMARY KEY, kind TEXT, same TEXT, value TEXT, revision INTEGER);
      CREATE INDEX IF NOT EXISTS items_by_revision ON items (revision);
      CREATE INDEX IF NOT EXISTS items_by_same ON items (kind, same) WHERE value IS NOT NULL;
      CREATE TABLE IF NOT EXISTS positions (id TEXT PRIMARY KEY, seconds REAL, at INTEGER, revision INTEGER);
    `);
  }

  /** `refused` are the added episodes that are not kept, so their files are not needed. */
  async sync({ since, kinds = ['word', 'episode'], added, removed, positions }: Changes): Promise<{ news: News; refused: string[] }> {
    const revision = this.revision() + 1;
    this.ctx.storage.transactionSync(() => {
      removed.forEach((id) => this.remove(id, revision));
      added.forEach((item) => this.add(item, revision));
      positions.forEach((position) => this.move(position, revision));
    });

    const refused = added.map(({ id }) => id).filter((id) => !this.has(id));
    const rows = this.sql.exec<Row>(
      'SELECT id, kind, value FROM items WHERE revision > ? ORDER BY revision, rowid',
      since,
    ).toArray();
    const news: News = {
      revision: this.revision(),
      added: rows.flatMap(({ id, kind, value }) =>
        value && kinds.includes(kind) ? [{ kind, id, value: JSON.parse(value) }] : [],
      ),
      removed: [...new Set([...rows.filter(({ value }) => !value).map(({ id }) => id), ...refused])],
      positions: this.sql
        .exec<Position & Record<string, SqlStorageValue>>(
          'SELECT id, seconds, at FROM positions WHERE revision > ?',
          since,
        )
        .toArray(),
    };
    return { news, refused: await this.episodesAmong(refused) };
  }

  /** Also the ones that were removed before. */
  async episodesAmong(ids: string[]): Promise<string[]> {
    return ids.filter((id) => this.kind(id) === 'episode');
  }

  async hasEpisode(id: string): Promise<boolean> {
    return this.has(id);
  }

  async episodes(): Promise<string[]> {
    const rows = this.sql.exec<{ id: string }>(
      "SELECT id FROM items WHERE kind = 'episode' AND value IS NOT NULL",
    );
    return rows.toArray().map(({ id }) => id);
  }

  /** Here, because reading a long feed takes longer than a free Worker may compute. */
  findAudio(feed: string, episodeId: string): Promise<ListedAudio | null> {
    return findAudio(feed, episodeId);
  }

  private revision(): number {
    const { latest } = this.sql
      .exec<{ latest: number }>(
        `SELECT MAX(IFNULL((SELECT MAX(revision) FROM items), 0),
                    IFNULL((SELECT MAX(revision) FROM positions), 0)) AS latest`,
      )
      .one();
    return latest;
  }

  private has(id: string): boolean {
    return this.sql.exec('SELECT 1 FROM items WHERE id = ? AND value IS NOT NULL', id).toArray().length > 0;
  }

  private kind(id: string): string | undefined {
    return this.sql.exec<{ kind: string }>('SELECT kind FROM items WHERE id = ?', id).toArray()[0]?.kind;
  }

  private add({ kind, id, same, value }: Item, revision: number) {
    this.sql.exec(
      `INSERT INTO items (id, kind, same, value, revision)
       SELECT ?1, ?2, ?3,
              CASE WHEN EXISTS (SELECT 1 FROM items WHERE kind = ?2 AND same = ?3 AND value IS NOT NULL)
                   THEN NULL ELSE ?4 END,
              ?5
       WHERE NOT EXISTS (SELECT 1 FROM items WHERE id = ?1)`,
      id,
      kind,
      same,
      JSON.stringify(value),
      revision,
    );
  }

  private remove(id: string, revision: number) {
    this.sql.exec('UPDATE items SET value = NULL, revision = ? WHERE id = ? AND value IS NOT NULL', revision, id);
    this.sql.exec('DELETE FROM positions WHERE id = ?', id);
  }

  private move({ id, seconds, at }: Position, revision: number) {
    if (!this.has(id)) return;
    this.sql.exec(
      `INSERT INTO positions VALUES (?, ?, ?, ?) ON CONFLICT (id)
       DO UPDATE SET seconds = excluded.seconds, at = excluded.at, revision = excluded.revision
       WHERE excluded.at > at`,
      id,
      seconds,
      at,
      revision,
    );
  }
}
