import { useState, type FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Check, Gift, LockKeyhole, MapPin, Minus, Plus, Printer, Truck, Utensils, X, Zap } from 'lucide-react';
import { catFallbackPhoto, DISHES, dishPhoto, money, startingPrice, VARIANT_BY_KEY, VARIANTS, type Dish } from '../data/catalog';
import { PERKS, phoneOf, quoteOrder, type BoostRecord, type MemberRecord, type OrderRecord } from '../lib/store';

export interface CartItem {
  key: string;
  id: string;
  name: string;
  size?: string;
  cat: string;
  catName: string;
  unitPrice: number;
  quantity: number;
}

export function BagDrawer({
  open,
  onClose,
  cart,
  onUpdateQty,
  onAddQuick,
  onProceed,
  orders,
  members,
  boost,
  myPhone,
}: {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (key: string, delta: number) => void;
  onAddQuick?: (dish: Dish) => void;
  onProceed: () => void;
  orders: OrderRecord[];
  members: Record<string, MemberRecord>;
  boost: BoostRecord | null;
  myPhone: string;
}) {
  const count = cart.reduce((s, i) => s + i.quantity, 0);
  const q = quoteOrder(
    cart.map((c) => ({ key: c.key, qty: c.quantity })),
    myPhone,
    orders,
    members,
    boost,
  );
  const currentPts = myPhone ? members[myPhone]?.points ?? 0 : 0;
  const projectedPts = currentPts + q.earned;
  const nextPerk = PERKS.find((p) => projectedPts < p.pts) ?? PERKS[PERKS.length - 1];
  const perkPct = Math.min(100, Math.round((projectedPts / nextPerk.pts) * 100));
  const upsellIds = ['mayonnaise', 'french-fries', 'passion-fruit'].filter((id) => !cart.some((c) => c.id === id));

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="fixed right-0 top-0 bottom-0 z-[80] flex w-full max-w-[430px] flex-col border-l border-[var(--line)] bg-[#120e0a] pb-[env(safe-area-inset-bottom,0px)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] p-6">
              <div>
                <h3 className="font-display text-4xl leading-none">
                  Your bag <span className="text-lg text-[var(--gold)]">/ {count}</span>
                </h3>
                <p className="mt-1 text-xs text-[var(--mut)]">Fresh to order from Grill Talab, Karkala.</p>
              </div>
              <button onClick={onClose} className="grid size-9 place-items-center rounded-full border border-[var(--line)] bg-white/5 hover:border-[var(--gold)]">
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {cart.length ? (
                <div className="space-y-4">
                  {cart.map((item) => (
                    <div key={item.key} className="flex items-center gap-3 border-b border-[var(--line)] pb-4">
                      <img
                        src={dishPhoto(item.id)}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.src = catFallbackPhoto(item.cat);
                        }}
                        className="size-14 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between gap-2">
                          <b className="truncate text-sm">{item.name}</b>
                          <strong className="font-mono text-sm text-[var(--gold)]">{money(item.unitPrice * item.quantity)}</strong>
                        </div>
                        <small className="text-xs text-[var(--mut)]">{item.size || 'Regular'}</small>
                        <div className="mt-2 flex items-center gap-2">
                          <button onClick={() => onUpdateQty(item.key, -1)} className="grid size-7 place-items-center rounded-full border border-[var(--line)] bg-white/5 hover:border-[var(--gold)]">
                            <Minus className="size-3" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs">{item.quantity}</span>
                          <button onClick={() => onUpdateQty(item.key, 1)} className="grid size-7 place-items-center rounded-full border border-[var(--line)] bg-white/5 hover:border-[var(--gold)]">
                            <Plus className="size-3" />
                          </button>
                          <button onClick={() => onUpdateQty(item.key, -item.quantity)} className="ml-auto text-[10px] uppercase tracking-wider text-[var(--mut)] hover:text-red-300">
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <Utensils className="mb-4 size-8 text-[var(--mut)]" />
                  <h4 className="font-display text-3xl">Your bag is empty.</h4>
                  <p className="mt-2 text-sm text-[var(--mut)]">Pick a craving and we’ll get the fire going.</p>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-[var(--line)] p-6">
                {/* Goal-Gradient Loyalty Progress */}
                <div className="mb-3 rounded-xl border border-[var(--gold)]/30 bg-[var(--gold)]/[.07] p-3 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="text-[var(--gold)]">
                      {projectedPts >= nextPerk.pts
                        ? `🎉 Unlocked: ${nextPerk.label}!`
                        : `${nextPerk.pts - projectedPts} pts away from ${nextPerk.label}`}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--mut)]">
                      {projectedPts}/{nextPerk.pts}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-gradient-to-r from-[var(--gold)] to-[var(--fire)] transition-all" style={{ width: `${perkPct}%` }} />
                  </div>
                </div>

                {/* Smart 1-Tap Modifier Upsell */}
                {onAddQuick && upsellIds.length > 0 && (
                  <div className="mb-3">
                    <small className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-[var(--mut)]">
                      Complete your meal
                    </small>
                    <div className="flex flex-wrap gap-1.5">
                      {upsellIds.map((id) => {
                        const d = DISHES.find((x) => x.id === id);
                        if (!d) return null;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => onAddQuick(d)}
                            className="rounded-full border border-[var(--line)] bg-white/5 px-2.5 py-1 text-[11px] font-semibold hover:border-[var(--gold)]"
                          >
                            + {d.name} ({money(startingPrice(d))})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {cart.length > 0 && cart.length < 3 && (
                  <div className="mb-3 rounded-xl border border-dashed border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3 py-2 text-xs">
                    Add {3 - cart.length} more dish{3 - cart.length === 1 ? '' : 'es'} for <b className="text-[var(--gold)]">+15 variety bonus pts</b>
                  </div>
                )}
                <div className="mb-1 flex justify-between text-sm">
                  <span className="text-[var(--mut)]">Subtotal</span>
                  <strong className="font-display text-2xl text-[var(--gold)]">{money(q.subtotal)}</strong>
                </div>
                <div className="mb-4 flex justify-between text-xs">
                  <span className="text-[var(--mut)]">You'll earn</span>
                  <b className="text-[var(--gold)]">+{q.earned} pts</b>
                </div>
                <button onClick={onProceed} className="gt-btn gt-btn-gold w-full">
                  Proceed to checkout <ArrowRight className="size-4" />
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function DishModal({
  dish,
  onClose,
  onAdd,
}: {
  dish: Dish | null;
  onClose: () => void;
  onAdd: (dish: Dish, size?: string) => void;
}) {
  if (!dish) return null;
  const variants = VARIANTS.filter((v) => v.id === dish.id);

  return (
    <div onClick={onClose} className="fixed inset-0 z-[90] grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[var(--line)] bg-[#140e0a] shadow-2xl"
      >
        <button onClick={onClose} className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full bg-black/70 text-white hover:bg-black">
          <X className="size-4" />
        </button>
        <img
          src={dishPhoto(dish.id)}
          alt={dish.name}
          onError={(e) => {
            e.currentTarget.src = catFallbackPhoto(dish.cat);
          }}
          className="h-60 w-full object-cover"
        />
        <div className="p-6">
          <span className="gt-kicker text-[10px]">{dish.category}</span>
          <h3 className="mt-2 font-display text-4xl">{dish.name}</h3>
          <p className="mt-1 text-sm text-[var(--mut)]">{dish.description || 'Prepared fresh to order at Grill Talab, Karkala.'}</p>
          <div className="mt-5 space-y-2">
            {variants.map((v) => (
              <div key={v.key} className="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-white/[.03] px-4 py-3">
                <span className="text-sm">
                  <b className="mr-2 font-mono text-xs text-[var(--gold)]">#{v.code}</b>
                  {v.size || 'Regular'}
                </span>
                <div className="flex items-center gap-3">
                  <strong className="font-display text-2xl text-[var(--gold)]">{money(v.price)}</strong>
                  <button
                    onClick={() => {
                      onAdd(dish, v.size || undefined);
                      onClose();
                    }}
                    className="gt-btn gt-btn-gold gt-btn-sm"
                  >
                    + Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function RewardsModal({
  open,
  onClose,
  myPhone,
  onSetPhone,
  members,
}: {
  open: boolean;
  onClose: () => void;
  myPhone: string;
  onSetPhone: (phone: string) => void;
  members: Record<string, MemberRecord>;
}) {
  const [input, setInput] = useState(myPhone);
  if (!open) return null;
  const mem = myPhone ? members[myPhone] : undefined;
  const pts = mem?.points ?? 0;
  const next = PERKS.find((p) => p.pts > pts);

  return (
    <div onClick={onClose} className="fixed inset-0 z-[90] grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[var(--line)] bg-[#140e0a] p-7 shadow-2xl"
      >
        <button onClick={onClose} className="absolute right-4 top-4 grid size-8 place-items-center rounded-full border border-[var(--line)] bg-white/5">
          <X className="size-4" />
        </button>
        <span className="gt-kicker text-[10px]">Grill Talab Rewards</span>
        <h3 className="mt-2 font-display text-4xl">
          Eat. Earn. <span className="font-serif-it text-[var(--gold)]">Repeat.</span>
        </h3>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {[
            ['5 pts', 'Per ₹100 spent'],
            ['2× pts', 'Rare & ₹500+ dishes'],
            ['+15 pts', '3+ dishes in 1 order'],
            ['+30 pts', 'First order bonus'],
          ].map(([big, sub]) => (
            <div key={big} className="rounded-2xl border border-[var(--line)] bg-white/[.03] p-3">
              <b className="font-display text-2xl text-[var(--gold)]">{big}</b>
              <small className="block text-[11px] text-[var(--mut)]">{sub}</small>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = phoneOf(input);
            if (clean.length === 10) onSetPhone(clean);
          }}
          className="mt-4 flex gap-2"
        >
          <input value={input} onChange={(e) => setInput(e.target.value)} inputMode="tel" placeholder="10-digit mobile" className="gt-input flex-1" />
          <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm">
            Check
          </button>
        </form>

        <div className="mt-4 rounded-2xl bg-[var(--gold)]/10 p-4 text-center">
          <span className="text-xs text-[var(--mut)]">{mem ? `${mem.name}'s balance` : 'Your balance'}</span>
          <b className="mt-1 block font-display text-4xl text-[var(--gold)]">{pts} pts</b>
          <small className="text-xs text-[var(--mut)]">
            {next ? `${next.pts - pts} pts to ${next.label}` : 'All perks unlocked!'}
          </small>
        </div>

        <div className="mt-4 space-y-2">
          {PERKS.map((p) => (
            <div
              key={p.pts}
              className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm ${
                pts >= p.pts ? 'border-[var(--gold)]/50 bg-[var(--gold)]/10 text-[var(--cream)]' : 'border-[var(--line)] text-[var(--mut)]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Gift className="size-4 text-[var(--gold)]" /> {p.label}
              </span>
              <b className="font-mono text-xs text-[var(--gold)]">{p.pts} pts</b>
            </div>
          ))}
        </div>

        <a href="#menu" onClick={onClose} className="gt-btn gt-btn-gold mt-5 w-full">
          Start your order →
        </a>
      </motion.div>
    </div>
  );
}

export function CheckoutModal({
  open,
  onClose,
  cart,
  orders,
  members,
  boost,
  myPhone,
  onSubmitOrder,
}: {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  orders: OrderRecord[];
  members: Record<string, MemberRecord>;
  boost: BoostRecord | null;
  myPhone: string;
  onSubmitOrder: (payload: { name: string; phone: string; type: string; pay: string; address: string; redeem: boolean }) => void;
}) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('Guest');
  const [phone, setPhone] = useState(myPhone || '');
  const [type, setType] = useState('Delivery');
  const [pay, setPay] = useState('UPI');
  const [address, setAddress] = useState('');
  const [redeem, setRedeem] = useState(false);

  if (!open) return null;

  const cleanPhone = phoneOf(phone);
  const q = quoteOrder(
    cart.map((c) => ({ key: c.key, qty: c.quantity })),
    cleanPhone,
    orders,
    members,
    boost,
  );
  const mem = cleanPhone ? members[cleanPhone] : undefined;
  const maxRedeem = mem ? Math.min(mem.points || 0, Math.floor(q.subtotal * 0.2)) : 0;
  const finalTotal = Math.max(0, q.subtotal - (redeem ? maxRedeem : 0));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (cleanPhone.length !== 10) {
      setStep(1);
      return;
    }
    onSubmitOrder({ name: name.trim() || 'Guest', phone: cleanPhone, type, pay, address: address.trim() || type, redeem });
    setStep(1);
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[90] grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[var(--line)] bg-[#140e0a] p-7 shadow-2xl"
      >
        <button onClick={onClose} className="absolute right-4 top-4 grid size-8 place-items-center rounded-full border border-[var(--line)] bg-white/5">
          <X className="size-4" />
        </button>
        <span className="gt-kicker text-[10px]">Secure order · 03 steps</span>
        <h3 className="mt-2 font-display text-4xl">Send it to the grill.</h3>

        <div className="my-5 flex items-center gap-2">
          {['Contact', 'Details', 'Confirm'].map((label, idx) => (
            <div key={label} className="flex flex-1 items-center gap-2">
              <span
                className={`grid size-6 shrink-0 place-items-center rounded-full font-mono text-[11px] ${
                  step > idx + 1 ? 'bg-emerald-400 text-black' : step === idx + 1 ? 'bg-[var(--gold)] text-black' : 'bg-white/10 text-[var(--mut)]'
                }`}
              >
                {step > idx + 1 ? <Check className="size-3" /> : idx + 1}
              </span>
              <small className="text-[11px] text-[var(--mut)]">{label}</small>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <>
              <label className="block text-xs text-[var(--mut)]">
                Your name
                <input value={name} onChange={(e) => setName(e.target.value)} required className="gt-input mt-1" placeholder="Full name" />
              </label>
              <label className="block text-xs text-[var(--mut)]">
                Mobile number (10 digits · earns points)
                <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" className="gt-input mt-1" placeholder="9876543210" />
              </label>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {['Delivery', 'Takeaway', 'Dine-in'].map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setType(t)}
                    className={`rounded-xl border py-2.5 text-xs font-bold ${
                      type === t ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)]' : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <label className="block text-xs text-[var(--mut)]">
                {type === 'Dine-in' ? 'Table number / note' : 'Delivery address / note'}
                <input value={address} onChange={(e) => setAddress(e.target.value)} className="gt-input mt-1" placeholder="Street, area, Karkala or Table #" />
              </label>
              <div className="flex items-center gap-3 rounded-xl border border-[var(--line)] bg-white/[.03] p-3 text-xs text-[var(--mut)]">
                <MapPin className="size-4 shrink-0 text-[var(--gold)]" />
                <span>Kitchen: Karkala Bus Stop, Sanoor · 12:45 PM – 11:00 PM</span>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {['UPI', 'Cash', 'Card'].map((p) => (
                  <button
                    type="button"
                    key={p}
                    onClick={() => setPay(p)}
                    className={`rounded-xl border py-2.5 text-xs font-bold ${
                      pay === p ? 'border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)]' : 'border-[var(--line)] text-[var(--mut)]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              {maxRedeem > 0 && (
                <label className="flex items-center gap-2 rounded-xl border border-[var(--gold)]/35 bg-[var(--gold)]/10 p-3 text-xs">
                  <input type="checkbox" checked={redeem} onChange={(e) => setRedeem(e.target.checked)} className="accent-[var(--gold)]" />
                  <span>
                    Redeem <b>{money(maxRedeem)}</b> ({maxRedeem} pts)
                  </span>
                </label>
              )}
              <div className="rounded-xl border border-[var(--gold)]/25 bg-[var(--gold)]/5 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--gold)]">
                  <Zap className="size-3" /> Preview checkout
                </div>
                <p className="mt-1 text-[var(--mut)]">Orders appear live inside Cashier POS &amp; Admin on this device.</p>
              </div>
              <div className="flex justify-between border-t border-[var(--line)] pt-3">
                <span className="text-sm text-[var(--mut)]">Total (+{q.earned} pts)</span>
                <strong className="font-display text-3xl text-[var(--gold)]">{money(finalTotal)}</strong>
              </div>
            </>
          )}

          <div className="flex justify-between gap-3 pt-2">
            <button type="button" onClick={() => (step === 1 ? onClose() : setStep(step - 1))} className="gt-btn gt-btn-ghost">
              {step === 1 ? 'Cancel' : 'Back'}
            </button>
            {step < 3 ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && cleanPhone.length !== 10) return;
                  setStep(step + 1);
                }}
                className="gt-btn gt-btn-gold"
              >
                Continue <ArrowRight className="size-4" />
              </button>
            ) : (
              <button type="submit" className="gt-btn gt-btn-gold">
                Place order <LockKeyhole className="size-4" />
              </button>
            )}
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export function ReceiptModal({ order, onClose }: { order: OrderRecord | null; onClose: () => void }) {
  if (!order) return null;
  return (
    <div id="print-receipt-root" onClick={onClose} className="fixed inset-0 z-[100] grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-7 text-[#1f1b16] shadow-2xl">
        <div className="flex items-start justify-between border-b-2 border-[#1f1b16] pb-3">
          <div>
            <b className="text-xl tracking-wide">GRILL TALAB</b>
            <small className="block text-[10px] text-neutral-500">Karkala Bus Stop, Sanoor · +91 82961 55489</small>
          </div>
          <div className="text-right text-xs font-bold text-amber-800">
            {order.no}
            <small className="block font-normal text-neutral-500">{new Date(order.at).toLocaleString('en-IN')}</small>
          </div>
        </div>
        <p className="mt-3 text-xs">
          <b>{order.name}</b> {order.phone ? `· ${order.phone}` : ''} · {order.type} ({order.pay})
          {order.address ? <span className="block text-neutral-500">{order.address}</span> : null}
        </p>
        <ul className="mt-3 divide-y divide-neutral-200 border-y border-neutral-200 text-xs">
          {order.lines.map((l, idx) => (
            <li key={idx} className="flex justify-between py-2">
              <span>
                {l.qty} × {l.name}
              </span>
              <b>{money(l.price * l.qty)}</b>
            </li>
          ))}
        </ul>
        {(order.used > 0 || order.extraDiscount > 0) && (
          <div className="mt-2 flex justify-between text-xs text-amber-800">
            <span>Discount / Points</span>
            <b>−{money(order.used + order.extraDiscount)}</b>
          </div>
        )}
        <div className="mt-3 flex justify-between border-t-2 border-[#1f1b16] pt-2 text-lg font-extrabold">
          <span>Total</span>
          <span>{money(order.total)}</span>
        </div>
        <div className="mt-3 rounded-lg bg-[#f4efe6] p-2.5 text-xs text-neutral-700">
          Points earned: <b>+{order.earned} pts</b> {order.bonuses.map((b) => `· ${b.label} +${b.pts}`).join(' ')}
        </div>
        <div className="no-print mt-5 flex justify-center gap-3">
          <button onClick={() => window.print()} className="gt-btn gt-btn-gold gt-btn-sm">
            <Printer className="size-3.5" /> Print / Save PDF
          </button>
          <button onClick={onClose} className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-bold text-neutral-700">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export { startingPrice, Truck, VARIANT_BY_KEY };
