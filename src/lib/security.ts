/// <reference types="vite/client" />

export type StaffRole = 'cashier' | 'admin';

const SALT = 'GT-KARKALA-2026-SEC-V1::';
const SESSION_KEY = 'gt3_staff_session';
const LOCK_KEY = 'gt3_staff_lockout';
const CUSTOM_PINS_KEY = 'gt3_staff_pins';
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60 * 1000; // 60 seconds

// Pre-computed salted SHA-256 digests for default PINs ("1234" cashier, "9999" admin).
// Override in production via VITE_CASHIER_PIN_HASH / VITE_ADMIN_PIN_HASH or update inside Admin Portal.
const DEFAULT_CASHIER_PIN = '1234';
const DEFAULT_ADMIN_PIN = '9999';

function fnv1aHex(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export async function hashPin(pin: string): Promise<string> {
  const material = `${SALT}${pin.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(material);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback for non-secure contexts
  return `fb_${fnv1aHex(material)}_${fnv1aHex(material.split('').reverse().join(''))}`;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') return undefined;
      return value;
    });
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function computeIntegrityTag(payload: string): string {
  return `${fnv1aHex(`${SALT}INT::${payload}`)}:${fnv1aHex(`${payload}::GT`)}`;
}

export function sanitizeText(value: string, maxLen = 120): string {
  return String(value ?? '')
    .replace(/[\x00-\x1f\x7f<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

/** Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) before CSV export. */
export function csvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function maskPhone(phone: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `••••••${digits.slice(-4)}`;
}

interface LockState {
  attempts: number;
  lockedUntil: number;
}

function getLockState(): LockState {
  return safeJsonParse<LockState>(sessionStorage.getItem(LOCK_KEY), { attempts: 0, lockedUntil: 0 });
}

function saveLockState(state: LockState) {
  try {
    sessionStorage.setItem(LOCK_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function getLockoutRemainingSec(): number {
  const state = getLockState();
  if (state.lockedUntil > Date.now()) {
    return Math.ceil((state.lockedUntil - Date.now()) / 1000);
  }
  return 0;
}

export function getRemainingAttempts(): number {
  const state = getLockState();
  if (state.lockedUntil && state.lockedUntil <= Date.now()) {
    saveLockState({ attempts: 0, lockedUntil: 0 });
    return MAX_ATTEMPTS;
  }
  return Math.max(0, MAX_ATTEMPTS - state.attempts);
}

async function getExpectedHash(role: StaffRole): Promise<string> {
  const custom = safeJsonParse<Partial<Record<StaffRole, string>>>(localStorage.getItem(CUSTOM_PINS_KEY), {});
  if (custom[role]) return custom[role] as string;
  const envHash = role === 'admin' ? import.meta.env.VITE_ADMIN_PIN_HASH : import.meta.env.VITE_CASHIER_PIN_HASH;
  if (typeof envHash === 'string' && envHash.trim()) return envHash.trim();
  return hashPin(role === 'admin' ? DEFAULT_ADMIN_PIN : DEFAULT_CASHIER_PIN);
}

export async function verifyStaffPin(role: StaffRole, pin: string): Promise<{ ok: boolean; lockedSec?: number; remaining?: number }> {
  const lockSec = getLockoutRemainingSec();
  if (lockSec > 0) return { ok: false, lockedSec: lockSec, remaining: 0 };

  const candidate = await hashPin(pin);
  const expected = await getExpectedHash(role);
  const adminExpected = role === 'cashier' ? await getExpectedHash('admin') : '';

  // Admin PIN can also unlock Cashier POS
  const matched = timingSafeEqual(candidate, expected) || (role === 'cashier' && timingSafeEqual(candidate, adminExpected));

  if (matched) {
    saveLockState({ attempts: 0, lockedUntil: 0 });
    setStaffSession(role);
    return { ok: true };
  }

  const state = getLockState();
  const attempts = (state.lockedUntil && state.lockedUntil <= Date.now() ? 0 : state.attempts) + 1;
  if (attempts >= MAX_ATTEMPTS) {
    saveLockState({ attempts, lockedUntil: Date.now() + LOCKOUT_MS });
    return { ok: false, lockedSec: Math.ceil(LOCKOUT_MS / 1000), remaining: 0 };
  }
  saveLockState({ attempts, lockedUntil: 0 });
  return { ok: false, remaining: MAX_ATTEMPTS - attempts };
}

export async function updateStaffPin(role: StaffRole, newPin: string): Promise<void> {
  const clean = newPin.replace(/\D/g, '');
  if (clean.length < 4 || clean.length > 8) {
    throw new Error('PIN must be 4 to 8 digits');
  }
  const hashed = await hashPin(clean);
  const custom = safeJsonParse<Partial<Record<StaffRole, string>>>(localStorage.getItem(CUSTOM_PINS_KEY), {});
  custom[role] = hashed;
  localStorage.setItem(CUSTOM_PINS_KEY, JSON.stringify(custom));
}

interface StaffSession {
  role: StaffRole;
  expiresAt: number;
}

export function setStaffSession(role: StaffRole): void {
  try {
    const session: StaffSession = { role, expiresAt: Date.now() + SESSION_TTL_MS };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
}

export function hasValidStaffSession(required: StaffRole): boolean {
  const session = safeJsonParse<StaffSession | null>(sessionStorage.getItem(SESSION_KEY), null);
  if (!session || session.expiresAt <= Date.now()) {
    clearStaffSession();
    return false;
  }
  if (required === 'admin' && session.role !== 'admin') return false;
  // Sliding expiration on active use
  setStaffSession(session.role);
  return true;
}

export function clearStaffSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
