import { describe, it, expect, afterEach } from 'vitest';
import { prisma } from '@/lib/prisma';
import { createAccount } from '@/actions/auth-core';
import { verifyPassword } from '@/lib/password';

const emails = ['core-signup@test.local', 'core-dupe@test.local'];

afterEach(async () => {
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
});

describe('createAccount', () => {
  it('creates a user with a hashed password on valid input', async () => {
    const result = await createAccount({
      name: 'Test User',
      email: 'core-signup@test.local',
      password: 'a-good-password',
    });
    expect(result.ok).toBe(true);
    const user = await prisma.user.findUnique({ where: { email: 'core-signup@test.local' } });
    expect(user).not.toBeNull();
    expect(user!.passwordHash).toBeTruthy();
    expect(user!.passwordHash).not.toBe('a-good-password');
    expect(await verifyPassword('a-good-password', user!.passwordHash!)).toBe(true);
  });

  it('rejects invalid input with field errors', async () => {
    const result = await createAccount({ name: '', email: 'not-an-email', password: 'short' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors).toBeDefined();
    }
  });

  it('rejects a duplicate email', async () => {
    await createAccount({ name: 'First', email: 'core-dupe@test.local', password: 'a-good-password' });
    const result = await createAccount({
      name: 'Second',
      email: 'core-dupe@test.local',
      password: 'another-password',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/already registered/i);
    }
  });

  it('normalises the email to lowercase', async () => {
    await createAccount({
      name: 'Mixed Case',
      email: 'Core-Signup@Test.Local',
      password: 'a-good-password',
    });
    const user = await prisma.user.findUnique({ where: { email: 'core-signup@test.local' } });
    expect(user).not.toBeNull();
  });
});
