export const inr = (n: number, d = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  }).format(n);

export const pct = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}%`;

/** Market cap etc: Crores / Lakh Crores */
export function inrCompact(n: number) {
  const cr = n / 1e7;
  if (cr >= 1e5) return `₹${(cr / 1e5).toFixed(2)} Lakh Cr`;
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(cr)} Cr`;
}

/** Short rupee label for chips/axes: ₹5K, ₹1L, ₹1Cr */
export function inrShort(n: number) {
  if (n >= 1e7) return `₹${+(n / 1e7).toFixed(2)}Cr`;
  if (n >= 1e5) return `₹${+(n / 1e5).toFixed(2)}L`;
  if (n >= 1e3) return `₹${+(n / 1e3).toFixed(1)}K`;
  return `₹${Math.round(n)}`;
}

export const MIN_AMOUNT = 500;
export const MAX_AMOUNT = 1_00_00_000;

/** Digits only -> number (0 if empty) */
export function parseAmount(text: string): number {
  const digits = text.replace(/\D/g, '').slice(0, 9);
  return digits ? Number(digits) : 0;
}

export const groupIN = (n: number) => (n ? new Intl.NumberFormat('en-IN').format(n) : '');

export function timeAgo(iso: string, now = Date.now()) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const mins = Math.max(0, Math.round((now - t) / 60000));
  if (mins < 60) return `${mins || 1}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
