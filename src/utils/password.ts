import crypto from 'crypto';

const BANNED_DEMO_PASSWORDS = new Set([
  'admin123',
  'staff123',
  'reseller123',
  'customer123',
  'pending123',
  'nusrat123',
  'suspended123',
]);

const SCRYPT_PREFIX = 'scrypt$';

export function isBannedDemoPassword(password: string | null | undefined): boolean {
  if (!password) return false;
  return BANNED_DEMO_PASSWORDS.has(String(password).trim());
}

export function isPasswordHashed(storedHash: string | null | undefined): boolean {
  return Boolean(storedHash && storedHash.startsWith(SCRYPT_PREFIX));
}

export function hashPassword(plainPassword: string): string {
  const password = String(plainPassword || '');
  if (!password) {
    throw new Error('Password cannot be empty.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${SCRYPT_PREFIX}${salt}$${derivedKey}`;
}

export function verifyPassword(
  plainPassword: string | null | undefined,
  storedHash: string | null | undefined
): boolean {
  const candidate = String(plainPassword || '');
  if (!candidate || !storedHash) {
    return false;
  }

  // Never accept legacy hardcoded demo credentials
  if (isBannedDemoPassword(candidate) || isBannedDemoPassword(storedHash)) {
    return false;
  }

  if (storedHash.startsWith(SCRYPT_PREFIX)) {
    const parts = storedHash.slice(SCRYPT_PREFIX.length).split('$');
    if (parts.length !== 2) return false;
    const [salt, keyHex] = parts;
    if (!salt || !keyHex) return false;
    try {
      const expectedBuffer = Buffer.from(keyHex, 'hex');
      const derivedBuffer = crypto.scryptSync(candidate, salt, 64);
      if (expectedBuffer.length !== derivedBuffer.length) return false;
      return crypto.timingSafeEqual(expectedBuffer, derivedBuffer);
    } catch {
      return false;
    }
  }

  // Legacy plaintext non-demo password (will be re-hashed on successful login)
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(String(storedHash), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
