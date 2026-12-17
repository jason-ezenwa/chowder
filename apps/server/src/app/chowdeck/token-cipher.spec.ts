import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { decryptJson, encryptJson, parseTokenKey } from './token-cipher';

const key = randomBytes(32);
const tokens = { access_token: 'access-1', refresh_token: 'refresh-1' };

describe('token cipher', () => {
  it('reads back what it encrypted, without the plain text in storage', () => {
    const encrypted = encryptJson(key, tokens);

    expect(JSON.stringify(encrypted)).not.toContain('access-1');
    expect(decryptJson(key, encrypted)).toEqual(tokens);
  });

  it('refuses data that was changed', () => {
    const encrypted = encryptJson(key, tokens);

    const changed = {
      ...encrypted,
      data: Buffer.from('tampered').toString('base64'),
    };

    expect(() => decryptJson(key, changed)).toThrow();
  });

  it('refuses a key of the wrong length', () => {
    expect(() => parseTokenKey(randomBytes(16).toString('base64'))).toThrow();
    expect(parseTokenKey(key.toString('base64'))).toEqual(key);
  });
});
