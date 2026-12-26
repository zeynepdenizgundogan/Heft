/**
 * A podcast's site may put ads into the sound, in other places each time it is asked. The transcript
 * is made without them, so its times fit only a copy without ads.
 */
import { CLIENT } from './feed';
import { secondsOf, soundStart, TAG_HEAD } from './mp3';

/** Together at most 12. Of the copies Easy German's site gives, about one in three has an ad. */
const AT_ONCE = 4;
const ROUNDS = 3;
/** Feeds round the length to whole seconds. */
const TOLERANCE = 2;
/** Enough to find the first piece of sound. */
const LOOK_AT = 2000;

interface Copy {
  /** Where the site sent us. This address stays with the same copy. */
  address: string;
  seconds: number | null;
}

/** `seconds` is the length in the feed, which doesn't count ads. */
export async function findCopy(address: string, seconds: number | null): Promise<string | null> {
  let copies: Copy[] = [];
  for (let round = 0; round < ROUNDS; round++) {
    const asked = Array.from({ length: seconds ? AT_ONCE : 1 }, (_, index) =>
      // The site gives a listener the same copy each time, so each question has a name of its own.
      lookAt(address, `podcast-client/${round * AT_ONCE + index + 1}`),
    );
    copies = [...copies, ...(await Promise.all(asked)).filter((copy) => copy !== null)];
    // An ad only makes it longer.
    copies.sort((a, b) => (a.seconds ?? Infinity) - (b.seconds ?? Infinity));
    const [shortest] = copies;
    // Asking again doesn't help when the site gives no copy, or never says how long they are.
    if (!seconds || !shortest || shortest.seconds === null) break;
    if (shortest.seconds <= seconds + TOLERANCE) break;
  }
  return copies[0]?.address ?? null;
}

/** Null when the site does not answer, or not with sound. */
export async function askForSound(
  address: string,
  range: string | null,
  client = CLIENT['User-Agent'],
): Promise<Response | null> {
  const headers = { 'User-Agent': client, ...(range && { Range: range }) };
  // Cloudflare must not keep it either.
  const answer = await fetch(address, { headers, cache: 'no-store' }).catch(() => null);
  // 416 tells the player that it asked for a part after the end.
  if (answer?.status === 416) return answer;
  const isPage = answer?.headers.get('Content-Type')?.startsWith('text/');
  if (answer?.ok && !isPage) return answer;
  await answer?.body?.cancel();
  return null;
}

async function lookAt(address: string, client: string): Promise<Copy | null> {
  const head = await askForPart(address, 0, TAG_HEAD, client);
  if (!head) return null;
  const { url, size, bytes } = head;
  if (!size || !bytes) return { address: url, seconds: null };
  const start = soundStart(bytes);
  const sound = await askForPart(url, start, LOOK_AT, client);
  return { address: url, seconds: sound?.bytes ? secondsOf(sound.bytes, size - start) : null };
}

/** `bytes` is null when the site gives only whole files, which are too large to look at. */
async function askForPart(address: string, from: number, length: number, client: string) {
  const answer = await askForSound(address, `bytes=${from}-${from + length - 1}`, client);
  if (!answer) return null;
  const size = Number(/\/(\d+)$/.exec(answer.headers.get('Content-Range') ?? '')?.[1] ?? 0);
  if (answer.status === 206) {
    const bytes = await answer.arrayBuffer().catch(() => null);
    return { url: answer.url, size, bytes: bytes && new Uint8Array(bytes) };
  }
  await answer.body?.cancel();
  return { url: answer.url, size, bytes: null };
}
