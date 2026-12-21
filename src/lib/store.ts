import { VARIANT_BY_KEY, VARIANTS } from '../data/catalog';
import { computeIntegrityTag, safeJsonParse } from './security';

export type ViewMode = 'customer' | 'cashier' | 'admin';
export type OrderStatus = 'New' | 'Preparing' | 'Ready' | 'Completed' | 'Cancelled';

export interface OrderLine {
  key: string;
  name: string;
  price: number;
  qty: number;
  catName: string;
  isCustom?: boolean;
}

export interface OrderRecord {
  no: string;
  at: string;
  name: string;
  phone: string;
  type: string;
  pay: string;
  address: string;
  channel: 'online' | 'counter';
  status: OrderStatus;
  lines: OrderLine[];
  subtotal: number;
  used: number;
  extraDiscount: number;
  total: number;
  earned: number;
  bonuses: { label: string; pts: number }[];
}

export interface MemberRecord {
  phone: string;
  name: string;
  points: number;
  orders: number;
  spent: number;
  last?: number;
}

export interface BookingRecord {
  id: string;
  name: string;
  phone: string;
  date: string;
  time: string;
  timeLabel: string;
  guests: string;
  occasion?: string;
  note: string;
  status: 'Requested' | 'Confirmed';
}

export interface BoostRecord {
  key: string;
  day: string;
}

export const PERKS = [
  { pts: 150, label: 'Free Mojito' },
  { pts: 400, label: '₹100 off' },
  { pts: 800, label: 'Free Family Bucket' },
];

export const KEYS = {
  orders: 'gt3_orders',
  members: 'gt3_members',
  books: 'gt3_books',
  boost: 'gt3_boost',
  seq: 'gt3_seq',
  me: 'gt3_me',
  cart: 'gt3_cart',
};

export const phoneOf = (s: string) => String(s || '').replace(/\D/g, '').slice(-10);
export const todayStr = () => new Date().toLocaleDateString('en-CA');

const SIGNED_KEYS = new Set([KEYS.orders, KEYS.members, KEYS.boost, KEYS.seq]);

export function loadStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    if (SIGNED_KEYS.has(key)) {
      const sig = localStorage.getItem(`${key}_sig`);
      if (sig && sig !== computeIntegrityTag(raw)) {
        // Tampered data detected — reset to safe fallback
        return fallback;
      }
    }
    return safeJsonParse<T>(raw, fallback);
  } catch {
    return fallback;
  }
}

export function saveStore<T>(key: string, value: T): void {
  try {
    const raw = JSON.stringify(value);
    localStorage.setItem(key, raw);
    if (SIGNED_KEYS.has(key)) {
      localStorage.setItem(`${key}_sig`, computeIntegrityTag(raw));
    }
  } catch {
    // ignore quota errors
  }
}

export function quoteOrder(
  lines: { key: string; qty: number; price?: number; name?: string; isCustom?: boolean }[],
  phone: string,
  allOrders: OrderRecord[],
  allMembers: Record<string, MemberRecord>,
  boost: BoostRecord | null,
) {
  const sold: Record<string, number> = {};
  let validOrders = 0;
  allOrders.forEach((o) => {
    if (o.status === 'Cancelled') return;
    validOrders++;
    o.lines.forEach((l) => {
      if (l.key) sold[l.key] = (sold[l.key] || 0) + l.qty;
    });
  });
  const avg = Object.values(sold).reduce((a, b) => a + b, 0) / VARIANTS.length;
  const isRare = (key: string) => validOrders >= 10 && (sold[key] || 0) < avg * 0.5;
  const activeBoostKey = boost && boost.day === todayStr() ? boost.key : null;
  const mem = phone ? allMembers[phone] : undefined;

  let subtotal = 0;
  const linePts = lines.map((l) => {
    const v = !l.isCustom ? VARIANT_BY_KEY[l.key] : undefined;
    const price = v ? v.price : Number(l.price) || 0;
    const title = v ? v.title : l.name || 'Extra';
    const amt = price * l.qty;
    subtotal += amt;
    let mult = 1;
    const tags: string[] = [];
    if (v && isRare(l.key)) {
      mult *= 2;
      tags.push('Discover 2×');
    }
    if (price >= 500) {
      mult *= 2;
      tags.push("Chef's pick 2×");
    }
    if (v && activeBoostKey === l.key) {
      mult *= 2;
      tags.push("Today's boost 2×");
    }
    mult = Math.min(3, mult);
    return { key: l.key, title, qty: l.qty, pts: Math.floor(amt * 0.05 * mult), tag: tags.join(' · ') };
  });

  const bonuses: { label: string; pts: number }[] = [];
  if (lines.length >= 3) bonuses.push({ label: 'Variety bonus (3+ dishes)', pts: 15 });
  if (phone && (!mem || !mem.orders)) bonuses.push({ label: 'Welcome bonus', pts: 30 });
  else if (phone && mem?.last && Date.now() - mem.last < 7 * 864e5) bonuses.push({ label: 'Welcome back bonus', pts: 10 });

  const earned = linePts.reduce((a, l) => a + l.pts, 0) + bonuses.reduce((a, b) => a + b.pts, 0);
  return { subtotal, earned, bonuses, linePts };
}

export function createSampleSeed(): { orders: OrderRecord[]; members: Record<string, MemberRecord> } {
  const now = Date.now();
  const day = 864e5;
  return {
    members: {
      '9876543210': { name: 'Rohan Shetty', phone: '9876543210', points: 185, orders: 3, spent: 2240, last: now - day },
      '9845011223': { name: 'Ayesha Khan', phone: '9845011223', points: 120, orders: 2, spent: 1650, last: now - 3 * 3600000 },
      '9900112233': { name: 'Karthik Poojary', phone: '9900112233', points: 420, orders: 4, spent: 4200, last: now - 2 * day },
    },
    orders: [
      {
        no: 'GT105',
        at: new Date(now - 20 * 60000).toISOString(),
        name: 'Rohan Shetty',
        phone: '9876543210',
        type: 'Delivery',
        pay: 'UPI',
        address: 'Near Bus Stand, Karkala',
        channel: 'online',
        status: 'Preparing',
        lines: [
          { key: 'cheese-zinger-burger', qty: 2, name: 'Cheese Zinger Burger', price: 159, catName: 'Burgers' },
          { key: 'passion-fruit', qty: 2, name: 'Passion Fruit', price: 100, catName: 'Mojitos' },
        ],
        subtotal: 518,
        used: 0,
        extraDiscount: 0,
        total: 518,
        earned: 40,
        bonuses: [{ label: 'Welcome back', pts: 10 }],
      },
      {
        no: 'GT104',
        at: new Date(now - 3 * 3600000).toISOString(),
        name: 'Ayesha Khan',
        phone: '9845011223',
        type: 'Dine-in',
        pay: 'Card',
        address: 'Table 4',
        channel: 'counter',
        status: 'Completed',
        lines: [{ key: 'chicken-mandi|Full', qty: 1, name: 'Chicken Mandi · Full', price: 800, catName: 'Grills & Mandi' }],
        subtotal: 800,
        used: 0,
        extraDiscount: 0,
        total: 800,
        earned: 80,
        bonuses: [],
      },
      {
        no: 'GT103',
        at: new Date(now - day).toISOString(),
        name: 'Karthik Poojary',
        phone: '9900112233',
        type: 'Takeaway',
        pay: 'Cash',
        address: 'Takeaway',
        channel: 'counter',
        status: 'Completed',
        lines: [{ key: 'chicken-al-faham|Full', qty: 1, name: 'Chicken Al-Faham · Full', price: 480, catName: 'Grills & Mandi' }],
        subtotal: 480,
        used: 0,
        extraDiscount: 0,
        total: 480,
        earned: 24,
        bonuses: [],
      },
      {
        no: 'GT102',
        at: new Date(now - 3 * day).toISOString(),
        name: 'Rohan Shetty',
        phone: '9876543210',
        type: 'Dine-in',
        pay: 'UPI',
        address: 'Table 2',
        channel: 'counter',
        status: 'Completed',
        lines: [{ key: 'chicken-delight-pizza|Large', qty: 2, name: 'Chicken Delight Pizza · Large', price: 319, catName: 'Pizza' }],
        subtotal: 638,
        used: 0,
        extraDiscount: 0,
        total: 638,
        earned: 31,
        bonuses: [],
      },
    ],
  };
}
