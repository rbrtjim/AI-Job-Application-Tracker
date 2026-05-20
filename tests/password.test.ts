import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword, isValidPasswordLength } from '@/lib/password';

describe('isValidPasswordLength', () => {
  it('accepts 8 to 72 characters', () => {
    expect(isValidPasswordLength('a'.repeat(8))).toBe(true);
    expect(isValidPasswordLength('a'.repeat(72))).toBe(true);
  });

  it('rejects shorter than 8 or longer than 72', () => {
    expect(isValidPasswordLength('a'.repeat(7))).toBe(false);
    expect(isValidPasswordLength('a'.repeat(73))).toBe(false);
  });
});

describe('hashPassword / verifyPassword', () => {
  it('hashes a password and verifies it', async () => {
    const hash = await hashPassword('correct horse');
    expect(hash).not.toBe('correct horse');
    expect(await verifyPassword('correct horse', hash)).toBe(true);
  });

  it('rejects a wrong password', async () => {
    const hash = await hashPassword('correct horse');
    expect(await verifyPassword('wrong horse', hash)).toBe(false);
  });

  it('throws when the password length is out of bounds', async () => {
    await expect(hashPassword('short')).rejects.toThrow();
    await expect(hashPassword('a'.repeat(73))).rejects.toThrow();
  });
});
