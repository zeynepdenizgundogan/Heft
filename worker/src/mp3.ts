/** How long an MP3 file is, from a few bytes of it. Null when these bytes don't tell. */

const BITRATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
/** The start of the file that says how large the texts and the picture before the sound are. */
export const TAG_HEAD = 10;

/** Where the sound starts. */
export function soundStart(head: Uint8Array): number {
  if (String.fromCharCode(...head.slice(0, 3)) !== 'ID3') return 0;
  const [a = 0, b = 0, c = 0, d = 0] = head.slice(6, TAG_HEAD);
  return TAG_HEAD + ((a << 21) | (b << 14) | (c << 7) | d);
}

/** Podcasts have the same bitrate from start to end. `sound` is the beginning of the sound. */
export function secondsOf(sound: Uint8Array, soundSize: number): number | null {
  const at = sound.findIndex(
    // MPEG-1 Layer III, the only kind podcasts use.
    (byte, index) => byte === 0xff && ((sound[index + 1] ?? 0) & 0xfe) === 0xfa,
  );
  const bitrate = at < 0 ? 0 : BITRATES[(sound[at + 2] ?? 0) >> 4];
  return bitrate ? (soundSize * 8) / (bitrate * 1000) : null;
}
