import { useEffect, useState } from 'react';
import { Flame, Gift, LockKeyhole, Menu, ShoppingBag, X } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { CustomerView } from './components/CustomerView';
import { BagDrawer, CheckoutModal, DishModal, ReceiptModal, RewardsModal, type CartItem } from './components/Modals';
import { StaffAuthModal } from './components/StaffAuthModal';
import { StaffPortal } from './components/StaffPortal';
import { startingPrice, VARIANT_BY_KEY, type Dish } from './data/catalog';
import { clearStaffSession, hasValidStaffSession, sanitizeText, type StaffRole } from './lib/security';
import {
  createSampleSeed,
  KEYS,
  loadStore,
  phoneOf,
  quoteOrder,
  saveStore,
  todayStr,
  type BookingRecord,
  type BoostRecord,
  type MemberRecord,
  type OrderRecord,
  type ViewMode,
} from './lib/store';

export default function App() {
  const [view, setView] = useState<ViewMode>('customer');
  const [authTarget, setAuthTarget] = useState<StaffRole | null>(null);
  const [mobileNav, setMobileNav] = useState(false);

  const requestViewSwitch = (next: ViewMode) => {
    if (next === 'customer') {
      setView('customer');
      return;
    }
    if (hasValidStaffSession(next)) {
      setView(next);
    } else {
      setAuthTarget(next);
    }
  };

  const lockStaffPortal = () => {
    clearStaffSession();
    setView('customer');
    toast.success('Staff portal locked');
  };

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    const saved = loadStore<OrderRecord[]>(KEYS.orders, []);
    return saved.length ? saved : createSampleSeed().orders;
  });
  const [members, setMembers] = useState<Record<string, MemberRecord>>(() => {
    const saved = loadStore<Record<string, MemberRecord>>(KEYS.members, {});
    return Object.keys(saved).length ? saved : createSampleSeed().members;
  });
  const [bookings, setBookings] = useState<BookingRecord[]>(() => loadStore<BookingRecord[]>(KEYS.books, []));
  const [boost, setBoost] = useState<BoostRecord | null>(() => loadStore<BoostRecord | null>(KEYS.boost, null));
  const [myPhone, setMyPhone] = useState<string>(() => loadStore<string>(KEYS.me, '9876543210'));

  const [cart, setCart] = useState<CartItem[]>(() => loadStore<CartItem[]>(KEYS.cart, []));
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [activeDish, setActiveDish] = useState<Dish | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);

  useEffect(() => saveStore(KEYS.orders, orders), [orders]);
  useEffect(() => saveStore(KEYS.members, members), [members]);
  useEffect(() => saveStore(KEYS.books, bookings), [bookings]);
  useEffect(() => saveStore(KEYS.boost, boost), [boost]);
  useEffect(() => saveStore(KEYS.me, myPhone), [myPhone]);
  useEffect(() => saveStore(KEYS.cart, cart), [cart]);

  const myPoints = myPhone ? members[myPhone]?.points ?? 0 : 0;
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const addToCart = (dish: Dish, size?: string) => {
    const chosenSize = size ?? (dish.sizes.length ? dish.sizes[0].label : undefined);
    const key = chosenSize ? `${dish.id}|${chosenSize}` : dish.id;
    const unitPrice = chosenSize ? dish.sizes.find((s) => s.label === chosenSize)?.price ?? startingPrice(dish) : startingPrice(dish);

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.key === key);
      if (idx >= 0) return prev.map((i, k) => (k === idx ? { ...i, quantity: i.quantity + 1 } : i));
      return [...prev, { key, id: dish.id, name: dish.name, size: chosenSize, cat: dish.cat, catName: dish.category, unitPrice, quantity: 1 }];
    });
    toast.success(`${dish.name} added to bag`);
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i)).filter((i) => i.quantity > 0));
  };

  const createOrder = ({
    name,
    phone,
    type,
    pay,
    address,
    lines,
    redeem,
    extraDiscount = 0,
    channel,
  }: {
    name: string;
    phone: string;
    type: string;
    pay: string;
    address: string;
    lines: { key: string; qty: number; price?: number; name?: string; catName?: string; isCustom?: boolean }[];
    redeem: boolean;
    extraDiscount?: number;
    channel: 'online' | 'counter';
  }) => {
    const q = quoteOrder(lines, phone, orders, members, boost);
    const mem = phone ? members[phone] : undefined;
    const used = redeem && mem ? Math.min(mem.points || 0, Math.floor(q.subtotal * 0.2)) : 0;
    const safeExtraDisc = Math.min(q.subtotal, Math.max(0, Number(extraDiscount) || 0));
    const disc = Math.min(q.subtotal, used + safeExtraDisc);
    const nextSeq = loadStore<number>(KEYS.seq, 105) + 1;
    saveStore(KEYS.seq, nextSeq);

    const safeName = sanitizeText(name, 80) || 'Guest';
    const safeAddress = sanitizeText(address, 200);

    const newOrder: OrderRecord = {
      no: `GT${nextSeq}`,
      at: new Date().toISOString(),
      name: safeName,
      phone: phone || '',
      type,
      pay,
      address: safeAddress,
      channel,
      status: channel === 'counter' ? 'Completed' : 'New',
      lines: lines.map((l) => {
        const v = !l.isCustom ? VARIANT_BY_KEY[l.key] : undefined;
        const safeQty = Math.max(1, Math.min(99, Math.round(Number(l.qty) || 1)));
        const safePrice = v ? v.price : Math.max(0, Math.min(50000, Number(l.price) || 0));
        return {
          key: l.key,
          qty: safeQty,
          name: v ? v.title : sanitizeText(l.name || 'Extra', 80) || 'Extra',
          price: safePrice,
          catName: v ? v.catName : sanitizeText(l.catName || 'Extras', 40) || 'Extras',
          isCustom: l.isCustom,
        };
      }),
      subtotal: q.subtotal,
      used,
      extraDiscount: safeExtraDisc,
      total: Math.max(0, q.subtotal - disc),
      earned: q.earned,
      bonuses: q.bonuses,
    };

    setOrders((prev) => [newOrder, ...prev]);

    if (phone) {
      setMembers((prev) => {
        const cur = prev[phone] || { phone, name: name || 'Member', points: 0, orders: 0, spent: 0 };
        return {
          ...prev,
          [phone]: {
            ...cur,
            name: name || cur.name,
            points: Math.max(0, (cur.points || 0) - used + q.earned),
            orders: (cur.orders || 0) + 1,
            spent: (cur.spent || 0) + newOrder.total,
            last: Date.now(),
          },
        };
      });
    }
    return newOrder;
  };

  return (
    <div className="min-h-svh bg-[var(--bg)] pt-[calc(74px+env(safe-area-inset-top,0px))] text-[var(--cream)]">
      {/* Unified Fixed Glass Header (Accessible Everywhere) */}
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-[var(--line)] bg-[#090705]/90 pt-[env(safe-area-inset-top,0px)] backdrop-blur-xl">
        <div className="mx-auto flex h-[74px] max-w-[1480px] items-center justify-between gap-4 px-4 md:px-10">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMobileNav(false);
              setView('customer');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex cursor-pointer items-center gap-3 text-left transition hover:opacity-90"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-[var(--gold)] to-[var(--fire)] text-[#1a0c03] shadow-lg shadow-orange-600/30">
              <Flame className="size-5" />
            </span>
            <span>
              <strong className="block font-display text-2xl leading-none tracking-wider">GRILL TALAB</strong>
              <small className="block font-mono text-[9px] tracking-[.26em] text-[var(--mut)]">
                {view === 'customer' ? 'KARKALA' : view === 'cashier' ? 'CASHIER POS' : 'OWNER ANALYTICS'}
              </small>
            </span>
          </a>

          {view === 'customer' ? (
            <nav className="hidden items-center gap-6 lg:flex">
              {[
                ['#specials', 'Specials'],
                ['#reviews', 'Reviews'],
                ['#booklet', 'Booklet'],
                ['#menu', 'Order'],
                ['#booking', 'Events & Table'],
                ['#orders', 'Track'],
              ].map(([href, label]) => (
                <a key={href} href={href} className="text-xs font-semibold uppercase tracking-widest text-[var(--mut)] transition hover:text-[var(--cream)]">
                  {label}
                </a>
              ))}
            </nav>
          ) : (
            <div className="flex gap-1 rounded-full border border-[var(--line)] bg-white/5 p-1">
              {(['cashier', 'admin'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => requestViewSwitch(mode)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize ${
                    view === mode ? 'bg-gradient-to-r from-[#ffd98f] to-[#ff6a2b] text-[#1a0c03]' : 'text-[var(--mut)]'
                  }`}
                >
                  {mode === 'cashier' ? 'Cashier POS' : 'Admin'}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            {view === 'customer' ? (
              <>
                <button
                  onClick={() => setRewardsOpen(true)}
                  className="hidden items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/5 px-3.5 py-2 text-xs font-bold sm:inline-flex"
                >
                  <Gift className="size-3.5 text-[var(--gold)]" /> {myPoints} pts
                </button>
                <button
                  onClick={() => setCartOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ffd98f] to-[#ff6a2b] px-4 py-2 text-xs font-extrabold text-[#1a0c03]"
                >
                  <ShoppingBag className="size-3.5" /> Bag {cartCount}
                </button>
                <button onClick={() => requestViewSwitch('cashier')} className="hidden rounded-full border border-[var(--line)] px-3 py-2 text-xs font-bold text-[var(--mut)] hover:border-[var(--gold)] md:inline-flex">
                  Cashier
                </button>
                <button onClick={() => requestViewSwitch('admin')} className="hidden rounded-full border border-[var(--line)] px-3 py-2 text-xs font-bold text-[var(--mut)] hover:border-[var(--gold)] md:inline-flex">
                  Admin
                </button>
                <button onClick={() => setMobileNav(!mobileNav)} aria-label="Toggle navigation menu" className="grid size-10 place-items-center rounded-full border border-[var(--line)] lg:hidden">
                  {mobileNav ? <X className="size-4" /> : <Menu className="size-4" />}
                </button>
              </>
            ) : (
              <button
                onClick={lockStaffPortal}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/5 px-3 py-2 text-xs font-bold text-[var(--gold)] hover:border-[var(--gold)]"
              >
                <LockKeyhole className="size-3.5" /> Lock
              </button>
            )}
          </div>
        </div>

        {mobileNav && view === 'customer' && (
          <div className="grid border-t border-[var(--line)] bg-[#120e0a] px-5 py-3 lg:hidden">
            {[
              ['#specials', 'Specials'],
              ['#reviews', 'Reviews'],
              ['#menu', 'Order (81 Dishes)'],
              ['#booking', 'Events & Private Room (5–10)'],
              ['#orders', 'Track order'],
            ].map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMobileNav(false)} className="border-b border-[var(--line)] py-3 text-sm text-[var(--mut)]">
                {label}
              </a>
            ))}
            <button
              onClick={() => {
                setMobileNav(false);
                requestViewSwitch('cashier');
              }}
              className="border-b border-[var(--line)] py-3 text-left text-sm font-bold text-[var(--gold)]"
            >
              Cashier POS →
            </button>
            <button
              onClick={() => {
                setMobileNav(false);
                requestViewSwitch('admin');
              }}
              className="py-3 text-left text-sm font-bold text-[var(--gold)]"
            >
              Admin Analytics →
            </button>
            {view !== 'customer' && (
              <button
                onClick={lockStaffPortal}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white/5 px-3 py-2 text-xs font-bold text-[var(--gold)] hover:border-[var(--gold)]"
              >
                <LockKeyhole className="size-3.5" /> Lock
              </button>
            )}
          </div>
        )}
      </header>

      {view === 'customer' ? (
        <CustomerView
          onAddCart={addToCart}
          onOpenDish={setActiveDish}
          onOpenRewards={() => setRewardsOpen(true)}
          onOpenCart={() => setCartOpen(true)}
          onSwitchView={requestViewSwitch}
          orders={orders}
          bookings={bookings}
          onAddBooking={(b) =>
            setBookings((prev) => [
              {
                ...b,
                name: sanitizeText(b.name, 80) || 'Guest',
                note: sanitizeText(b.note, 250),
                id: `BK-${Date.now()}`,
                status: 'Requested',
              },
              ...prev,
            ])
          }
          cartCount={cartCount}
        />
      ) : (
        <StaffPortal
          view={view}
          onSwitchView={requestViewSwitch}
          onLockPortal={lockStaffPortal}
          orders={orders}
          members={members}
          bookings={bookings}
          boost={boost}
          onPlaceCounterOrder={(p) => {
            const ord = createOrder({ ...p, channel: 'counter' });
            setReceiptOrder(ord);
            toast.success(`Bill ${ord.no} saved!`);
          }}
          onUpdateOrderStatus={(no, status) => {
            setOrders((prev) => prev.map((o) => (o.no === no ? { ...o, status } : o)));
            toast.success(`${no} → ${status}`);
          }}
          onAdjustPoints={(phone, name, delta) => {
            setMembers((prev) => {
              const cur = prev[phone] || { phone, name: name || 'Member', points: 0, orders: 0, spent: 0 };
              return { ...prev, [phone]: { ...cur, name: name || cur.name, points: Math.max(0, (cur.points || 0) + delta) } };
            });
            toast.success(`Points updated (${delta >= 0 ? '+' : ''}${delta} pts)`);
          }}
          onRedeemPerk={(phone, pts) => {
            setMembers((prev) => ({ ...prev, [phone]: { ...prev[phone], points: Math.max(0, prev[phone].points - pts) } }));
            toast.success('Perk redeemed!');
          }}
          onSetBoost={(key) => {
            setBoost(key ? { key, day: todayStr() } : null);
            toast.success(key ? '2× Boost active today!' : 'Boost cleared');
          }}
          onConfirmBooking={(id) => {
            setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'Confirmed' } : b)));
            toast.success('Booking confirmed!');
          }}
          onOpenReceipt={setReceiptOrder}
          onSeedSample={() => {
            const s = createSampleSeed();
            setOrders(s.orders);
            setMembers(s.members);
            toast.success('Sample data loaded');
          }}
        />
      )}

      <BagDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={updateCartQty}
        onAddQuick={(d) => addToCart(d)}
        onProceed={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
        orders={orders}
        members={members}
        boost={boost}
        myPhone={myPhone}
      />

      <DishModal dish={activeDish} onClose={() => setActiveDish(null)} onAdd={addToCart} />

      <RewardsModal open={rewardsOpen} onClose={() => setRewardsOpen(false)} myPhone={myPhone} onSetPhone={(p) => setMyPhone(phoneOf(p))} members={members} />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        orders={orders}
        members={members}
        boost={boost}
        myPhone={myPhone}
        onSubmitOrder={({ name, phone, type, pay, address, redeem }) => {
          const ord = createOrder({
            name,
            phone,
            type,
            pay,
            address,
            lines: cart.map((c) => ({ key: c.key, qty: c.quantity })),
            redeem,
            channel: 'online',
          });
          setMyPhone(phone);
          setCart([]);
          setCheckoutOpen(false);
          setReceiptOrder(ord);
          toast.success(`Order ${ord.no} sent to the grill!`);
        }}
      />

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
      <StaffAuthModal
        targetRole={authTarget}
        onClose={() => setAuthTarget(null)}
        onSuccess={(role) => {
          setAuthTarget(null);
          setView(role);
        }}
      />
      <Toaster theme="dark" position="bottom-right" />
    </div>
  );
}
