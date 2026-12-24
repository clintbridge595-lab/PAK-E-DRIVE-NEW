import { Car } from '../types';
import { INITIAL_FLEET } from '../data/mockData';

export const OFFICIAL_EMAIL = 'pakedrive322@gmail.com';
export const OFFICIAL_PHONE_DISPLAY = '+92 315 2292493';
export const OFFICIAL_WHATSAPP_NUMBER = '923152292493';
export const OFFICIAL_TEL_URL = 'tel:+923152292493';

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoUrl(subject: string, body: string): string {
  return `mailto:${OFFICIAL_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

const LOCKED_FLEET_RATE_MAP: ReadonlyMap<string, { dailyRate: number; tenHourRate: number; rateType: string }> =
  new Map(
    INITIAL_FLEET.map((c) => [
      c.id,
      Object.freeze({
        dailyRate: c.dailyRate,
        tenHourRate: c.tenHourRate,
        rateType: c.rateType,
      }),
    ])
  );

/**
 * Returns the authoritative locked rate for official fleet vehicles so client-side
 * state or storage tampering cannot alter any car's published price.
 */
export function getLockedVehicleRate(car: Car): {
  dailyRate: number;
  tenHourRate: number;
  rateType: string;
} {
  const locked = LOCKED_FLEET_RATE_MAP.get(car.id);
  if (locked) {
    return locked;
  }
  return {
    dailyRate: Math.max(0, Number(car.dailyRate) || 0),
    tenHourRate: Math.max(0, Number(car.tenHourRate) || 0),
    rateType: car.rateType || '/ 10h',
  };
}

/**
 * Strips invisible control characters, bidirectional overrides, and angle brackets
 * from user-entered text before saving or rendering.
 */
export function sanitizeTextInput(raw: string | undefined | null, maxLen = 240): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

/**
 * Formats a Pakistani CNIC strictly as XXXXX-XXXXXXX-X.
 */
export function formatCnicInput(raw: string): string {
  const digits = String(raw ?? '').replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function isValidCnic(val: string): boolean {
  return /^\d{5}-\d{7}-\d$/.test(formatCnicInput(val));
}

/**
 * Masks a CNIC for display on receipts and booking cards (e.g. 42101-•••••••-1).
 */
export function maskCnic(cnic: string | undefined | null): string {
  const formatted = formatCnicInput(String(cnic ?? ''));
  if (!/^\d{5}-\d{7}-\d$/.test(formatted)) {
    return formatted ? '•••••-•••••••-•' : 'Not Provided';
  }
  return `${formatted.slice(0, 5)}-•••••••-${formatted.slice(14)}`;
}

/**
 * Validates Pakistani mobile numbers (+92 3XX XXXXXXX or 03XX XXXXXXX).
 */
export function isValidPakistaniPhone(raw: string): boolean {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('03')) return true;
  if (digits.length === 12 && digits.startsWith('923')) return true;
  if (digits.length === 10 && digits.startsWith('3')) return true;
  return false;
}

export function sanitizePhoneInput(raw: string): string {
  return String(raw ?? '')
    .replace(/[^\d+\-\s()]/g, '')
    .slice(0, 22);
}

/**
 * Validates card numbers using the Luhn checksum algorithm.
 */
export function isValidCardLuhn(raw: string): boolean {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Validates dynamic image URLs to block javascript: or non-image data: schemes.
 */
export function isSafeImageUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = String(url).trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  if (/^https:\/\//i.test(trimmed) || /^http:\/\//i.test(trimmed)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(trimmed)) return true;
  return false;
}

/**
 * Deterministic 4-digit Pickup Security OTP derived from the booking ID & timestamp
 * when a server-issued OTP is not yet present.
 */
export function generateBookingOtp(bookingId: string, createdAtMs: number): string {
  const seed = `${bookingId}|${createdAtMs}|PED-OTP`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = Math.abs(hash >>> 0) % 9000 + 1000;
  return String(code);
}

/**
 * Computes a short tamper-evident SHA-256 verification code in the browser
 * (used as a receipt integrity tag when offline or before server signing completes).
 */
export async function computeBookingIntegrityCode(payload: {
  id: string;
  carId: string;
  totalEstimatedPrice: number;
  dateText: string;
  timeText: string;
  pickupCity: string;
  dropCity: string;
}): Promise<string> {
  const canonical = [
    payload.id,
    payload.carId,
    String(Math.round(payload.totalEstimatedPrice)),
    payload.dateText,
    payload.timeText,
    payload.pickupCity,
    payload.dropCity,
  ].join('|');

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const encoded = new TextEncoder().encode(canonical);
      const digest = await crypto.subtle.digest('SHA-256', encoded);
      const bytes = Array.from(new Uint8Array(digest));
      const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
      return `PED-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
    } catch {
      // Fallback below
    }
  }

  let h1 = 0xdeadbeef ^ canonical.length;
  let h2 = 0x41c6ce57 ^ canonical.length;
  for (let i = 0; i < canonical.length; i += 1) {
    const ch = canonical.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const p1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  const p2 = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  return `PED-${p1}-${p2}`;
}

/**
 * Compresses an uploaded image file to a safe, compact JPEG data URL
 * so CNIC, driving license, selfie, and vehicle photos upload reliably on mobile networks.
 */
export async function compressImageToDataUrl(
  file: File | Blob,
  maxDimension = 900,
  quality = 0.72
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round((img.width || 1) * scale));
    const height = Math.max(1, Math.round((img.height || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing failed on this device.');
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length > 320_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.56);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
