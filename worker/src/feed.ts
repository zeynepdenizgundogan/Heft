/** Finds an episode in a podcast's feed. `server/podcasts.py` has made the episode's id the same way. */

/** Some podcast sites refuse a request that doesn't say who asks. */
export const CLIENT = { 'User-Agent': 'podcast-client' };
const ITEM_END = '</item>';

export interface ListedAudio {
  address: string;
  /** Null when the feed doesn't say it. */
  seconds: number | null;
}

/** Null when the feed doesn't have the episode. */
export async function findAudio(feed: string, episodeId: string): Promise<ListedAudio | null> {
  const answer = await fetch(feed, { headers: CLIENT }).catch(() => null);
  if (!answer?.ok || !answer.body) return null;
  return search(answer.body, episodeId).catch(() => null);
}

/** Reads only as far as it has to: a feed can hold hundreds of episodes, and new ones come first. */
async function search(
  feed: ReadableStream<Uint8Array>,
  episodeId: string,
): Promise<ListedAudio | null> {
  const decoder = new TextDecoder();
  let text = '';
  for await (const chunk of feed) {
    text += decoder.decode(chunk, { stream: true });
    let start = 0;
    let end: number;
    while ((end = text.indexOf(ITEM_END, start)) >= 0) {
      const item = text.slice(start, end);
      const { id, address } = readItem(item);
      if (address && id.trim() === episodeId.trim()) return { address, seconds: secondsOf(item) };
      start = end + ITEM_END.length;
    }
    text = text.slice(start);
  }
  return null;
}

function readItem(item: string): { id: string; address: string } {
  const [, double, single] = /<enclosure\s[^>]*?\burl\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(item) ?? [];
  const address = plain(double ?? single ?? '');
  const [, guid = ''] = /<guid(?:\s[^>]*)?>([\s\S]*?)<\/guid>/.exec(item) ?? [];
  return { id: plain(guid) || address, address };
}

/** Feeds write 1865, 31:05 or 00:31:05. */
function secondsOf(item: string): number | null {
  const [, text = ''] = /<itunes:duration>([\d:\s]+)<\/itunes:duration>/.exec(item) ?? [];
  return text.split(':').reduce((total, part) => total * 60 + Number(part), 0) || null;
}

const NAMES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/** The text that XML stands for. */
function plain(xml: string): string {
  return xml.replace(
    /<!\[CDATA\[([\s\S]*?)\]\]>|&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi,
    (all, cdata?: string, hex?: string, decimal?: string, name?: string) => {
      if (cdata !== undefined) return cdata;
      if (name) return NAMES[name] ?? all;
      return String.fromCodePoint(hex ? parseInt(hex, 16) : Number(decimal));
    },
  );
}
