import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gift,
  MapPin,
  Package,
  Phone,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Sparkles,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BOOKLET_PAGES,
  catFallbackPhoto,
  DISHES,
  dishPhoto,
  MENU_TABS,
  money,
  priceText,
  SPECIAL_OFFERS,
  VARIANT_BY_KEY,
  VARIANTS,
  type Dish,
} from '../data/catalog';
import { phoneOf, todayStr, type BookingRecord, type OrderRecord, type ViewMode } from '../lib/store';

const FEATURED_BEST = DISHES.filter((d) => d.best);
const TRACK_STEPS = [
  { key: 'New', Icon: Receipt, label: 'Received' },
  { key: 'Preparing', Icon: Flame, label: 'On the grill' },
  { key: 'Ready', Icon: Package, label: 'Ready' },
  { key: 'Completed', Icon: Check, label: 'Served' },
];

const HOUSE_NOTES = [
  { dish: 'Chicken Al-Faham', note: 'Slow-roasted over live charcoal with garlic paste and kubhoos.' },
  { dish: 'Chicken Mandi', note: 'Fragrant spiced rice served in quarter, half, and full platters.' },
  { dish: 'Cheese Zinger & Mojitos', note: 'Fried to order with chilled passion fruit and lime coolers.' },
];

export function CustomerView({
  onAddCart,
  onOpenDish,
  onOpenRewards,
  onOpenCart,
  onSwitchView,
  orders,
  bookings,
  onAddBooking,
  cartCount,
}: {
  onAddCart: (dish: Dish, size?: string) => void;
  onOpenDish: (dish: Dish) => void;
  onOpenRewards: () => void;
  onOpenCart: () => void;
  onSwitchView: (v: ViewMode) => void;
  orders: OrderRecord[];
  bookings: BookingRecord[];
  onAddBooking: (b: Omit<BookingRecord, 'id' | 'status'>) => void;
  cartCount: number;
}) {
  const [featIdx, setFeatIdx] = useState(0);
  const [turned, setTurned] = useState(0);
  const [menuTab, setMenuTab] = useState('Specials');
  const [search, setSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [homePopOpen, setHomePopOpen] = useState(true);
  const [eventPopOpen, setEventPopOpen] = useState(true);
  const [bName, setBName] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bDate, setBDate] = useState(todayStr());
  const [bGuests, setBGuests] = useState('3');
  const [bOccasion, setBOccasion] = useState('Regular dining');
  const [bTime, setBTime] = useState('19:00');
  const [bNote, setBNote] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [demoStep, setDemoStep] = useState<number | null>(null);

  const featDish = FEATURED_BEST[featIdx] ?? DISHES[0];
  const featVar = VARIANTS.find((v) => v.id === featDish.id);

  const filteredDishes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = DISHES.filter((d) => {
      if (vegOnly && d.veg !== true) return false;
      if (q) return d.name.toLowerCase().includes(q) || d.category.toLowerCase().includes(q) || (d.description ?? '').toLowerCase().includes(q);
      if (menuTab === 'Specials') return d.best;
      return d.category === menuTab;
    });
    return !q && menuTab === 'Specials' ? list.slice(0, 6) : list;
  }, [menuTab, search, vegOnly]);

  const handleBooking = (e: FormEvent) => {
    e.preventDefault();
    const clean = phoneOf(bPhone);
    if (clean.length !== 10) {
      toast.error('Enter a 10-digit mobile number');
      return;
    }
    const labelMap: Record<string, string> = {
      '13:00': '1:00 PM',
      '14:30': '2:30 PM',
      '19:00': '7:00 PM',
      '20:00': '8:00 PM',
      '21:00': '9:00 PM',
      '22:00': '10:00 PM',
    };
    onAddBooking({
      name: bName.trim(),
      phone: clean,
      date: bDate,
      time: bTime,
      timeLabel: labelMap[bTime] || bTime,
      guests: bGuests,
      occasion: bOccasion,
      note: bNote.trim(),
    });
    setBName('');
    setBPhone('');
    setBNote('');
    toast.success(
      bOccasion === 'Regular dining'
        ? 'Table request received'
        : `${bOccasion} request received`,
    );
  };

  const playDemoTracker = () => {
    setTrackedOrder(null);
    [0, 1, 2, 3].forEach((step, idx) => {
      setTimeout(() => setDemoStep(step), idx * 900);
    });
  };

  const activeTrackIdx = trackedOrder
    ? TRACK_STEPS.findIndex((s) => s.key === trackedOrder.status)
    : demoStep !== null
      ? demoStep
      : 0;

  return (
    <div className="relative min-h-svh pb-24 md:pb-0">
      {/* HERO */}
      <section id="top" className="relative border-b border-[var(--line)]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
          className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-4 py-10 md:px-10 md:py-16 lg:grid-cols-[1.05fr_.95fr] lg:gap-12"
        >
          <div>
            <p className="text-xs font-medium text-[var(--mut)] tabular-nums">
              Karkala Bus Stop, Sanoor · Open daily 12:45 – 23:00
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.4rem,5.2vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.03em] text-[var(--ink)]">
              Charcoal grill, mandi and burgers in Karkala
            </h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-[var(--ink-2)]">
              Order direct across 81 freshly prepared dishes, reserve a table or our 5–10 guest private room, and earn 5 points per ₹100 on every order.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#menu" className="gt-btn gt-btn-gold">
                Order from menu <ArrowRight className="size-4" strokeWidth={1.75} />
              </a>
              <a href="#booking" className="gt-btn gt-btn-ghost">
                Book table or room
              </a>
            </div>
          </div>

          {/* Grounded Hero Dish Showcase */}
          <div className="gt-glass overflow-hidden p-3 sm:p-4">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[var(--bg)]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={featDish.id}
                  src={dishPhoto(featDish.id)}
                  alt={featDish.name}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
                  onError={(e) => {
                    e.currentTarget.src = catFallbackPhoto(featDish.cat);
                  }}
                  className="size-full object-cover"
                />
              </AnimatePresence>
              <span className="absolute left-3 top-3 rounded-md border border-[var(--line-strong)] bg-[#0d0b09]/85 px-2.5 py-1 font-mono text-xs font-medium text-[var(--accent)] tabular-nums">
                #{featVar?.code ?? featDish.itemNo}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 px-1">
              <div className="min-w-0">
                <span className="text-xs text-[var(--mut)]">{featDish.category}</span>
                <h2 className="truncate font-display text-xl font-medium text-[var(--ink)]">{featDish.name}</h2>
              </div>

              <div className="flex items-center gap-3">
                <strong className="font-display text-2xl font-semibold text-[var(--accent)] tabular-nums">
                  {priceText(featDish)}
                </strong>
                <button
                  type="button"
                  onClick={() => (featDish.sizes.length ? onOpenDish(featDish) : onAddCart(featDish))}
                  className="gt-btn gt-btn-gold gt-btn-sm"
                >
                  {featDish.sizes.length ? 'Select size' : 'Add'}
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] px-1 pt-3">
              <div className="flex gap-1.5">
                {FEATURED_BEST.map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-label={`Show ${d.name}`}
                    onClick={() => setFeatIdx(i)}
                    className={`h-1.5 rounded-full transition-colors ${
                      i === featIdx ? 'w-6 bg-[var(--accent)]' : 'w-2 bg-white/15 hover:bg-white/30'
                    }`}
                  />
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  aria-label="Previous dish"
                  onClick={() => setFeatIdx((i) => (i - 1 + FEATURED_BEST.length) % FEATURED_BEST.length)}
                  className="grid size-8 place-items-center rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] text-[var(--ink-2)] hover:text-[var(--ink)]"
                >
                  <ChevronLeft className="size-4" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  aria-label="Next dish"
                  onClick={() => setFeatIdx((i) => (i + 1) % FEATURED_BEST.length)}
                  className="grid size-8 place-items-center rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] text-[var(--ink-2)] hover:text-[var(--ink)]"
                >
                  <ChevronRight className="size-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>

          {/* Quiet 4-Item Quick Jump Bar */}
          <div className="grid grid-cols-3 gap-3 md:grid-cols-4 lg:col-span-2">
            {[
              ['#specials', 'Specials', 'House signatures'],
              ['#booklet', 'Menu booklet', '12 printed pages'],
              ['#booking', 'Events & Tables', '5–10 guest room'],
              ['#orders', 'Track order', 'Live kitchen status'],
            ].map(([href, title, sub]) => (
              <a
                key={href}
                href={href}
                className={`rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--surface-raised)] ${
                  href === '#booklet' ? 'hidden md:block' : ''
                }`}
              >
                <b className="block text-sm font-medium text-[var(--ink)]">{title}</b>
                <small className="mt-0.5 block text-xs text-[var(--mut)]">{sub}</small>
              </a>
            ))}
          </div>
        </motion.div>
      </section>

      {/* TONIGHT'S HEAT */}
      <section id="specials" className="px-4 py-12 md:px-10 md:py-16">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-8 max-w-2xl">
            <span className="gt-kicker">House specials</span>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight md:text-5xl">
              Signature plates from the grill
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-2)]">
              Order 3 or more dishes in one order to earn a +15 variety bonus.
            </p>
          </div>

          <div className="spec-scroll md:grid md:grid-cols-2 md:gap-5">
            {SPECIAL_OFFERS.map((offer) => {
              const v = VARIANT_BY_KEY[offer.key];
              const dish = DISHES.find((d) => d.id === v?.id) ?? DISHES[0];
              return (
                <article
                  key={offer.key}
                  className="spec-card-m flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--line-strong)] md:grid md:grid-cols-[42%_58%]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[var(--bg)] md:aspect-auto md:min-h-[210px]">
                    <img
                      src={dishPhoto(dish.id, dish.cat)}
                      alt={offer.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = catFallbackPhoto(dish.cat);
                      }}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5 md:p-6">
                    <div>
                      <span className="text-xs font-medium text-[var(--accent)]">
                        {dish.category} · {offer.tag}
                      </span>
                      <h3 className="mt-1.5 font-display text-xl font-medium text-[var(--ink)] md:text-2xl">{offer.title}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--ink-2)]">{offer.desc}</p>
                    </div>
                    <div className="mt-5 flex items-center justify-between pt-2">
                      <strong className="font-display text-2xl font-semibold text-[var(--accent)] tabular-nums">{money(offer.price)}</strong>
                      <button onClick={() => onAddCart(dish)} className="gt-btn gt-btn-gold gt-btn-sm">
                        Add
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* REAL 3D FLIP-BOOK MENU (Desktop / Tablet only) */}
      <section id="booklet" className="hidden border-y border-[var(--line)] bg-[var(--surface)]/50 px-4 py-12 md:block md:px-10 md:py-16">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-8 max-w-2xl">
            <span className="gt-kicker">Printed menu</span>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight md:text-5xl">
              Flip through the booklet
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-2)]">Tap either side of the booklet to turn the 12 printed pages.</p>
          </div>

          <div
            className={`book ${turned === 0 ? 'closed' : turned === 6 ? 'end' : ''}`}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const dir = e.clientX > r.left + r.width / 2 ? 1 : -1;
              setTurned((t) => Math.max(0, Math.min(6, t + dir)));
            }}
          >
            {Array.from({ length: 6 }, (_, i) => {
              const isFlipped = i < turned;
              return (
                <div key={i} className={`leaf ${isFlipped ? 'flipped' : ''}`} style={{ zIndex: isFlipped ? i + 1 : 6 - i }}>
                  <div className="face front">
                    <img src={BOOKLET_PAGES[2 * i]} alt={`Menu page ${2 * i + 1}`} loading="lazy" />
                  </div>
                  <div className="face back">
                    <img src={BOOKLET_PAGES[2 * i + 1]} alt={`Menu page ${2 * i + 2}`} loading="lazy" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              onClick={() => setTurned((t) => Math.max(0, t - 1))}
              disabled={turned === 0}
              aria-label="Previous page"
              className="grid size-10 place-items-center rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] disabled:opacity-30"
            >
              <ChevronLeft className="size-4" strokeWidth={1.5} />
            </button>
            <span className="min-w-[140px] text-center font-mono text-xs text-[var(--ink-2)] tabular-nums">
              {turned === 0 ? 'Cover · Page 1' : turned === 6 ? 'Back cover · Page 12' : `Pages ${2 * turned} – ${2 * turned + 1}`}
            </span>
            <button
              onClick={() => setTurned((t) => Math.min(6, t + 1))}
              disabled={turned === 6}
              aria-label="Next page"
              className="grid size-10 place-items-center rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] disabled:opacity-30"
            >
              <ChevronRight className="size-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </section>

      {/* GUEST HIGHLIGHTS */}
      <section id="reviews" className="border-t border-[var(--line)] px-4 py-12 md:px-10 md:py-16">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="gt-kicker">House favourites</span>
              <h2 className="mt-2 font-display text-3xl font-medium tracking-tight md:text-5xl">
                What regulars order
              </h2>
            </div>
            <span className="font-mono text-xs text-[var(--mut)] tabular-nums">
              +10 bonus pts when returning within 7 days
            </span>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {HOUSE_NOTES.map((item) => (
              <div key={item.dish} className="gt-glass flex flex-col justify-between p-5">
                <div>
                  <h3 className="font-display text-lg font-medium text-[var(--ink)]">{item.dish}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-2)]">{item.note}</p>
                </div>
                <a href="#menu" className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline">
                  Find in menu <ArrowRight className="size-3.5" strokeWidth={1.5} />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FULL MENU */}
      <section id="menu" className="border-t border-[var(--line)] px-4 py-12 md:px-10 md:py-16">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-6 max-w-2xl">
            <span className="gt-kicker tabular-nums">Full menu · 81 dishes</span>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight md:text-5xl">
              Order online
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-2)]">
              Order direct for menu prices and loyalty points.
            </p>
          </div>

          {/* Frictionless 1-Tap Reorder */}
          {orders[0] && orders[0].lines.length > 0 && (
            <div className="gt-glass mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <span className="block text-xs font-medium text-[var(--accent)]">Last order</span>
                <p className="truncate text-sm text-[var(--ink)] tabular-nums">
                  {orders[0].lines.map((l) => `${l.qty}× ${l.name}`).join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  orders[0].lines.forEach((l) => {
                    const v = VARIANT_BY_KEY[l.key];
                    const d = DISHES.find((x) => x.id === v?.id);
                    if (d) onAddCart(d, v?.size);
                  });
                }}
                className="gt-btn gt-btn-gold gt-btn-sm shrink-0"
              >
                Order again
              </button>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-3 border-y border-[var(--line)] py-4">
            <div className="flex min-w-[220px] flex-1 items-center gap-3 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 focus-within:border-[var(--accent)]">
              <Search className="size-4 shrink-0 text-[var(--mut)]" strokeWidth={1.5} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes or #code"
                className="w-full bg-transparent py-2.5 text-sm text-[var(--ink)] outline-none placeholder:text-[var(--mut)]"
              />
            </div>
            <button
              onClick={() => setVegOnly(!vegOnly)}
              className={`rounded-lg border px-4 py-2.5 text-xs font-medium transition-colors ${
                vegOnly
                  ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                  : 'border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink-2)]'
              }`}
            >
              Veg only
            </button>
          </div>

          <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-2">
            {MENU_TABS.map((tab) => {
              const active = menuTab === tab && !search.trim();
              return (
                <button
                  key={tab}
                  onClick={() => setMenuTab(tab)}
                  className={`shrink-0 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--line-strong)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-5">
            {filteredDishes.map((dish) => {
              const firstVar = VARIANTS.find((v) => v.id === dish.id);
              return (
                <article
                  key={dish.id}
                  onClick={() => onOpenDish(dish)}
                  className="gt-glass flex cursor-pointer flex-col overflow-hidden transition-colors hover:border-[var(--line-strong)]"
                >
                  <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[var(--bg)]">
                    <img
                      src={dishPhoto(dish.id, dish.cat)}
                      alt={dish.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = catFallbackPhoto(dish.cat);
                      }}
                      className="absolute inset-0 size-full object-cover"
                    />
                    <span className="absolute left-2.5 top-2.5 rounded-md border border-[var(--line-strong)] bg-[#0d0b09]/85 px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)] tabular-nums">
                      #{firstVar?.code}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5 md:p-4">
                    <span className="text-xs text-[var(--mut)]">{dish.category}</span>
                    <b className="mt-1 font-display text-base font-medium leading-snug text-[var(--ink)] md:text-lg">{dish.name}</b>
                    {dish.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--ink-2)]">{dish.description}</p>
                    )}
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <strong className="font-display text-lg font-semibold text-[var(--accent)] tabular-nums md:text-xl">
                        {priceText(dish)}
                      </strong>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (dish.sizes.length) onOpenDish(dish);
                          else onAddCart(dish);
                        }}
                        className="gt-btn gt-btn-gold gt-btn-sm"
                      >
                        {dish.sizes.length ? 'Sizes' : 'Add'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* BOOK A TABLE & EVENTS */}
      <section id="booking" className="border-t border-[var(--line)] bg-[var(--surface)]/40 px-4 py-12 md:px-10 md:py-16">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-8 max-w-2xl">
            <span className="gt-kicker">Tables &amp; Private Event Room · 5–10 guests</span>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight md:text-5xl">
              Book a table or room
            </h2>
            <p className="mt-2 text-sm text-[var(--ink-2)]">
              Hosting a Birthday, Anniversary, or College Farewell? Reserve our private room with seating area for 5–10 people.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={handleBooking} className="gt-glass grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <div className="sm:col-span-2">
                <span className="mb-2 block text-xs font-medium text-[var(--ink-2)]">
                  Occasion
                </span>
                <div className="flex flex-wrap gap-2">
                  {['Regular dining', 'Birthday party', 'Anniversary', 'College farewell', 'Private room (5–10)'].map((occ) => (
                    <button
                      type="button"
                      key={occ}
                      onClick={() => {
                        setBOccasion(occ);
                        if (occ !== 'Regular dining' && !['5–6', '7–10'].includes(bGuests)) {
                          setBGuests('5–6');
                        }
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        bOccasion === occ
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'border-[var(--line-strong)] bg-[var(--bg)] text-[var(--ink-2)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {occ}
                    </button>
                  ))}
                </div>
              </div>

              <label className="text-xs font-medium text-[var(--ink-2)]">
                Name
                <input value={bName} onChange={(e) => setBName(e.target.value)} required placeholder="Full name" className="gt-input mt-1.5" />
              </label>
              <label className="text-xs font-medium text-[var(--ink-2)]">
                Mobile
                <input value={bPhone} onChange={(e) => setBPhone(e.target.value)} required inputMode="tel" placeholder="10-digit mobile" className="gt-input mt-1.5" />
              </label>
              <label className="text-xs font-medium text-[var(--ink-2)] sm:col-span-2">
                Date
                <input type="date" value={bDate} min={todayStr()} onChange={(e) => setBDate(e.target.value)} required className="gt-input mt-1.5" />
              </label>

              <div className="sm:col-span-2">
                <span className="mb-2 block text-xs font-medium text-[var(--ink-2)]">
                  Guests (private room fits 5–10)
                </span>
                <div className="flex flex-wrap gap-2">
                  {['2', '3', '4', '5–6', '7–10'].map((g) => (
                    <button
                      type="button"
                      key={g}
                      onClick={() => setBGuests(g)}
                      className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                        bGuests === g
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'border-[var(--line-strong)] bg-[var(--bg)] text-[var(--ink-2)]'
                      }`}
                    >
                      {g} Guests
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2">
                <span className="mb-2 block text-xs font-medium text-[var(--ink-2)]">Preferred time</span>
                <div className="flex flex-wrap gap-2">
                  {[
                    ['13:00', '1:00 PM'],
                    ['14:30', '2:30 PM'],
                    ['19:00', '7:00 PM'],
                    ['20:00', '8:00 PM'],
                    ['21:00', '9:00 PM'],
                    ['22:00', '10:00 PM'],
                  ].map(([val, lbl]) => (
                    <button
                      type="button"
                      key={val}
                      onClick={() => setBTime(val)}
                      className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                        bTime === val
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                          : 'border-[var(--line-strong)] bg-[var(--bg)] text-[var(--ink-2)]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <label className="text-xs font-medium text-[var(--ink-2)] sm:col-span-2">
                Event or seating note
                <input value={bNote} onChange={(e) => setBNote(e.target.value)} placeholder="Cake space, farewell group, seating preference" className="gt-input mt-1.5" />
              </label>
              <button type="submit" className="gt-btn gt-btn-gold sm:col-span-2">
                {bOccasion === 'Regular dining' ? 'Request table' : `Request ${bOccasion}`}
              </button>
            </form>

            <div className="gt-glass flex flex-col justify-between p-5 sm:p-6">
              <div>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h3 className="font-display text-2xl font-medium">Your requests</h3>
                  <span className="font-mono text-xs text-[var(--mut)] tabular-nums">
                    12:45 PM – 11:00 PM
                  </span>
                </div>
                {bookings.length ? (
                  <div className="space-y-2.5">
                    {bookings.slice(0, 4).map((b) => (
                      <div key={b.id} className="flex items-center justify-between border-b border-[var(--line)] pb-2.5 text-sm">
                        <div>
                          <b className="font-medium text-[var(--ink)]">{b.name}</b> <span className="text-xs text-[var(--mut)] tabular-nums">· {b.guests} guests</span>
                          {b.occasion && b.occasion !== 'Regular dining' && (
                            <span className="ml-2 rounded-md border border-[var(--line-strong)] bg-[var(--surface-raised)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                              {b.occasion}
                            </span>
                          )}
                          <small className="mt-0.5 block text-xs text-[var(--mut)] tabular-nums">
                            {b.date} · {b.timeLabel}
                          </small>
                        </div>
                        <span className="rounded-md border border-[var(--line-strong)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent)]">
                          {b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--mut)]">No requests yet. Submitted bookings appear here.</p>
                )}
              </div>
              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[var(--line)] pt-4 text-xs">
                <div>
                  <small className="block text-[11px] text-[var(--mut)]">Location</small>
                  <a
                    href="https://maps.google.com/?q=Grill+Talab+Karkala+Bus+Stop+Sanoor"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 flex items-center gap-1.5 font-medium text-[var(--ink)] hover:text-[var(--accent)]"
                  >
                    <MapPin className="size-4 shrink-0 text-[var(--mut)]" strokeWidth={1.5} /> Karkala Bus Stop, Sanoor
                  </a>
                </div>
                <div>
                  <small className="block text-[11px] text-[var(--mut)]">Phone</small>
                  <a href="tel:+918296155489" className="mt-1 flex items-center gap-1.5 font-medium text-[var(--ink)] tabular-nums hover:text-[var(--accent)]">
                    <Phone className="size-4 shrink-0 text-[var(--mut)]" strokeWidth={1.5} /> +91 82961 55489
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRACK YOUR FOOD */}
      <section id="orders" className="border-t border-[var(--line)] px-4 py-12 md:px-10 md:py-16">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-8 max-w-2xl">
            <span className="gt-kicker">Order status</span>
            <h2 className="mt-2 font-display text-3xl font-medium tracking-tight md:text-5xl">
              Track your order
            </h2>
          </div>

          <div className="gt-glass mx-auto max-w-2xl p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="font-display text-2xl font-medium">Live kitchen status</h3>
              <button onClick={playDemoTracker} className="gt-btn gt-btn-ghost gt-btn-sm">
                <Zap className="size-4 text-[var(--accent)]" strokeWidth={1.5} /> Preview steps
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const found = orders.find((o) => o.phone === phoneOf(trackPhone));
                if (found) {
                  setDemoStep(null);
                  setTrackedOrder(found);
                } else {
                  toast.error('No order found for that mobile number');
                }
              }}
              className="mb-6 flex flex-col gap-2 sm:flex-row"
            >
              <input
                value={trackPhone}
                onChange={(e) => setTrackPhone(e.target.value)}
                inputMode="tel"
                placeholder="10-digit mobile number"
                className="gt-input flex-1"
              />
              <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm shrink-0">
                Track
              </button>
            </form>

            <div className="grid grid-cols-4 gap-2 text-center">
              {TRACK_STEPS.map((s, idx) => {
                const active = idx <= activeTrackIdx;
                const StepIcon = s.Icon;
                return (
                  <div key={s.key} className="flex flex-col items-center gap-2">
                    <span
                      className={`grid size-10 place-items-center rounded-lg border transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]'
                          : 'border-[var(--line)] bg-[var(--bg)] text-[var(--mut)]'
                      }`}
                    >
                      <StepIcon className="size-4" strokeWidth={1.5} />
                    </span>
                    <span className={`text-xs ${active ? 'font-medium text-[var(--ink)]' : 'text-[var(--mut)]'}`}>{s.label}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-center text-xs text-[var(--mut)] tabular-nums">
              {trackedOrder ? `Order ${trackedOrder.no} · ${money(trackedOrder.total)} · ${trackedOrder.status}` : 'Enter your mobile number or preview steps above'}
            </p>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[var(--line)] bg-[var(--surface)] px-5 pb-28 pt-12 text-xs text-[var(--ink-2)] md:px-10 md:pb-12">
        <div className="mx-auto grid max-w-[1440px] gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-lg bg-[var(--accent)] text-[var(--accent-ink)]">
                <Flame className="size-4" strokeWidth={1.75} />
              </span>
              <div>
                <b className="block font-display text-lg font-semibold leading-none text-[var(--ink)]">Grill Talab</b>
                <small className="text-[11px] text-[var(--mut)]">Karkala</small>
              </div>
            </div>
            <p className="mt-3 max-w-xs leading-relaxed text-[var(--mut)]">
              Charcoal Al-Faham, Chicken Mandi, burgers, pizza, shawarma and mojitos. Open daily until 11 PM.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-medium text-[var(--ink)]">Explore</h4>
            <ul className="space-y-2 text-[var(--mut)]">
              <li><a href="#specials" className="hover:text-[var(--ink)]">House specials</a></li>
              <li><a href="#reviews" className="hover:text-[var(--ink)]">What regulars order</a></li>
              <li><a href="#menu" className="hover:text-[var(--ink)]">Full menu (81 dishes)</a></li>
              <li><a href="#booking" className="hover:text-[var(--ink)]">Events &amp; Private room (5–10)</a></li>
              <li><a href="#orders" className="hover:text-[var(--ink)]">Track live order</a></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-medium text-[var(--ink)]">Visit &amp; Events</h4>
            <ul className="space-y-2 text-[var(--mut)]">
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0 text-[var(--mut)]" strokeWidth={1.5} />
                <a
                  href="https://maps.google.com/?q=Grill+Talab+Karkala+Bus+Stop+Sanoor"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[var(--ink)]"
                >
                  Karkala Bus Stop, Sanoor, Karnataka
                </a>
              </li>
              <li className="tabular-nums">Open daily · 12:45 PM – 11:00 PM</li>
              <li>
                <a href="tel:+918296155489" className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)] tabular-nums hover:text-[var(--accent)]">
                  <Phone className="size-4 text-[var(--mut)]" strokeWidth={1.5} /> +91 82961 55489
                </a>
              </li>
              <li>Birthdays · Anniversaries · College farewells (5–10 guests)</li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-medium text-[var(--ink)]">Loyalty &amp; Staff</h4>
            <div className="flex flex-wrap gap-2">
              <button onClick={onOpenRewards} className="gt-btn gt-btn-ghost gt-btn-sm">
                Rewards perks
              </button>
              <button onClick={() => onSwitchView('cashier')} className="gt-btn gt-btn-ghost gt-btn-sm">
                Cashier POS
              </button>
              <button onClick={() => onSwitchView('admin')} className="gt-btn gt-btn-ghost gt-btn-sm">
                Admin
              </button>
            </div>
            <a href="#booking" className="gt-btn gt-btn-gold gt-btn-sm mt-3 inline-flex">
              Book private room
            </a>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-[1440px] flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-6 text-xs text-[var(--mut)]">
          <span>© {new Date().getFullYear()} Grill Talab Karkala</span>
          <span>Eat · Earn · Repeat</span>
        </div>
      </footer>

      {/* EVENT ROOM HOVERING POP-UP ON VISIT */}
      <AnimatePresence>
        {eventPopOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
            onClick={() => setEventPopOpen(false)}
            className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="gt-glass relative max-h-[90svh] w-full max-w-lg overflow-y-auto border-[var(--line-strong)] p-6 sm:p-8"
            >
              <button
                type="button"
                aria-label="Close event announcement"
                onClick={() => setEventPopOpen(false)}
                className="absolute right-4 top-4 grid size-9 place-items-center rounded-lg border border-[var(--line)] bg-[var(--surface-raised)] text-base text-[var(--ink-2)] hover:text-[var(--ink)]"
              >
                ×
              </button>

              <span className="gt-kicker">Private party room · 5–10 guests</span>
              <h3 className="mt-2 font-display text-3xl font-medium leading-tight text-[var(--ink)] sm:text-4xl">
                Birthdays, Anniversaries &amp; College Farewells
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-2)]">
                Private room with comfortable seating area for 5–10 people available for celebrations and group get-togethers. Order directly from the menu.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="#booking"
                  onClick={() => setEventPopOpen(false)}
                  className="gt-btn gt-btn-gold"
                >
                  <CalendarDays className="size-4" strokeWidth={1.75} /> Book event room
                </a>
                <button
                  type="button"
                  onClick={() => setEventPopOpen(false)}
                  className="gt-btn gt-btn-ghost"
                >
                  View menu
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HOME REWARDS POP-UP */}
      {homePopOpen && (
        <div className="gt-glass fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-3.5 right-3.5 z-40 border-[var(--line-strong)] p-4 sm:bottom-6 sm:left-auto sm:right-6 sm:w-80">
          <button
            onClick={() => setHomePopOpen(false)}
            aria-label="Dismiss rewards notice"
            className="absolute right-3 top-3 grid size-7 place-items-center rounded-lg border border-[var(--line)] text-xs text-[var(--mut)] hover:text-[var(--ink)]"
          >
            ×
          </button>
          <span className="gt-kicker text-xs">Grill Talab Rewards</span>
          <b className="mt-1 block font-display text-xl font-medium text-[var(--ink)]">
            Eat. Earn. Repeat
          </b>
          <p className="mt-1 text-xs text-[var(--ink-2)] tabular-nums">
            5 pts per ₹100 · +30 pts first order · Free Mojito at 150 pts
          </p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                setHomePopOpen(false);
                onOpenRewards();
              }}
              className="gt-btn gt-btn-gold gt-btn-sm"
            >
              <Gift className="size-4" strokeWidth={1.75} /> View perks
            </button>
            <a href="#menu" className="gt-btn gt-btn-ghost gt-btn-sm">
              Order now
            </a>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAV */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex justify-around border-t border-[var(--line)] bg-[#0d0b09]/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pt-2 backdrop-blur-md md:hidden">
        <a href="#menu" className="flex flex-col items-center gap-0.5 text-[11px] text-[var(--mut)]">
          <Search className="size-4" strokeWidth={1.5} /> Menu
        </a>
        <a href="#specials" className="flex flex-col items-center gap-0.5 text-[11px] text-[var(--mut)]">
          <Flame className="size-4" strokeWidth={1.5} /> Specials
        </a>
        <button onClick={onOpenCart} className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-[var(--accent)] tabular-nums">
          <ShoppingBag className="size-4" strokeWidth={1.5} /> Bag {cartCount}
        </button>
        <a href="#booking" className="flex flex-col items-center gap-0.5 text-[11px] text-[var(--mut)]">
          <CalendarDays className="size-4" strokeWidth={1.5} /> Book
        </a>
      </div>
    </div>
  );
}

export { Plus, Sparkles };
