import bcrypt from 'bcryptjs';

const MIN_LENGTH = 8;
const MAX_LENGTH = 72; // bcrypt silently truncates input past 72 bytes.
const COST = 12;

export function isValidPasswordLength(plain: string): boolean {
  return plain.length >= MIN_LENGTH && plain.length <= MAX_LENGTH;
}

export async function hashPassword(plain: string): Promise<string> {
  if (!isValidPasswordLength(plain)) {
    throw new Error(`Password must be ${MIN_LENGTH}-${MAX_LENGTH} characters.`);
  }
  return bcrypt.hash(plain, COST);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
