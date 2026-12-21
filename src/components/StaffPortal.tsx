import { useMemo, useState, type FormEvent } from 'react';
import { Award, BarChart3, Clock3, Download, Flame, Gift, LockKeyhole, Plus, RefreshCw, ShieldCheck, ShoppingBag, Sparkles, Trash2, TrendingUp, Users, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { CATEGORY_LIST, money, VARIANTS, type DishVariant } from '../data/catalog';
import { csvCell, sanitizeText, updateStaffPin } from '../lib/security';
import {
  PERKS,
  phoneOf,
  quoteOrder,
  todayStr,
  type BookingRecord,
  type BoostRecord,
  type MemberRecord,
  type OrderRecord,
  type OrderStatus,
  type ViewMode,
} from '../lib/store';

interface PosLine {
  key: string;
  code: number | 'EXT';
  name: string;
  price: number;
  qty: number;
  catName: string;
  isCustom?: boolean;
}

type PortalTab = 'pos' | 'analytics' | 'orders' | 'points' | 'boost' | 'bookings';

export function StaffPortal({
  view,
  onSwitchView,
  onLockPortal,
  orders,
  members,
  bookings,
  boost,
  onPlaceCounterOrder,
  onUpdateOrderStatus,
  onAdjustPoints,
  onRedeemPerk,
  onSetBoost,
  onConfirmBooking,
  onOpenReceipt,
  onSeedSample,
}: {
  view: ViewMode;
  onSwitchView: (v: ViewMode) => void;
  onLockPortal?: () => void;
  orders: OrderRecord[];
  members: Record<string, MemberRecord>;
  bookings: BookingRecord[];
  boost: BoostRecord | null;
  onPlaceCounterOrder: (payload: {
    name: string;
    phone: string;
    type: string;
    pay: string;
    address: string;
    lines: PosLine[];
    redeem: boolean;
    extraDiscount: number;
  }) => void;
  onUpdateOrderStatus: (no: string, status: OrderStatus) => void;
  onAdjustPoints: (phone: string, name: string, delta: number) => void;
  onRedeemPerk: (phone: string, pts: number) => void;
  onSetBoost: (key: string | null) => void;
  onConfirmBooking: (id: string) => void;
  onOpenReceipt: (order: OrderRecord) => void;
  onSeedSample: () => void;
}) {
  const isAdmin = view === 'admin';
  const [tab, setTab] = useState<PortalTab>(isAdmin ? 'analytics' : 'pos');

  // POS state
  const [posLines, setPosLines] = useState<PosLine[]>([]);
  const [qCode, setQCode] = useState('');
  const [qQty, setQQty] = useState(1);
  const [posCat, setPosCat] = useState('all');
  const [posSearch, setPosSearch] = useState('');
  const [cName, setCName] = useState('Walk-in');
  const [cPhone, setCPhone] = useState('');
  const [cType, setCType] = useState('Dine-in');
  const [cPay, setCPay] = useState('Cash');
  const [redeem, setRedeem] = useState(false);
  const [extDisc, setExtDisc] = useState(0);
  const [billNote, setBillNote] = useState('');
  const [extName, setExtName] = useState('');
  const [extPrice, setExtPrice] = useState('');
  const [extQty, setExtQty] = useState(1);

  // Filters & forms
  const [orderFilter, setOrderFilter] = useState<'all' | 'open' | 'Completed'>('all');
  const [peopleSearch, setPeopleSearch] = useState('');
  const [boostChoice, setBoostChoice] = useState(VARIANTS[0]?.key ?? '');
  const [ptsPhone, setPtsPhone] = useState('');
  const [ptsName, setPtsName] = useState('');
  const [ptsAction, setPtsAction] = useState<'add' | 'deduct'>('add');
  const [ptsAmount, setPtsAmount] = useState(50);
  const [newCashierPin, setNewCashierPin] = useState('');
  const [newAdminPin, setNewAdminPin] = useState('');

  const findPosItem = (raw: string): { item: DishVariant | null; qty: number | null } => {
    const txt = raw.trim();
    if (!txt) return { item: null, qty: null };
    const sh = txt.match(/^#?(\d+)\s*[*xX]\s*(\d+)$/);
    if (sh) return { item: VARIANTS.find((v) => v.code === Number(sh[1])) ?? null, qty: Math.max(1, Number(sh[2]) || 1) };
    const cm = txt.match(/^#?(\d+)$/);
    if (cm) return { item: VARIANTS.find((v) => v.code === Number(cm[1])) ?? null, qty: null };
    const q = txt.toLowerCase();
    return {
      item: VARIANTS.find((v) => v.title.toLowerCase() === q) ?? VARIANTS.find((v) => v.title.toLowerCase().includes(q) || v.catName.toLowerCase().includes(q)) ?? null,
      qty: null,
    };
  };

  const addPosVariant = (v: DishVariant, qty = 1, insertAt: number | null = null) => {
    const cleanQ = Math.max(1, Math.min(99, qty));
    setPosLines((prev) => {
      if (insertAt === null) {
        const idx = prev.findIndex((l) => !l.isCustom && l.key === v.key);
        if (idx >= 0) {
          return prev.map((l, i) => (i === idx ? { ...l, qty: Math.min(99, l.qty + cleanQ) } : l));
        }
        return [...prev, { key: v.key, code: v.code, name: v.title, price: v.price, qty: cleanQ, catName: v.catName }];
      }
      const next = [...prev];
      next.splice(insertAt, 0, { key: v.key, code: v.code, name: v.title, price: v.price, qty: cleanQ, catName: v.catName });
      return next;
    });
    toast.success(`Added #${v.code} ${v.title} × ${cleanQ}`);
  };

  const commitQuick = () => {
    const { item, qty } = findPosItem(qCode);
    if (!item) {
      toast.error('Type a valid item # or dish name');
      return;
    }
    addPosVariant(item, qty ?? qQty);
    setQCode('');
    setQQty(1);
  };

  const quickMatch = findPosItem(qCode);
  const cleanPhone = phoneOf(cPhone);
  const posQuote = quoteOrder(
    posLines.map((l) => ({ key: l.key, qty: l.qty, price: l.price, name: l.name, isCustom: l.isCustom })),
    cleanPhone,
    orders,
    members,
    boost,
  );
  const posMem = cleanPhone.length === 10 ? members[cleanPhone] : undefined;
  const maxRedeem = posMem ? Math.min(posMem.points || 0, Math.floor(posQuote.subtotal * 0.2)) : 0;
  const usedPts = redeem && maxRedeem > 0 ? maxRedeem : 0;
  const finalPosTotal = Math.max(0, posQuote.subtotal - usedPts - Math.max(0, extDisc));

  const dirList = useMemo(() => {
    const q = posSearch.trim().toLowerCase().replace(/^#/, '');
    return VARIANTS.filter((v) => (posCat === 'all' || v.cat === posCat) && (!q || String(v.code).includes(q) || v.title.toLowerCase().includes(q)));
  }, [posCat, posSearch]);

  // Analytics & KPIs
  const validOrders = useMemo(() => orders.filter((o) => o.status !== 'Cancelled'), [orders]);
  const todayOrders = useMemo(() => validOrders.filter((o) => new Date(o.at).toLocaleDateString('en-CA') === todayStr()), [validOrders]);
  const metricSrc = isAdmin ? validOrders : todayOrders;
  const totalSales = metricSrc.reduce((a, o) => a + o.total, 0);
  const openCount = orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status)).length;
  const completedCount = orders.filter((o) => o.status === 'Completed').length;
  const completionRate = orders.length ? Math.round((completedCount / orders.length) * 100) : 100;
  const totalPts = validOrders.reduce((a, o) => a + (o.earned || 0), 0);
  const totalUsedPts = validOrders.reduce((a, o) => a + (o.used || 0), 0);
  const totalDiscounts = validOrders.reduce((a, o) => a + (o.used || 0) + (o.extraDiscount || 0), 0);
  const totalItemsSold = metricSrc.reduce((a, o) => a + o.lines.reduce((s, l) => s + l.qty, 0), 0);
  const avgBill = metricSrc.length ? totalSales / metricSrc.length : 0;
  const maxBill = metricSrc.reduce((m, o) => Math.max(m, o.total), 0);

  const memberList = useMemo(() => Object.values(members), [members]);
  const repeatMembers = memberList.filter((m) => (m.orders || 0) >= 2).length;
  const repeatRate = memberList.length ? Math.round((repeatMembers / memberList.length) * 100) : 0;
  const pendingBookings = bookings.filter((b) => b.status === 'Requested').length;

  const yesterdayStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toLocaleDateString('en-CA');
  }, []);
  const todayRev = todayOrders.reduce((a, o) => a + o.total, 0);
  const yesterdayRev = validOrders.filter((o) => new Date(o.at).toLocaleDateString('en-CA') === yesterdayStr).reduce((a, o) => a + o.total, 0);
  const revDeltaPct = yesterdayRev > 0 ? Math.round(((todayRev - yesterdayRev) / yesterdayRev) * 100) : null;

  const chartDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    const dayOrders = validOrders.filter((o) => new Date(o.at).toDateString() === d.toDateString());
    const rev = dayOrders.reduce((a, o) => a + o.total, 0);
    return { label: d.toLocaleDateString('en-IN', { weekday: 'short' }), rev, count: dayOrders.length };
  });
  const maxDayRev = Math.max(1, ...chartDays.map((d) => d.rev));

  const hourlyRush = useMemo(() => {
    const hours = Array.from({ length: 12 }, (_, idx) => ({ hour: 12 + idx, label: `${12 + idx > 12 ? idx : 12}${12 + idx >= 12 ? 'p' : 'a'}`, rev: 0, count: 0 }));
    validOrders.forEach((o) => {
      const h = new Date(o.at).getHours();
      const slot = hours.find((x) => x.hour === h);
      if (slot) {
        slot.rev += o.total;
        slot.count += 1;
      }
    });
    return hours;
  }, [validOrders]);
  const maxHourRev = Math.max(1, ...hourlyRush.map((h) => h.rev));

  const channelMix = useMemo(() => {
    const online = validOrders.filter((o) => o.channel === 'online');
    const counter = validOrders.filter((o) => o.channel === 'counter');
    return {
      onlineRev: online.reduce((a, o) => a + o.total, 0),
      onlineCount: online.length,
      counterRev: counter.reduce((a, o) => a + o.total, 0),
      counterCount: counter.length,
    };
  }, [validOrders]);

  const orderTypeMix = useMemo(() => {
    const map: Record<string, { count: number; rev: number }> = {};
    validOrders.forEach((o) => {
      const k = o.type || 'Dine-in';
      if (!map[k]) map[k] = { count: 0, rev: 0 };
      map[k].count += 1;
      map[k].rev += o.total;
    });
    return Object.entries(map).sort((a, b) => b[1].rev - a[1].rev);
  }, [validOrders]);

  const topDishes = useMemo(() => {
    const map: Record<string, { qty: number; rev: number }> = {};
    validOrders.forEach((o) =>
      o.lines.forEach((l) => {
        if (!map[l.name]) map[l.name] = { qty: 0, rev: 0 };
        map[l.name].qty += l.qty;
        map[l.name].rev += l.price * l.qty;
      }),
    );
    return Object.entries(map).sort((a, b) => b[1].qty - a[1].qty).slice(0, 6);
  }, [validOrders]);

  const topRevenueDishes = useMemo(() => {
    const map: Record<string, number> = {};
    validOrders.forEach((o) => o.lines.forEach((l) => (map[l.name] = (map[l.name] || 0) + l.price * l.qty)));
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [validOrders]);

  const payBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    validOrders.forEach((o) => (map[o.pay || 'Cash'] = (map[o.pay || 'Cash'] || 0) + o.total));
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [validOrders]);

  const catBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    validOrders.forEach((o) => o.lines.forEach((l) => (map[l.catName || 'Menu'] = (map[l.catName || 'Menu'] || 0) + l.price * l.qty)));
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [validOrders]);

  const topMembers = useMemo(
    () => [...memberList].sort((a, b) => (b.spent || 0) - (a.spent || 0)).slice(0, 5),
    [memberList],
  );

  const exportCsv = () => {
    const rows = [
      ['Order', 'Date', 'Type', 'Customer', 'Phone', 'Payment', 'Total', 'Points', 'Status'],
      ...orders.map((o) => [o.no, new Date(o.at).toLocaleString('en-IN'), o.type, o.name, o.phone, o.pay, o.total, o.earned, o.status]),
    ];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map((v) => csvCell(v)).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = 'grill-talab-sales.csv';
    a.click();
    toast.success('Sales CSV exported');
  };

  const handleCharge = () => {
    if (!posLines.length) {
      toast.error('Add at least one item to the bill');
      return;
    }
    onPlaceCounterOrder({
      name: cName.trim() || 'Walk-in',
      phone: cleanPhone.length === 10 ? cleanPhone : '',
      type: cType,
      pay: cPay,
      address: billNote.trim() || cType,
      lines: posLines,
      redeem,
      extraDiscount: Math.max(0, extDisc),
    });
    setPosLines([]);
    setCPhone('');
    setRedeem(false);
    setExtDisc(0);
    setBillNote('');
  };

  const handlePointsSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ph = phoneOf(ptsPhone);
    if (ph.length !== 10) {
      toast.error('Enter a 10-digit mobile number');
      return;
    }
    const delta = ptsAction === 'deduct' ? -Math.max(1, ptsAmount) : Math.max(1, ptsAmount);
    onAdjustPoints(ph, ptsName.trim(), delta);
    setPtsPhone('');
    setPtsName('');
  };

  const activeBoostKey = boost && boost.day === todayStr() ? boost.key : null;
  const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = { New: 'Preparing', Preparing: 'Ready', Ready: 'Completed' };

  return (
    <div className="min-h-svh bg-[#120e0a] pb-20 pt-24 text-[var(--cream)]">
      <div className="mx-auto max-w-[1480px] px-4 md:px-10">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="gt-kicker text-[10px]">{isAdmin ? 'Owner analytics & operations' : 'Live counter desk'}</span>
            <h1 className="mt-2 font-display text-5xl leading-none md:text-7xl">
              {isAdmin ? (
                <>
                  Admin <span className="font-serif-it text-[var(--ember)]">Dashboard</span>
                </>
              ) : (
                <>
                  Cashier <span className="font-serif-it text-[var(--ember)]">POS</span>
                </>
              )}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <>
                <button onClick={onSeedSample} className="gt-btn gt-btn-ghost gt-btn-sm">
                  <RefreshCw className="size-3.5" /> Sample data
                </button>
                <button onClick={exportCsv} className="gt-btn gt-btn-ghost gt-btn-sm">
                  <Download className="size-3.5" /> Export CSV
                </button>
              </>
            )}
            <button onClick={() => onSwitchView('customer')} className="gt-btn gt-btn-ghost gt-btn-sm">
              ← Back to site
            </button>
            {onLockPortal && (
              <button onClick={onLockPortal} className="gt-btn gt-btn-ghost gt-btn-sm text-[var(--gold)]">
                <LockKeyhole className="size-3.5" /> Lock Portal
              </button>
            )}
          </div>
        </div>

        {/* Sub-tabs */}
        <div className="no-scrollbar mb-6 flex flex-nowrap gap-2 overflow-x-auto rounded-2xl border border-[var(--line)] bg-white/[.03] p-1.5 sm:flex-wrap">
          {[
            ['pos', 'POS Billing', false],
            ['analytics', 'Analytics', true],
            ['orders', `Orders (${openCount})`, false],
            ['points', 'Points & Members', false],
            ['boost', 'Boost & Rules', true],
            ['bookings', 'Bookings', false],
          ]
            .filter(([, , adminOnly]) => isAdmin || !adminOnly)
            .map(([id, label]) => (
              <button
                key={String(id)}
                onClick={() => setTab(id as PortalTab)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === id ? 'bg-gradient-to-r from-[#ffd98f] to-[#ff6a2b] text-[#1a0c03]' : 'text-[var(--mut)] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
        </div>

        {/* KPIs */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            [isAdmin ? 'Total sales' : 'Sales today', money(totalSales), revDeltaPct !== null ? `${revDeltaPct >= 0 ? '+' : ''}${revDeltaPct}% vs yesterday` : `${metricSrc.length} bills`],
            ['Average bill', money(avgBill), `Peak ${money(maxBill)}`],
            ['Items sold', totalItemsSold.toLocaleString('en-IN'), `${metricSrc.length} orders`],
            ['Open kitchen', String(openCount), `${completionRate}% completed`],
            ['Loyalty members', String(memberList.length), `${repeatRate}% repeat rate`],
            ['Points & perks', totalPts.toLocaleString('en-IN'), `${totalUsedPts} pts redeemed`],
          ].map(([lbl, val, sub]) => (
            <div key={lbl} className="gt-glass p-4">
              <small className="text-[10px] font-bold uppercase tracking-widest text-[var(--mut)]">{lbl}</small>
              <b className="mt-1.5 block font-display text-3xl text-[var(--gold)] md:text-4xl">{val}</b>
              <span className="mt-1 block text-[11px] text-[var(--mut)]">{sub}</span>
            </div>
          ))}
        </div>

        {/* TAB 1: NUMBERED POS BILLING */}
        {tab === 'pos' && (
          <div className="grid items-start gap-5 lg:grid-cols-[1.4fr_.95fr]">
            <section className="gt-glass p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-3xl">Current bill</h2>
                <button onClick={() => setPosLines([])} className="rounded-full border border-[var(--line)] px-3 py-1 text-xs text-[var(--mut)] hover:border-[var(--gold)]">
                  Clear bill
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Guest name" className="gt-input" />
                <input value={cPhone} onChange={(e) => setCPhone(e.target.value)} inputMode="tel" placeholder="Mobile (optional · earns pts)" className="gt-input" />
                <select value={cType} onChange={(e) => setCType(e.target.value)} className="gt-input">
                  <option value="Dine-in">Dine-in</option>
                  <option value="Takeaway">Takeaway</option>
                  <option value="Delivery">Delivery</option>
                </select>
              </div>

              {posMem ? (
                <div className="mt-2 inline-block rounded-full border border-[var(--gold)]/35 bg-[var(--gold)]/10 px-3 py-1 text-xs">
                  👋 {posMem.name} · <b className="text-[var(--gold)]">{posMem.points} pts</b>
                </div>
              ) : cleanPhone.length === 10 ? (
                <div className="mt-2 inline-block rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200">
                  New member · +30 welcome pts
                </div>
              ) : null}

              {/* Quick Code Entry */}
              <div className="mt-4 rounded-2xl border border-[var(--gold)]/30 bg-orange-500/[.06] p-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_72px_auto]">
                  <input
                    value={qCode}
                    onChange={(e) => setQCode(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commitQuick())}
                    placeholder="Type item # (e.g. 12 or 12*3) or dish name..."
                    className="gt-input"
                  />
                  <input type="number" min={1} max={99} value={qQty} onChange={(e) => setQQty(Math.max(1, Number(e.target.value) || 1))} className="gt-input text-center" />
                  <button onClick={commitQuick} className="gt-btn gt-btn-gold gt-btn-sm">
                    Add ↵
                  </button>
                </div>
                {qCode.trim() && (
                  <div className="mt-2 flex items-center justify-between rounded-xl bg-black/40 px-3 py-1.5 text-xs">
                    {quickMatch.item ? (
                      <>
                        <span>
                          <b className="text-[var(--gold)]">#{quickMatch.item.code}</b> {quickMatch.item.title} · {money(quickMatch.item.price)} × {quickMatch.qty ?? qQty} ={' '}
                          <b className="text-[var(--gold)]">{money(quickMatch.item.price * (quickMatch.qty ?? qQty))}</b>
                        </span>
                        <button onClick={commitQuick} className="rounded-full bg-[var(--gold)] px-2.5 py-0.5 text-[10px] font-bold text-black">
                          Add
                        </button>
                      </>
                    ) : (
                      <span className="text-red-300">No item matched "{qCode}"</span>
                    )}
                  </div>
                )}
              </div>

              {/* Editable Bill Table */}
              <div className="mt-3 overflow-x-auto rounded-2xl border border-[var(--line)] bg-black/25">
                <table className="w-full min-w-[500px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[10px] uppercase tracking-widest text-[var(--gold)]">
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">Item</th>
                      <th className="p-2.5 text-center">Qty</th>
                      <th className="p-2.5 text-right">Rate</th>
                      <th className="p-2.5 text-right">Amt</th>
                      <th className="p-2.5 text-right">Edit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posLines.map((l, idx) => (
                      <tr key={`${l.key}-${idx}`} className="border-b border-[var(--line)]">
                        <td className="p-2.5">
                          <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${l.isCustom ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[var(--gold)]/15 text-[var(--gold)]'}`}>
                            {l.isCustom ? 'EXT' : `#${l.code}`}
                          </span>
                        </td>
                        <td className="p-2.5 font-semibold">{l.name}</td>
                        <td className="p-2.5">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() =>
                                setPosLines((prev) =>
                                  prev[idx].qty > 1 ? prev.map((x, i) => (i === idx ? { ...x, qty: x.qty - 1 } : x)) : prev.filter((_, i) => i !== idx),
                                )
                              }
                              className="grid size-6 place-items-center rounded-md border border-[var(--line)] bg-white/5"
                            >
                              −
                            </button>
                            <span className="w-6 text-center font-mono">{l.qty}</span>
                            <button
                              onClick={() => setPosLines((prev) => prev.map((x, i) => (i === idx ? { ...x, qty: x.qty + 1 } : x)))}
                              className="grid size-6 place-items-center rounded-md border border-[var(--line)] bg-white/5"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="p-2.5 text-right">{money(l.price)}</td>
                        <td className="p-2.5 text-right font-bold text-[var(--gold)]">{money(l.price * l.qty)}</td>
                        <td className="p-2.5 text-right">
                          <button
                            title="Insert item below"
                            onClick={() => {
                              const raw = (window.prompt('Insert item # (e.g. 5 or 5*2) OR custom like "Extra Cheese:20":') || '').trim();
                              if (!raw) return;
                              if (raw.includes(':')) {
                                const [n, p] = raw.split(':');
                                setPosLines((prev) => {
                                  const next = [...prev];
                                  next.splice(idx + 1, 0, { key: 'EXT', code: 'EXT', name: n.trim() || 'Extra', price: Math.max(0, Number(p) || 0), qty: 1, catName: 'Extras', isCustom: true });
                                  return next;
                                });
                                return;
                              }
                              const { item, qty } = findPosItem(raw);
                              if (!item) toast.error('No item matched');
                              else addPosVariant(item, qty ?? 1, idx + 1);
                            }}
                            className="mr-1 rounded-md border border-[var(--line)] px-1.5 py-0.5 hover:border-[var(--gold)]"
                          >
                            +
                          </button>
                          <button onClick={() => setPosLines((prev) => prev.filter((_, i) => i !== idx))} className="rounded-md border border-[var(--line)] px-1.5 py-0.5 text-red-300">
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!posLines.length && <p className="p-6 text-center text-xs text-[var(--mut)]">Type an item # above or tap any dish from the numbered menu →</p>}
              </div>

              {/* Custom Extra + Discount */}
              <div className="mt-3 grid grid-cols-[1fr_80px_60px_auto] gap-2">
                <input value={extName} onChange={(e) => setExtName(e.target.value)} placeholder="Custom extra (Extra Cheese, Packing)" className="gt-input" />
                <input type="number" min={0} value={extPrice} onChange={(e) => setExtPrice(e.target.value)} placeholder="₹ Rate" className="gt-input" />
                <input type="number" min={1} value={extQty} onChange={(e) => setExtQty(Math.max(1, Number(e.target.value) || 1))} className="gt-input text-center" />
                <button
                  onClick={() => {
                    if (!extName.trim()) return toast.error('Enter extra name');
                    setPosLines((prev) => [...prev, { key: 'EXT', code: 'EXT', name: extName.trim(), price: Math.max(0, Number(extPrice) || 0), qty: extQty, catName: 'Extras', isCustom: true }]);
                    setExtName('');
                    setExtPrice('');
                    setExtQty(1);
                  }}
                  className="rounded-xl border border-[var(--line)] px-3 text-xs font-bold hover:border-[var(--gold)]"
                >
                  + Extra
                </button>
              </div>

              <div className="mt-2.5 grid gap-2 sm:grid-cols-[140px_1fr]">
                <input type="number" min={0} value={extDisc} onChange={(e) => setExtDisc(Math.max(0, Number(e.target.value) || 0))} placeholder="Discount ₹" className="gt-input" />
                <input value={billNote} onChange={(e) => setBillNote(e.target.value)} placeholder="Kitchen / table note (e.g. Table 4, less spicy)" className="gt-input" />
              </div>

              <div className="my-3 grid grid-cols-3 gap-2 rounded-xl border border-[var(--line)] bg-white/[.03] p-1">
                {['Cash', 'UPI', 'Card'].map((p) => (
                  <button key={p} onClick={() => setCPay(p)} className={`rounded-lg py-2 text-xs font-bold ${cPay === p ? 'bg-[var(--gold)] text-black' : 'text-[var(--mut)]'}`}>
                    {p}
                  </button>
                ))}
              </div>

              {maxRedeem > 0 && (
                <label className="mb-3 flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={redeem} onChange={(e) => setRedeem(e.target.checked)} className="accent-[var(--gold)]" />
                  Use points ({money(maxRedeem)})
                </label>
              )}

              <div className="flex items-baseline justify-between border-t border-[var(--line)] pt-3">
                <div>
                  <span className="text-sm text-[var(--mut)]">Total</span>
                  {posLines.length > 0 && <small className="block text-[11px] text-[var(--mut)]">Earns +{posQuote.earned} pts</small>}
                </div>
                <b className="font-display text-5xl text-[var(--gold)]">{money(finalPosTotal)}</b>
              </div>
              <button onClick={handleCharge} className="gt-btn gt-btn-gold mt-3 w-full">
                Charge {money(finalPosTotal)} &amp; Print Receipt
              </button>
            </section>

            {/* Right: Numbered Item Directory */}
            <aside className="gt-glass flex max-h-[680px] flex-col p-5 lg:sticky lg:top-24">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-2xl">Item codes</h3>
                <span className="text-xs text-[var(--mut)]">{dirList.length} items</span>
              </div>
              <input value={posSearch} onChange={(e) => setPosSearch(e.target.value)} placeholder="Filter by # or dish name..." className="gt-input mb-2" />
              <div className="mb-3 flex flex-wrap gap-1">
                {[['all', 'All'], ...CATEGORY_LIST.map((c) => [c.id, c.name])].map(([id, n]) => (
                  <button
                    key={id}
                    onClick={() => setPosCat(id)}
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                      posCat === id ? 'border-transparent bg-[var(--gold)] text-black' : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
                {dirList.map((v) => (
                  <button
                    key={v.key}
                    onClick={() => addPosVariant(v, 1)}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--line)] bg-white/[.02] px-3 py-2 text-left transition hover:border-[var(--gold)]/50 hover:bg-[var(--gold)]/10"
                  >
                    <span className="rounded-md bg-[var(--gold)]/15 px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--gold)]">#{v.code}</span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-xs">{v.title}</b>
                      <small className="block text-[10px] text-[var(--mut)]">{v.catName}</small>
                    </span>
                    <strong className="font-display text-xl text-[var(--gold)]">{money(v.price)}</strong>
                  </button>
                ))}
              </div>
            </aside>
            <div className="gt-glass p-6 lg:col-span-2">
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-3xl">Security &amp; Staff Access PINs</h3>
              </div>
              <p className="mb-4 text-sm text-[var(--mut)]">
                Update the 4–8 digit PINs used to unlock Cashier POS and Admin Analytics. PINs are stored as salted SHA-256 hashes.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('cashier', newCashierPin);
                      setNewCashierPin('');
                      toast.success('Cashier PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newCashierPin}
                    onChange={(e) => setNewCashierPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Cashier PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Cashier PIN
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('admin', newAdminPin);
                      setNewAdminPin('');
                      toast.success('Admin PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newAdminPin}
                    onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Admin PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Admin PIN
                  </button>
                </form>
              </div>
              <p className="mt-3 text-xs text-[var(--mut)]">
                Tip: Keep <code className="text-[var(--gold)]">{sanitizeText('STAFF_API_KEY', 30)}</code> configured in <code className="text-[var(--gold)]">backend/.env</code> when deploying the FastAPI server.
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: ANALYTICS (Admin) */}
        {tab === 'analytics' && isAdmin && (
          <div className="grid gap-5 lg:grid-cols-2">
            {/* Summary Strip */}
            <div className="gt-glass grid grid-cols-2 gap-4 p-5 sm:grid-cols-4 lg:col-span-2">
              <div>
                <small className="text-[10px] font-bold uppercase tracking-widest text-[var(--mut)]">Today's Revenue</small>
                <b className="mt-1 block font-display text-2xl text-[var(--gold)]">{money(todayRev)}</b>
                <span className="text-[11px] text-[var(--mut)]">{todayOrders.length} orders today</span>
              </div>
              <div>
                <small className="text-[10px] font-bold uppercase tracking-widest text-[var(--mut)]">Discounts &amp; Points</small>
                <b className="mt-1 block font-display text-2xl text-[var(--cream)]">{money(totalDiscounts)}</b>
                <span className="text-[11px] text-[var(--mut)]">Total value redeemed</span>
              </div>
              <div>
                <small className="text-[10px] font-bold uppercase tracking-widest text-[var(--mut)]">Pending Tables</small>
                <b className="mt-1 block font-display text-2xl text-[var(--ember)]">{pendingBookings}</b>
                <span className="text-[11px] text-[var(--mut)]">{bookings.length} total requests</span>
              </div>
              <div>
                <small className="text-[10px] font-bold uppercase tracking-widest text-[var(--mut)]">Online vs POS</small>
                <b className="mt-1 block font-display text-2xl text-[var(--gold)]">
                  {channelMix.onlineCount} / {channelMix.counterCount}
                </b>
                <span className="text-[11px] text-[var(--mut)]">
                  {money(channelMix.onlineRev)} · {money(channelMix.counterRev)}
                </span>
              </div>
            </div>

            {/* 7-Day Revenue & Order Count */}
            <div className="gt-glass p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="size-4 text-[var(--gold)]" />
                  <h3 className="font-display text-2xl">7-Day Revenue</h3>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--mut)]">Last 7 days</span>
              </div>
              <div className="grid h-44 grid-cols-7 items-end gap-3 border-b border-[var(--line)] pt-4">
                {chartDays.map((d) => (
                  <div key={d.label} className="flex h-full flex-col items-center justify-end gap-1">
                    {d.rev > 0 && (
                      <span className="text-center text-[10px] leading-tight text-[var(--mut)]">
                        {money(d.rev)}
                        <b className="block text-[9px] text-[var(--gold)]">{d.count}×</b>
                      </span>
                    )}
                    <i
                      className="block w-full max-w-[38px] rounded-t-lg bg-gradient-to-t from-[var(--fire)] to-[var(--gold)]"
                      style={{ height: `${Math.max(d.rev ? 12 : 3, (d.rev / maxDayRev) * 78)}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-7 text-center text-[11px] text-[var(--mut)]">
                {chartDays.map((d) => (
                  <span key={d.label}>{d.label}</span>
                ))}
              </div>
            </div>

            {/* Peak Hours Rush (12 PM – 11 PM) */}
            <div className="gt-glass p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock3 className="size-4 text-[var(--gold)]" />
                  <h3 className="font-display text-2xl">Peak Kitchen Hours</h3>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--mut)]">12 PM – 11 PM</span>
              </div>
              <div className="overflow-x-auto">
                <div className="min-w-[440px]">
                  <div className="grid h-44 grid-cols-12 items-end gap-1.5 border-b border-[var(--line)] pt-4">
                    {hourlyRush.map((h) => (
                      <div key={h.hour} className="flex h-full flex-col items-center justify-end gap-1" title={`${h.label}: ${h.count} orders · ${money(h.rev)}`}>
                        {h.count > 0 && <span className="text-[9px] font-bold text-[var(--gold)]">{h.count}</span>}
                        <i
                          className="block w-full rounded-t-md bg-gradient-to-t from-[var(--ember)]/70 to-[var(--gold)]"
                          style={{ height: `${Math.max(h.rev ? 14 : 4, (h.rev / maxHourRev) * 82)}%` }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 grid grid-cols-12 text-center font-mono text-[9px] text-[var(--mut)]">
                    {hourlyRush.map((h) => (
                      <span key={h.hour}>{h.label}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Top Sellers by Quantity */}
            <div className="gt-glass p-6">
              <div className="mb-4 flex items-center gap-2">
                <Flame className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-2xl">Top Sellers (Units)</h3>
              </div>
              <div className="space-y-3">
                {topDishes.map(([name, info]) => (
                  <div key={name} className="grid grid-cols-[140px_1fr_54px] items-center gap-3 text-xs">
                    <span className="truncate">{name}</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-[var(--gold)] to-[var(--fire)]" style={{ width: `${(info.qty / (topDishes[0]?.[1].qty || 1)) * 100}%` }} />
                    </div>
                    <b className="text-right text-[var(--gold)]">{info.qty} pcs</b>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Dishes by Revenue */}
            <div className="gt-glass p-6">
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-2xl">Top Revenue Dishes</h3>
              </div>
              <div className="space-y-3">
                {topRevenueDishes.map(([name, rev]) => (
                  <div key={name} className="grid grid-cols-[140px_1fr_72px] items-center gap-3 text-xs">
                    <span className="truncate">{name}</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#ffd98f] to-[#ff6a2b]" style={{ width: `${(rev / (topRevenueDishes[0]?.[1] || 1)) * 100}%` }} />
                    </div>
                    <b className="text-right text-[var(--gold)]">{money(rev)}</b>
                  </div>
                ))}
              </div>
            </div>

            {/* By Category */}
            <div className="gt-glass p-6">
              <div className="mb-4 flex items-center gap-2">
                <ShoppingBag className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-2xl">Category Revenue Share</h3>
              </div>
              <div className="space-y-3">
                {catBreakdown.map(([lbl, val]) => {
                  const pct = totalSales > 0 ? Math.round((val / totalSales) * 100) : 0;
                  return (
                    <div key={lbl} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>{lbl}</span>
                        <span>
                          <b className="text-[var(--gold)]">{money(val)}</b> <span className="text-[var(--mut)]">({pct}%)</span>
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div className="h-full rounded-full bg-gradient-to-r from-[var(--gold)] to-[var(--fire)]" style={{ width: `${Math.max(4, pct)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Payment Method & Order Type Mix */}
            <div className="gt-glass p-6">
              <div className="mb-4 flex items-center gap-2">
                <Users className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-2xl">Payments &amp; Order Types</h3>
              </div>
              <div className="space-y-3">
                {payBreakdown.map(([lbl, val]) => {
                  const pct = totalSales > 0 ? Math.round((val / totalSales) * 100) : 0;
                  return (
                    <div key={lbl} className="flex items-center justify-between border-b border-[var(--line)] pb-2 text-sm">
                      <span>
                        {lbl} <small className="text-xs text-[var(--mut)]">({pct}%)</small>
                      </span>
                      <b className="text-[var(--gold)]">{money(val)}</b>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {orderTypeMix.map(([type, info]) => (
                  <div key={type} className="rounded-xl border border-[var(--line)] bg-white/[.03] p-3 text-center">
                    <small className="block text-[10px] font-bold uppercase tracking-wider text-[var(--mut)]">{type}</small>
                    <b className="mt-1 block font-display text-xl text-[var(--gold)]">{info.count}</b>
                    <span className="text-[10px] text-[var(--mut)]">{money(info.rev)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top VIP Loyalty Customers */}
            <div className="gt-glass p-6 lg:col-span-2">
              <div className="mb-4 flex items-center gap-2">
                <Award className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-2xl">Top VIP Loyalty Members</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {topMembers.map((m, idx) => (
                  <div key={m.phone} className="rounded-2xl border border-[var(--line)] bg-white/[.03] p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-[var(--gold)]">#{idx + 1} VIP</span>
                      <span className="text-[11px] text-[var(--mut)]">{m.orders} orders</span>
                    </div>
                    <b className="mt-1 block truncate text-sm">{m.name}</b>
                    <strong className="mt-2 block font-display text-2xl text-[var(--gold)]">{money(m.spent)}</strong>
                    <span className="text-[11px] text-[var(--mut)]">{m.points} pts balance</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="gt-glass p-6 lg:col-span-2">
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-3xl">Security &amp; Staff Access PINs</h3>
              </div>
              <p className="mb-4 text-sm text-[var(--mut)]">
                Update the 4–8 digit PINs used to unlock Cashier POS and Admin Analytics. PINs are stored as salted SHA-256 hashes.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('cashier', newCashierPin);
                      setNewCashierPin('');
                      toast.success('Cashier PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newCashierPin}
                    onChange={(e) => setNewCashierPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Cashier PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Cashier PIN
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('admin', newAdminPin);
                      setNewAdminPin('');
                      toast.success('Admin PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newAdminPin}
                    onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Admin PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Admin PIN
                  </button>
                </form>
              </div>
              <p className="mt-3 text-xs text-[var(--mut)]">
                Tip: Keep <code className="text-[var(--gold)]">{sanitizeText('STAFF_API_KEY', 30)}</code> configured in <code className="text-[var(--gold)]">backend/.env</code> when deploying the FastAPI server.
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: ORDERS */}
        {tab === 'orders' && (
          <div className="gt-glass p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-3xl">Live orders</h3>
              <div className="flex gap-2">
                {(['all', 'open', 'Completed'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setOrderFilter(f)}
                    className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${
                      orderFilter === f ? 'border-transparent bg-[var(--gold)] text-black' : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[10px] uppercase tracking-widest text-[var(--mut)]">
                    <th className="py-2.5">Order</th>
                    <th className="py-2.5">Customer</th>
                    <th className="py-2.5">Items</th>
                    <th className="py-2.5">Total</th>
                    <th className="py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders
                    .filter((o) => (orderFilter === 'all' ? true : orderFilter === 'open' ? !['Completed', 'Cancelled'].includes(o.status) : o.status === orderFilter))
                    .map((o) => {
                      const next = NEXT_STATUS[o.status];
                      return (
                        <tr key={o.no} className="border-b border-[var(--line)]">
                          <td className="py-3">
                            <b>{o.no}</b>
                            <small className="block text-[var(--mut)]">
                              {o.type} · {o.pay}
                            </small>
                          </td>
                          <td className="py-3">
                            {o.name}
                            <small className="block text-[var(--mut)]">{o.phone || 'walk-in'}</small>
                          </td>
                          <td className="py-3">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(', ')}</td>
                          <td className="py-3">
                            <b className="text-[var(--gold)]">{money(o.total)}</b>
                            <small className="block text-[var(--mut)]">+{o.earned} pts</small>
                          </td>
                          <td className="py-3">
                            <div className="flex gap-2">
                              {next ? (
                                <button onClick={() => onUpdateOrderStatus(o.no, next)} className="rounded-full bg-[var(--gold)] px-3 py-1 font-bold text-black">
                                  → {next}
                                </button>
                              ) : (
                                <span className="text-[var(--mut)]">{o.status}</span>
                              )}
                              <button onClick={() => onOpenReceipt(o)} className="rounded-full border border-[var(--line)] px-3 py-1 hover:border-[var(--gold)]">
                                Bill
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            <div className="gt-glass p-6 lg:col-span-2">
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-3xl">Security &amp; Staff Access PINs</h3>
              </div>
              <p className="mb-4 text-sm text-[var(--mut)]">
                Update the 4–8 digit PINs used to unlock Cashier POS and Admin Analytics. PINs are stored as salted SHA-256 hashes.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('cashier', newCashierPin);
                      setNewCashierPin('');
                      toast.success('Cashier PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newCashierPin}
                    onChange={(e) => setNewCashierPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Cashier PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Cashier PIN
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('admin', newAdminPin);
                      setNewAdminPin('');
                      toast.success('Admin PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newAdminPin}
                    onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Admin PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Admin PIN
                  </button>
                </form>
              </div>
              <p className="mt-3 text-xs text-[var(--mut)]">
                Tip: Keep <code className="text-[var(--gold)]">{sanitizeText('STAFF_API_KEY', 30)}</code> configured in <code className="text-[var(--gold)]">backend/.env</code> when deploying the FastAPI server.
              </p>
            </div>
          </div>
        )}

        {/* TAB 4: POINTS & MEMBERS */}
        {tab === 'points' && (
          <div className="space-y-5">
            <div className="gt-glass p-6">
              <h3 className="mb-3 font-display text-3xl">Manual points allocation</h3>
              <form onSubmit={handlePointsSubmit} className="grid gap-2.5 sm:grid-cols-[1fr_1fr_120px_90px_auto]">
                <input value={ptsPhone} onChange={(e) => setPtsPhone(e.target.value)} required inputMode="tel" placeholder="10-digit mobile" className="gt-input" />
                <input value={ptsName} onChange={(e) => setPtsName(e.target.value)} placeholder="Name (if new)" className="gt-input" />
                <select value={ptsAction} onChange={(e) => setPtsAction(e.target.value as 'add' | 'deduct')} className="gt-input">
                  <option value="add">Award (+)</option>
                  <option value="deduct">Deduct (−)</option>
                </select>
                <input type="number" min={1} value={ptsAmount} onChange={(e) => setPtsAmount(Math.max(1, Number(e.target.value) || 1))} className="gt-input" />
                <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                  Apply
                </button>
              </form>
            </div>

            <div className="gt-glass p-6">
              <input value={peopleSearch} onChange={(e) => setPeopleSearch(e.target.value)} placeholder="Search member by name or mobile..." className="gt-input mb-4 max-w-sm" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--line)] text-[10px] uppercase tracking-widest text-[var(--mut)]">
                      <th className="py-2">Name</th>
                      <th className="py-2">Mobile</th>
                      <th className="py-2">Points</th>
                      <th className="py-2">Orders</th>
                      <th className="py-2">Perks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.values(members)
                      .filter((m) => !peopleSearch.trim() || m.name.toLowerCase().includes(peopleSearch.toLowerCase()) || m.phone.includes(peopleSearch))
                      .sort((a, b) => b.points - a.points)
                      .map((m) => (
                        <tr key={m.phone} className="border-b border-[var(--line)]">
                          <td className="py-3 font-bold">{m.name}</td>
                          <td className="py-3 text-[var(--mut)]">{m.phone}</td>
                          <td className="py-3 font-bold text-[var(--gold)]">{m.points} pts</td>
                          <td className="py-3">{m.orders}</td>
                          <td className="py-3">
                            <div className="flex flex-wrap gap-1.5">
                              {PERKS.filter((p) => m.points >= p.pts).map((p) => (
                                <button key={p.pts} onClick={() => onRedeemPerk(m.phone, p.pts)} className="rounded-full border border-[var(--gold)]/40 px-2.5 py-1 text-[10px] font-bold text-[var(--gold)]">
                                  <Gift className="mr-1 inline size-3" /> {p.label}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="gt-glass p-6 lg:col-span-2">
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-3xl">Security &amp; Staff Access PINs</h3>
              </div>
              <p className="mb-4 text-sm text-[var(--mut)]">
                Update the 4–8 digit PINs used to unlock Cashier POS and Admin Analytics. PINs are stored as salted SHA-256 hashes.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('cashier', newCashierPin);
                      setNewCashierPin('');
                      toast.success('Cashier PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newCashierPin}
                    onChange={(e) => setNewCashierPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Cashier PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Cashier PIN
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('admin', newAdminPin);
                      setNewAdminPin('');
                      toast.success('Admin PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newAdminPin}
                    onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Admin PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Admin PIN
                  </button>
                </form>
              </div>
              <p className="mt-3 text-xs text-[var(--mut)]">
                Tip: Keep <code className="text-[var(--gold)]">{sanitizeText('STAFF_API_KEY', 30)}</code> configured in <code className="text-[var(--gold)]">backend/.env</code> when deploying the FastAPI server.
              </p>
            </div>
          </div>
        )}

        {/* TAB 5: BOOST & RULES (Admin) */}
        {tab === 'boost' && isAdmin && (
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="gt-glass p-6">
              <div className="mb-2 flex items-center gap-2">
                <Zap className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-3xl">Today's 2× boost</h3>
              </div>
              <p className="mb-4 text-sm text-[var(--mut)]">Pick one dish. Anyone who orders it earns double points today.</p>
              <select value={boostChoice} onChange={(e) => setBoostChoice(e.target.value)} className="gt-input mb-4">
                {VARIANTS.map((v) => (
                  <option key={v.key} value={v.key}>
                    #{v.code} {v.title}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <button onClick={() => onSetBoost(boostChoice)} className="gt-btn gt-btn-gold gt-btn-sm">
                  Apply boost
                </button>
                <button onClick={() => onSetBoost(null)} className="gt-btn gt-btn-ghost gt-btn-sm">
                  Clear
                </button>
              </div>
              <p className="mt-4 text-xs text-[var(--gold)]">
                {activeBoostKey ? `Active today: ${VARIANTS.find((v) => v.key === activeBoostKey)?.title} (2× points)` : 'No boost active today.'}
              </p>
            </div>

            <div className="gt-glass p-6">
              <div className="mb-2 flex items-center gap-2">
                <Sparkles className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-3xl">Automatic points rules</h3>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[var(--mut)]">
                <li>
                  <b className="text-[var(--cream)]">Base rate:</b> 5 pts per ₹100 spent
                </li>
                <li>
                  <b className="text-[var(--cream)]">Discover 2×:</b> on dishes ordered less often
                </li>
                <li>
                  <b className="text-[var(--cream)]">Chef's pick 2×:</b> on dishes ₹500 and above
                </li>
                <li>
                  <b className="text-[var(--cream)]">Variety +15:</b> when a bill has 3 or more dishes
                </li>
                <li>
                  <b className="text-[var(--cream)]">Welcome +30:</b> first order · <b className="text-[var(--cream)]">Welcome back +10:</b> within 7 days
                </li>
              </ul>
            </div>
            <div className="gt-glass p-6 lg:col-span-2">
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-3xl">Security &amp; Staff Access PINs</h3>
              </div>
              <p className="mb-4 text-sm text-[var(--mut)]">
                Update the 4–8 digit PINs used to unlock Cashier POS and Admin Analytics. PINs are stored as salted SHA-256 hashes.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('cashier', newCashierPin);
                      setNewCashierPin('');
                      toast.success('Cashier PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newCashierPin}
                    onChange={(e) => setNewCashierPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Cashier PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Cashier PIN
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('admin', newAdminPin);
                      setNewAdminPin('');
                      toast.success('Admin PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newAdminPin}
                    onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Admin PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Admin PIN
                  </button>
                </form>
              </div>
              <p className="mt-3 text-xs text-[var(--mut)]">
                Tip: Keep <code className="text-[var(--gold)]">{sanitizeText('STAFF_API_KEY', 30)}</code> configured in <code className="text-[var(--gold)]">backend/.env</code> when deploying the FastAPI server.
              </p>
            </div>
          </div>
        )}

        {/* TAB 6: BOOKINGS */}
        {tab === 'bookings' && (
          <div className="gt-glass p-6">
            <h3 className="mb-4 font-display text-3xl">Table reservation requests</h3>
            {bookings.length ? (
              <div className="divide-y divide-[var(--line)]">
                {bookings.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <b>{b.name}</b> <span className="text-xs text-[var(--mut)]">({b.phone})</span>
                      {b.occasion && b.occasion !== 'Regular Dining' && (
                        <span className="ml-2 rounded-full border border-[var(--gold)]/35 bg-[var(--gold)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--gold)]">
                          {b.occasion}
                        </span>
                      )}
                      <small className="block text-xs text-[var(--mut)]">
                        {b.date} · {b.timeLabel} · {b.guests} guests {b.note ? `· ${b.note}` : ''}
                      </small>
                    </div>
                    {b.status === 'Requested' ? (
                      <button onClick={() => onConfirmBooking(b.id)} className="gt-btn gt-btn-gold gt-btn-sm">
                        Confirm table
                      </button>
                    ) : (
                      <span className="rounded-full border border-emerald-400/40 px-3 py-1 text-xs font-bold text-emerald-300">Confirmed</span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--mut)]">No table requests yet.</p>
            )}
            <div className="gt-glass p-6 lg:col-span-2">
              <div className="mb-2 flex items-center gap-2">
                <ShieldCheck className="size-4 text-[var(--gold)]" />
                <h3 className="font-display text-3xl">Security &amp; Staff Access PINs</h3>
              </div>
              <p className="mb-4 text-sm text-[var(--mut)]">
                Update the 4–8 digit PINs used to unlock Cashier POS and Admin Analytics. PINs are stored as salted SHA-256 hashes.
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('cashier', newCashierPin);
                      setNewCashierPin('');
                      toast.success('Cashier PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newCashierPin}
                    onChange={(e) => setNewCashierPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Cashier PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Cashier PIN
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await updateStaffPin('admin', newAdminPin);
                      setNewAdminPin('');
                      toast.success('Admin PIN updated');
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : 'Invalid PIN');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={8}
                    value={newAdminPin}
                    onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="New Admin PIN (4–8 digits)"
                    className="gt-input flex-1"
                  />
                  <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
                    Save Admin PIN
                  </button>
                </form>
              </div>
              <p className="mt-3 text-xs text-[var(--mut)]">
                Tip: Keep <code className="text-[var(--gold)]">{sanitizeText('STAFF_API_KEY', 30)}</code> configured in <code className="text-[var(--gold)]">backend/.env</code> when deploying the FastAPI server.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export { Plus, Trash2 };
