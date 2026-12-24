import type { SentenceRepository } from '../types';
import type { SqlDatabase } from './repositories';

export function sentenceRepository(db: SqlDatabase): SentenceRepository {
  return {
    async list() {
      const rows = await db.getAllAsync<{ content: string }>(
        'SELECT content FROM sentences ORDER BY createdAt DESC, id DESC',
        [],
      );
      return rows.map(({ content }) => JSON.parse(content));
    },
    async put(sentence) {
      await db.runAsync(
        'INSERT OR REPLACE INTO sentences (id, createdAt, content) VALUES (?, ?, ?)',
        [sentence.id, sentence.createdAt, JSON.stringify(sentence)],
      );
    },
    async remove(id) {
      await db.runAsync('DELETE FROM sentences WHERE id = ?', [id]);
    },
  };
}
