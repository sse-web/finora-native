import { gcm } from '@noble/ciphers/aes';
import { scryptAsync } from '@noble/hashes/scrypt';
import { getRandomBytes } from 'expo-crypto';

export const MIN_PASSPHRASE = 8;
const N = 2 ** 15;

// TextDecoder is missing from Hermes, so UTF-8 is converted by hand
const toBytes = (s: string) => Uint8Array.from(unescape(encodeURIComponent(s)), (c) => c.charCodeAt(0));
const fromBytes = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return decodeURIComponent(escape(s));
};
const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const fromHex = (h: string) => Uint8Array.from(h.match(/../g) || [], (x) => parseInt(x, 16));
const deriveKey = (pass: string, salt: Uint8Array, n: number) => scryptAsync(toBytes(pass), salt, { N: n, r: 8, p: 1, dkLen: 32 });

export const isEncryptedBackup = (text: string) => {
  try {
    return JSON.parse(text).finoraEncrypted === 1;
  } catch {
    return false;
  }
};

export async function encryptBackup(json: string, passphrase: string) {
  const salt = getRandomBytes(16);
  const iv = getRandomBytes(12);
  const data = gcm(await deriveKey(passphrase, salt, N), iv).encrypt(toBytes(json));
  return JSON.stringify({ finoraEncrypted: 1, N, salt: toHex(salt), iv: toHex(iv), data: toHex(data) });
}

/** Throws if the passphrase is wrong or the file was altered */
export async function decryptBackup(text: string, passphrase: string) {
  const e = JSON.parse(text);
  if (e.N !== N) throw new Error('Unsupported backup');
  const key = await deriveKey(passphrase, fromHex(e.salt), e.N);
  return fromBytes(gcm(key, fromHex(e.iv)).decrypt(fromHex(e.data)));
}
