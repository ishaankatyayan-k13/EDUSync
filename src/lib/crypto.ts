/**
 * Client-side Web Crypto API password hashing utility (SHA-256 + per-account salt).
 * Keeps plaintext passwords out of Firestore auth lookup documents.
 */

export function generateSalt(length = 16): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const normalized = `${salt}::${password.trim()}`;
  const encoded = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(
  candidatePassword: string,
  salt: string,
  expectedHash: string
): Promise<boolean> {
  if (!candidatePassword || !salt || !expectedHash) return false;
  const computed = await hashPassword(candidatePassword, salt);
  if (computed.length !== expectedHash.length) return false;
  // Constant-time string comparison
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

export function generateAccessCode(prefix: string, seedNumber: number): string {
  const num = 100 + ((seedNumber * 37) % 899);
  return `${prefix}@${num}`;
}
