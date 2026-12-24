import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

function deriveEncryptionKey(): Buffer {
  const secretSource =
    process.env.EXTERNAL_API_ENCRYPTION_KEY ||
    process.env.SESSION_SECRET ||
    process.env.SQL_PASSWORD ||
    process.env.DATABASE_URL ||
    '';
  if (!secretSource) {
    // Ephemeral fallback avoids literal secrets in source code; configure EXTERNAL_API_ENCRYPTION_KEY in production.
    if (!globalThis.__zavoraVaultFallbackKey) {
      globalThis.__zavoraVaultFallbackKey = crypto.randomBytes(32);
    }
    return globalThis.__zavoraVaultFallbackKey;
  }
  return crypto.createHash('sha256').update(secretSource).digest();
}

declare global {
  // eslint-disable-next-line no-var
  var __zavoraVaultFallbackKey: Buffer | undefined;
}

export function encryptSecret(plainText: string): string {
  const clean = String(plainText || '').trim();
  if (!clean) return '';
  const key = deriveEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptSecret(cipherText: string | null | undefined): string {
  const raw = String(cipherText || '').trim();
  if (!raw) return '';
  const parts = raw.split(':');
  if (parts.length !== 3) return '';
  try {
    const key = deriveEncryptionKey();
    const iv = Buffer.from(parts[0], 'base64');
    const tag = Buffer.from(parts[1], 'base64');
    const encrypted = Buffer.from(parts[2], 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

export function generateIntegrationApiKey(): {
  plainKey: string;
  keyPrefix: string;
  keyHash: string;
  keyMasked: string;
} {
  const randomPart = crypto.randomBytes(24).toString('base64url');
  const plainKey = `zv_live_${randomPart}`;
  const keyPrefix = plainKey.slice(0, 12);
  const keyHash = hashIntegrationApiKey(plainKey);
  const keyMasked = `${plainKey.slice(0, 12)}••••••${plainKey.slice(-4)}`;
  return { plainKey, keyPrefix, keyHash, keyMasked };
}

export function hashIntegrationApiKey(plainKey: string): string {
  return crypto.createHash('sha256').update(String(plainKey || '').trim()).digest('hex');
}

export function verifyHashTimingSafe(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a || ''), 'hex');
  const bufB = Buffer.from(String(b || ''), 'hex');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function isBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80')
    );
  }
  return true;
}

export async function validateExternalShopUrl(
  rawUrl: string
): Promise<{ ok: true; baseUrl: string } | { ok: false; error: string }> {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return { ok: false, error: 'শপের সঠিক URL দিন।' };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'সঠিক http অথবা https URL লিখুন (যেমন: https://kenaxbd.com)।' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'শুধুমাত্র https অথবা http লিংক অনুমোদিত।' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.local') ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1'
  ) {
    return { ok: false, error: 'লোকাল বা প্রাইভেট ঠিকানা বাইরের শপ হিসেবে যুক্ত করা যাবে না।' };
  }
  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      return { ok: false, error: 'প্রাইভেট আইপি ঠিকানা অনুমোদিত নয়।' };
    }
  } else {
    try {
      const addrs = await dns.lookup(host, { all: true });
      if (!addrs.length || addrs.some((a) => isBlockedIp(a.address))) {
        return { ok: false, error: 'এই শপের ঠিকানাটি প্রাইভেট নেটওয়ার্কে নির্দেশ করছে — অনুমোদিত নয়।' };
      }
    } catch {
      return { ok: false, error: 'শপের ডোমেইন নাম যাচাই করা যায়নি। সঠিক URL দিন।' };
    }
  }
  // Never keep embedded credentials or query params in base URL
  const safeBase = `${parsed.protocol}//${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}`.replace(/\/+$/, '');
  return { ok: true, baseUrl: safeBase };
}
