/** Cloudflare allows 100,000 rounds in one go, so the password goes through several times. */
const ROUNDS = 100_000;
const TIMES = 6;

export function randomHex(bytes: number): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

/** A slow hash, so a stolen database does not give the password away. */
export async function hashPassword(password: string, salt: string): Promise<string> {
  let secret: BufferSource = new TextEncoder().encode(password.normalize('NFKC'));
  for (let time = 0; time < TIMES; time++) {
    const key = await crypto.subtle.importKey('raw', secret, 'PBKDF2', false, ['deriveBits']);
    const how = {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: new TextEncoder().encode(salt),
      iterations: ROUNDS,
    };
    secret = await crypto.subtle.deriveBits(how, key, 256);
  }
  return toHex(secret as ArrayBuffer);
}

/** Compares without telling, through the time it takes, how much of the text was right. */
export function same(a: string, b: string): boolean {
  let difference = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export function toHex(bytes: ArrayBuffer | Uint8Array): string {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
