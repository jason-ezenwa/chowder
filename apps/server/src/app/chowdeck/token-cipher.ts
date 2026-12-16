import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { EncryptedTokens } from './chowdeck.types';

const ALGORITHM = 'aes-256-gcm';
const KEY_BYTES = 32;
const IV_BYTES = 12;

// The key is CHOWDECK_TOKEN_KEY: 32 random bytes, base64.
export function parseTokenKey(base64Key: string): Buffer {
  const key = Buffer.from(base64Key, 'base64');

  if (key.length !== KEY_BYTES) {
    throw new Error('CHOWDECK_TOKEN_KEY must be 32 bytes, base64 encoded');
  }

  return key;
}

export function encryptJson(key: Buffer, value: unknown): EncryptedTokens {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const data = Buffer.concat([
    cipher.update(JSON.stringify(value), 'utf8'),
    cipher.final(),
  ]);

  return {
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: data.toString('base64'),
  };
}

// Throws if the data was changed or another key encrypted it.
export function decryptJson<T>(key: Buffer, encrypted: EncryptedTokens): T {
  const decipher = createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(encrypted.iv, 'base64'),
  );

  decipher.setAuthTag(Buffer.from(encrypted.tag, 'base64'));

  const text = Buffer.concat([
    decipher.update(Buffer.from(encrypted.data, 'base64')),
    decipher.final(),
  ]).toString('utf8');

  return JSON.parse(text) as T;
}
