/** Finds an episode in a podcast's feed. `server/podcasts.py` has made the episode's id the same way. */

/** Some podcast sites refuse a request that doesn't say who asks. */
export const CLIENT = { 'User-Agent': 'podcast-client' };
const ITEM_END = '</item>';

/** The address of an episode's sound. Null when the feed doesn't give it. */
export async function findAudio(feed: string, episodeId: string): Promise<string | null> {
  const answer = await fetch(feed, { headers: CLIENT }).catch(() => null);
  if (!answer?.ok || !answer.body) return null;
  return search(answer.body, episodeId).catch(() => null);
}

/** Reads only as far as it has to: a feed can hold hundreds of episodes, and new ones come first. */
async function search(
  feed: ReadableStream<Uint8Array>,
  episodeId: string,
): Promise<string | null> {
  const decoder = new TextDecoder();
  let text = '';
  for await (const chunk of feed) {
    text += decoder.decode(chunk, { stream: true });
    let start = 0;
    let end: number;
    while ((end = text.indexOf(ITEM_END, start)) >= 0) {
      const { id, address } = readItem(text.slice(start, end));
      if (address && id.trim() === episodeId.trim()) return address;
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
