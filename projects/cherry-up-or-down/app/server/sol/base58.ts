/**
 * Ported verbatim from 0xSneaks/cherry-royale src/lib/base58.ts
 * (branch claude/cherry-royale-slots-mvp-qugokt @ 99da616c). Base58 + Solana
 * public-key validation with no external dependency.
 */
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const ALPHABET_INDEX: ReadonlyMap<string, number> = new Map([...ALPHABET].map((ch, i) => [ch, i] as const));

/** Decode a base58 string to bytes; null when it is not valid base58. */
export function decodeBase58(v: string): Uint8Array | null {
  if (v.length === 0) return null;
  const bytes: number[] = [0];
  for (const ch of v) {
    const value = ALPHABET_INDEX.get(ch);
    if (value === undefined) return null;
    let carry = value;
    for (let i = 0; i < bytes.length; i += 1) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  // A leading '1' encodes a leading zero byte; the seed [0] carries the value's own bytes.
  for (let i = 0; i < v.length - 1 && v[i] === '1'; i += 1) bytes.push(0);
  return Uint8Array.from(bytes.reverse());
}

/** Encode bytes as base58; inverse of {@link decodeBase58}. */
export function encodeBase58(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  const digits: number[] = [0];
  for (const byte of bytes) {
    for (let i = 0; i < digits.length; i += 1) digits[i] <<= 8;
    digits[0] += byte;
    let carry = 0;
    for (let i = 0; i < digits.length; i += 1) {
      digits[i] += carry;
      carry = (digits[i] / 58) | 0;
      digits[i] %= 58;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let out = '';
  for (let i = 0; i < bytes.length - 1 && bytes[i] === 0; i += 1) out += ALPHABET[0];
  for (let i = digits.length - 1; i >= 0; i -= 1) out += ALPHABET[digits[i]];
  return out;
}

/** True only when v is valid base58 that decodes to exactly 32 bytes — a Solana pubkey. */
export function isValidSolanaPublicKey(v: string): boolean {
  if (v.length < 32 || v.length > 44) return false;
  const decoded = decodeBase58(v);
  return decoded !== null && decoded.length === 32;
}
