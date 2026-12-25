// Locking the Structured Literacy data before it leaves the device, the same way the student
// data app does: Supabase only ever holds scrambled (encrypted) data.
//
// A vault code is 32 random bytes, shown as letters and numbers for the
// teacher to keep. From it come two things that never leave the device as-is:
//   - the vault id (a one-way hash), which names the row in Supabase
//   - the AES-256-GCM key that locks and unlocks the data
// Without the code, the row can't be found or read, even by someone with
// access to the Supabase project.

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32: no I, L, O, U

export function randomSecret(): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(32));
}

/** 32 bytes -> "ABCD-EFGH-..." (52 characters in 13 groups). */
export function formatCode(secret: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of secret) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out.match(/.{1,4}/g)!.join('-');
}

/** Read a typed code back into bytes. Spaces, dashes and lowercase are fine; O reads as 0, I and L as 1. */
export function parseCode(code: string): Uint8Array<ArrayBuffer> | null {
  const clean = code
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
  if (clean.length !== 52 || [...clean].some((c) => !ALPHABET.includes(c))) return null;
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const c of clean) {
    value = (value << 5) | ALPHABET.indexOf(c);
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return out.length >= 32 ? new Uint8Array(out.slice(0, 32)) : null;
}

async function sha256(label: string, secret: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  const prefix = new TextEncoder().encode(label);
  const buf = new Uint8Array(prefix.length + secret.length);
  buf.set(prefix);
  buf.set(secret, prefix.length);
  return new Uint8Array(await crypto.subtle.digest('SHA-256', buf));
}

const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function vaultId(secret: Uint8Array): Promise<string> {
  return hex(await sha256('og-vault-id:', secret));
}

async function vaultKey(secret: Uint8Array): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', await sha256('og-vault-key:', secret), { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

/** Lock some JSON-able data. The result is plain text that's safe to store anywhere. */
export async function seal(secret: Uint8Array, data: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(data));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await vaultKey(secret), plain));
  // Large data: build the base64 in chunks so it doesn't overflow the call stack.
  let bin = '';
  for (let i = 0; i < body.length; i += 0x8000) bin += String.fromCharCode(...body.subarray(i, i + 0x8000));
  return `v1.${b64(iv)}.${btoa(bin)}`;
}

/** Unlock data made by seal(). Throws if the code is wrong or the data was changed. */
export async function unseal<T>(secret: Uint8Array, sealed: string): Promise<T> {
  const [version, iv, body] = sealed.split('.');
  if (version !== 'v1' || !iv || !body) throw new Error('This saved data is in a format this app does not know.');
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await vaultKey(secret), unb64(body));
  } catch {
    throw new Error("That vault code doesn't open this data.");
  }
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}
