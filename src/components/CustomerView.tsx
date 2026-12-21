import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Flame, Gift, MapPin, Phone, Plus, Search, ShoppingBag, Sparkles, Zap } from 'lucide-react';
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
const LOCAL_REVIEWS = [
  { name: 'Rohan S.', tag: 'Chicken Al-Faham · 4th visit', quote: 'Smoky charcoal crust every single time. Came once after 9 PM and now it is our Friday ritual.' },
  { name: 'Aishwarya K.', tag: 'Passion Fruit Mojito + Zinger', quote: 'Unlocked my free Mojito on visit #2 with loyalty points. Way fresher than ordering through apps.' },
  { name: 'Zaid M.', tag: 'Chicken Mandi · Family', quote: 'Booked a table at 8 PM on Saturday — walked straight in while others waited. Worth every rupee.' },
];
const SPECIAL_DEMAND = ['42 ordered tonight', 'Family favourite', '38 ordered tonight', 'Top chilled pick'];
const TRACK_STEPS = [
  { key: 'New', icon: '🧾', label: 'Received' },
  { key: 'Preparing', icon: '🔥', label: 'On the grill' },
  { key: 'Ready', icon: '📦', label: 'Ready' },
  { key: 'Completed', icon: '😋', label: 'Enjoy' },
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
  const [introDone, setIntroDone] = useState(false);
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
  const [bOccasion, setBOccasion] = useState('Regular Dining');
  const [bTime, setBTime] = useState('19:00');
  const [bNote, setBNote] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  // 3D cursor parallax for Hero stage
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 20 });
  const plateRotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const plateRotateX = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const glowX = useTransform(smoothX, [-0.5, 0.5], [-36, 36]);
  const glowY = useTransform(smoothY, [-0.5, 0.5], [-36, 36]);

  const { scrollYProgress } = useScroll();
  const scrollBarScale = useSpring(scrollYProgress, { stiffness: 140, damping: 24, restDelta: 0.001 });
  const marqueeX = useTransform(scrollYProgress, [0, 1], ['0%', '-18%']);

  const { scrollYProgress: heroScroll } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroStageY = useTransform(heroScroll, [0, 1], [0, 60]);
  const heroCopyY = useTransform(heroScroll, [0, 1], [0, 28]);

  useEffect(() => {
    const t = setTimeout(() => setIntroDone(true), 2350);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setFeatIdx((i) => (i + 1) % FEATURED_BEST.length), 4200);
    return () => clearInterval(id);
  }, []);

  // Ambient fire embers canvas
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const resize = () => {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const pts = Array.from({ length: 55 }, () => ({
      x: Math.random() * c.width,
      y: Math.random() * c.height,
      r: Math.random() * 2 + 0.4,
      vy: Math.random() * 0.55 + 0.2,
      vx: (Math.random() - 0.5) * 0.3,
      a: Math.random() * 0.5 + 0.18,
      ph: Math.random() * 6,
    }));
    const loop = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      pts.forEach((p) => {
        p.y -= p.vy;
        p.x += p.vx + Math.sin(p.ph + p.y / 60) * 0.2;
        p.ph += 0.01;
        if (p.y < -10) {
          p.y = c.height + 10;
          p.x = Math.random() * c.width;
        }
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,170,80,${p.a})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const featDish = FEATURED_BEST[featIdx] ?? DISHES[0];

  // Filtered menu: Specials shows 6 items; search searches all 81; category chip shows that category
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
    const labelMap: Record<string, string> = { '13:00': '1:00 PM', '14:30': '2:30 PM', '19:00': '7:00 PM', '20:00': '8:00 PM', '21:00': '9:00 PM', '22:00': '10:00 PM' };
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
      bOccasion === 'Regular Dining'
        ? 'Table requested! We will confirm shortly.'
        : `${bOccasion} request received! Our team will confirm your setup.`,
    );
  };

  const playDemoTracker = () => {
    setTrackedOrder(null);
    [0, 1, 2, 3].forEach((step, idx) => {
      setTimeout(() => setDemoStep(step), idx * 1100);
    });
  };

  const activeTrackIdx = trackedOrder
    ? TRACK_STEPS.findIndex((s) => s.key === trackedOrder.status)
    : demoStep !== null
      ? demoStep
      : 0;

  return (
    <div className="relative min-h-svh pb-24 md:pb-0">
      {/* Cinematic Scroll Progress Bar */}
      <motion.div
        style={{ scaleX: scrollBarScale }}
        aria-hidden="true"
        className="fixed left-0 right-0 top-0 z-[70] h-[3px] origin-left bg-gradient-to-r from-[var(--gold)] via-[var(--ember)] to-[var(--fire)] shadow-[0_0_12px_rgba(255,90,31,0.75)]"
      />
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-0 opacity-50" />

      {!introDone && (
        <div className="intro-curtain" aria-hidden="true">
          <div>
            <b className="intro-word">
              {'GRILL TALAB'.split('').map((ch, i) => (
                <span key={i} style={{ ['--i' as string]: i }}>
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              ))}
            </b>
            <i className="intro-line" />
          </div>
        </div>
      )}

      {/* HERO */}
      <section
        id="top"
        ref={heroRef}
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
          mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
        }}
        onMouseLeave={() => {
          mouseX.set(0);
          mouseY.set(0);
        }}
        className="gt-hero-bg relative z-10 overflow-hidden"
      >
        <div className="mx-auto grid min-h-[calc(100svh-76px)] max-w-[1480px] grid-cols-1 items-center gap-8 px-4 pb-12 pt-6 md:px-10 md:pt-10 lg:grid-cols-[1.04fr_.96fr] lg:gap-12">
        {/* Interactive ambient ember glow */}
        <motion.div
          style={{ x: glowX, y: glowY }}
          aria-hidden="true"
          className="pointer-events-none absolute right-[8%] top-[18%] size-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,110,36,0.28),transparent_68%)] blur-3xl"
        />

        <motion.div style={{ y: heroCopyY }} className="relative z-20">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.2, 0.8, 0.2, 1] }}
            className="inline-flex items-center gap-2.5 rounded-full border border-[var(--gold)]/25 bg-white/[.04] px-3.5 py-1.5 backdrop-blur-md"
          >
            <span className="size-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_12px_#4ade80]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--gold)]">
              Live Coals · Karkala's #1 Grill
            </span>
          </motion.div>

          <h1 className="mt-5 font-display text-[clamp(3.6rem,9.5vw,7.8rem)] font-normal leading-[0.86] tracking-[-0.04em]">
            <motion.span
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.08, ease: [0.2, 0.8, 0.2, 1] }}
              className="block"
            >
              Fired <span className="text-[var(--gold)]">fresh.</span>
            </motion.span>
            <motion.span
              initial={{ opacity: 0, y: 48 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
              className="block"
            >
              <em className="font-serif-it gt-hero-shimmer">Craved nightly.</em>
            </motion.span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.32 }}
            className="mt-5 max-w-lg text-sm leading-relaxed text-[var(--mut)] md:text-base"
          >
            Smoky charcoal Al-Faham, royal Chicken Mandi, crunchy Zinger burgers, and ice-cold mojitos. Fired in small batches until 11 PM — earn instant loyalty points on every order so your next visit pays you back.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.42 }}
            className="mt-7 flex flex-wrap gap-3"
          >
            <a href="#menu" className="gt-btn gt-btn-gold">
              Claim tonight's craving <ArrowRight className="size-4" />
            </a>
            <a href="#booking" className="gt-btn gt-btn-ghost">
              <CalendarDays className="size-4 text-[var(--gold)]" /> Book Events (5–10)
            </a>
            <a href="#booklet" className="gt-btn gt-btn-ghost hidden md:inline-flex">
              Flip booklet
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.54 }}
            className="mt-7 flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[.14em] text-[var(--mut)] sm:gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-[var(--cream)]/90">
              <Flame className="size-3.5 text-[var(--fire)]" /> 4.9★ · 1,200+ locals served
            </span>
            <span>·</span>
            <span>+30 bonus pts on 1st order</span>
            <span>·</span>
            <span>Open until 11 PM</span>
          </motion.div>
        </motion.div>

        {/* 3D Food Orb + Orbital Rings + Floating Offer Cluster */}
        <motion.div
          style={{ y: heroStageY, perspective: 1100 }}
          className="relative grid min-h-[320px] place-items-center sm:min-h-[370px] lg:min-h-[520px]"
        >
          <div className="gt-ring" />
          <div className="gt-ring-inner" />

          {/* Orbiting Floating Badges */}
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
            className="gt-glass absolute left-2 top-6 z-20 hidden items-center gap-2 rounded-full px-3.5 py-2 text-[11px] font-bold shadow-lg sm:inline-flex"
          >
            <Sparkles className="size-3.5 text-[var(--gold)]" /> Charcoal Kissed
          </motion.div>

          <motion.div
            style={{ rotateX: plateRotateX, rotateY: plateRotateY, transformStyle: 'preserve-3d' }}
            animate={{ y: [0, -12, 0] }}
            transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
            className="relative z-10 size-[min(72vw,330px)] overflow-hidden rounded-full border-2 border-[var(--gold)]/50 bg-[#120d09] shadow-[0_0_110px_rgba(255,100,30,.52),inset_0_0_40px_rgba(0,0,0,.65)] sm:size-[min(64vw,410px)] xl:size-[450px]"
          >
            <AnimatePresence mode="wait">
              <motion.img
                key={featDish.id}
                src={dishPhoto(featDish.id)}
                alt={featDish.name}
                initial={{ opacity: 0, scale: 1.12, rotate: -4 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.94, rotate: 4 }}
                transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}
                onError={(e) => {
                  e.currentTarget.src = catFallbackPhoto(featDish.cat);
                }}
                className="size-full object-cover"
              />
            </AnimatePresence>
            <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-t from-black/40 via-transparent to-white/10" />
          </motion.div>

          {/* 3 Floating Offer Cards on Right (xl+ so tablet/small laptop stays uncluttered) */}
          <div className="hidden flex-col gap-2.5 xl:absolute xl:right-0 xl:top-6 xl:z-20 xl:flex xl:w-48">
            {FEATURED_BEST.slice(0, 3).map((d, idx) => (
              <motion.button
                key={d.id}
                initial={{ opacity: 0, x: 28 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + idx * 0.12, ease: [0.2, 0.8, 0.2, 1] }}
                whileHover={{ x: -6, scale: 1.02 }}
                onClick={() => onAddCart(d)}
                className={`gt-glass relative grid gap-1 p-3 text-left transition-colors hover:border-[var(--gold)]/65 ${
                  idx === 1 ? 'ml-4' : idx === 2 ? 'ml-1.5' : ''
                }`}
              >
                <span className="font-mono text-[8px] uppercase tracking-[.15em] text-[var(--gold)]">
                  {idx === 0 ? "Tonight's pick" : idx === 1 ? 'Crowd favourite' : 'Made for sharing'}
                </span>
                <b className="font-display text-sm font-medium leading-tight">{d.name}</b>
                <strong className="font-display text-lg font-medium text-[var(--gold)]">{priceText(d)}</strong>
                <i className="absolute bottom-2.5 right-3 text-[10px] not-italic text-[var(--mut)]">+ add</i>
              </motion.button>
            ))}
          </div>

          {/* Spotlight Dish Card + Carousel Controls */}
          <AnimatePresence mode="wait">
            <motion.div
              key={featDish.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.35 }}
              className="gt-glass z-20 mt-4 w-full max-w-[300px] p-4 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.85)] sm:absolute sm:bottom-2 sm:left-0 sm:mt-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[.18em] text-[var(--gold)]">
                  Bestseller · {featDish.category}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous featured dish"
                    onClick={() => setFeatIdx((i) => (i - 1 + FEATURED_BEST.length) % FEATURED_BEST.length)}
                    className="grid size-6 place-items-center rounded-full border border-[var(--line)] bg-white/5 text-[var(--mut)] hover:text-[var(--gold)]"
                  >
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next featured dish"
                    onClick={() => setFeatIdx((i) => (i + 1) % FEATURED_BEST.length)}
                    className="grid size-6 place-items-center rounded-full border border-[var(--line)] bg-white/5 text-[var(--mut)] hover:text-[var(--gold)]"
                  >
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
              <b className="mt-1 block font-display text-lg font-medium">{featDish.name}</b>
              <div className="mt-2.5 flex items-center justify-between">
                <strong className="font-display text-2xl font-medium text-[var(--gold)]">{priceText(featDish)}</strong>
                <button onClick={() => onAddCart(featDish)} className="gt-btn gt-btn-gold gt-btn-sm">
                  + Add
                </button>
              </div>
              <div className="mt-3 flex gap-1">
                {FEATURED_BEST.map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-label={`Show ${d.name}`}
                    onClick={() => setFeatIdx(i)}
                    className={`h-1 rounded-full transition-all ${
                      i === featIdx ? 'w-6 bg-[var(--gold)]' : 'w-1.5 bg-white/20 hover:bg-white/40'
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Bottom 4 Tiles */}
        <div className="relative z-20 grid grid-cols-3 gap-2.5 md:grid-cols-4 lg:col-span-2 lg:mt-2">
          {[
            ['#specials', 'Specials', "Tonight's deals"],
            ['#booklet', 'Flip booklet', '12 real pages'],
            ['#booking', 'Events & Tables', 'Birthdays · Farewells (5–10)'],
            ['#orders', 'Track order', 'Live status'],
          ].map(([href, title, sub], idx) => (
            <motion.a
              key={href}
              href={href}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 + idx * 0.08 }}
              whileHover={{ y: -4 }}
              className={`gt-glass p-3.5 transition-colors hover:border-[var(--gold)]/55 ${href === '#booklet' ? 'hidden md:block' : ''}`}
            >
              <b className="block font-display text-lg font-medium">{title}</b>
              <small className="text-[11px] text-[var(--mut)]">{sub}</small>
            </motion.a>
          ))}
        </div>
        </div>
      </section>

      {/* Marquee (scroll-accelerated) */}
      <div className="gt-marquee">
        <motion.div style={{ x: marqueeX }} className="gt-marquee-track">
          BIG FLAVOUR ✳ CHARCOAL FIRE ✳ LOCAL LOVE ✳ FRESHLY MADE ✳ BIG FLAVOUR ✳ CHARCOAL FIRE ✳ LOCAL LOVE ✳ FRESHLY MADE ✳
        </motion.div>
      </div>

      {/* TONIGHT'S HEAT — Aligned across all viewports */}
      <section id="specials" className="relative z-10 overflow-hidden px-4 py-14 md:px-10 md:py-20">
        <div className="mx-auto max-w-[1480px]">
        <motion.div
          initial={{ opacity: 0, x: -42 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          className="mb-10 max-w-3xl"
        >
          <span className="gt-kicker">Most ordered tonight · Selling fast</span>
          <h2 className="mt-3 font-display text-[clamp(3.2rem,7.5vw,6.8rem)] font-normal leading-[0.88] tracking-[-0.04em]">
            Tonight's <em className="font-serif-it text-[var(--ember)]">heat</em>
          </h2>
          <p className="mt-2 text-sm text-[var(--mut)]">Karkala's highest-repeat signatures. Order 3+ dishes tonight for an instant +15 variety bonus.</p>
        </motion.div>

        <div className="spec-scroll md:grid md:grid-cols-2 md:gap-5">
          {SPECIAL_OFFERS.map((offer, idx) => {
            const v = VARIANT_BY_KEY[offer.key];
            const dish = DISHES.find((d) => d.id === v?.id) ?? DISHES[0];
            const fromLeft = idx % 2 === 0;
            return (
              <motion.article
                key={offer.key}
                initial={{ opacity: 0, x: fromLeft ? -56 : 56, y: 24, rotate: fromLeft ? -1.5 : 1.5, scale: 0.94 }}
                whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{ duration: 0.68, delay: (idx % 2) * 0.1, ease: [0.2, 0.8, 0.2, 1] }}
                whileHover={{ y: -6, scale: 1.015 }}
                className="spec-card-m group flex flex-col overflow-hidden rounded-[24px] border border-[var(--line)] bg-gradient-to-br from-white/[0.05] to-white/[0.01] transition-colors hover:border-[var(--gold)]/55 hover:shadow-[0_24px_48px_-18px_rgba(255,100,30,.38)] md:grid md:grid-cols-[42%_58%]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/40 md:aspect-auto md:min-h-[220px]">
                  <img
                    src={dishPhoto(dish.id, dish.cat)}
                    alt={offer.title}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = catFallbackPhoto(dish.cat);
                    }}
                    className="size-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 left-3 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[.16em] text-white/75 backdrop-blur">
                    {dish.category}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-5 md:p-6">
                  <div>
                    <span className="font-mono text-[9.5px] font-bold uppercase tracking-[.18em] text-[var(--gold)]">
                      {offer.tag} · {SPECIAL_DEMAND[idx % SPECIAL_DEMAND.length]}
                    </span>
                    <h3 className="mt-2 font-display text-2xl font-normal tracking-tight md:text-[26px]">{offer.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--mut)]">{offer.desc}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between pt-2">
                    <strong className="font-display text-2xl font-medium text-[var(--gold)] md:text-3xl">{money(offer.price)}</strong>
                    <button onClick={() => onAddCart(dish)} className="gt-btn gt-btn-gold gt-btn-sm">
                      + Add
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
        </div>
      </section>

      {/* REAL 3D FLIP-BOOK MENU (Desktop / Tablet only) */}
      <section id="booklet" className="relative z-10 hidden overflow-hidden border-y border-[var(--line)] bg-black/25 px-4 py-14 md:block md:px-10 md:py-20">
        <div className="mx-auto max-w-[1480px]">
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          className="mb-10 max-w-3xl"
        >
          <span className="gt-kicker">Official menu booklet</span>
          <h2 className="mt-3 font-display text-[clamp(3.2rem,7.5vw,6.8rem)] font-normal leading-[0.88] tracking-[-0.04em]">
            Flip <em className="font-serif-it text-[var(--ember)]">through</em>
          </h2>
          <p className="mt-2 text-sm text-[var(--mut)]">Tap either side of the booklet to turn the 12 printed pages.</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 48, rotateX: 10 }}
          whileInView={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.85, ease: [0.2, 0.8, 0.2, 1] }}
          style={{ perspective: 1400 }}
        >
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
        </motion.div>

        <div className="mt-7 flex items-center justify-center gap-5">
          <button
            onClick={() => setTurned((t) => Math.max(0, t - 1))}
            disabled={turned === 0}
            className="grid size-11 place-items-center rounded-full border border-[var(--gold)]/35 bg-white/5 text-[var(--gold)] disabled:opacity-30"
          >
            <ChevronLeft className="size-5" />
          </button>
          <span className="min-w-[140px] text-center font-mono text-xs uppercase tracking-widest text-[var(--mut)]">
            {turned === 0 ? 'Cover · Page 1' : turned === 6 ? 'Back Cover · Page 12' : `Pages ${2 * turned} – ${2 * turned + 1}`}
          </span>
          <button
            onClick={() => setTurned((t) => Math.min(6, t + 1))}
            disabled={turned === 6}
            className="grid size-11 place-items-center rounded-full border border-[var(--gold)]/35 bg-white/5 text-[var(--gold)] disabled:opacity-30"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
        </div>
      </section>

      {/* SOCIAL PROOF — Why Karkala Comes Back (Always Visible) */}
      <section id="reviews" className="relative z-10 border-t border-[var(--line)] bg-white/[.02] px-4 py-12 md:px-10 md:py-16">
        <div className="mx-auto max-w-[1480px]">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="gt-kicker">4.9★ Rated · 1,200+ Local Diners</span>
            <h2 className="mt-2 font-display text-4xl leading-none md:text-5xl">
              Why Karkala <em className="font-serif-it text-[var(--ember)]">comes back</em>
            </h2>
          </div>
          <span className="rounded-full border border-[var(--gold)]/30 bg-[var(--gold)]/10 px-3.5 py-1.5 font-mono text-[11px] font-bold text-[var(--gold)]">
            68% guests reorder within 7 days
          </span>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {LOCAL_REVIEWS.map((rev) => (
            <motion.div
              key={rev.name}
              whileHover={{ y: -4 }}
              className="gt-glass flex flex-col justify-between p-5"
            >
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-[var(--gold)]">
                  <span>★★★★★</span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--mut)]">{rev.tag}</span>
                </div>
                <p className="text-sm leading-relaxed text-[var(--cream)]/90">“{rev.quote}”</p>
              </div>
              <b className="mt-4 block text-xs font-bold uppercase tracking-wider text-[var(--gold)]">— {rev.name}</b>
            </motion.div>
          ))}
        </div>
        </div>
      </section>

      {/* PICK YOUR CRAVING */}
      <section id="menu" className="relative z-10 overflow-hidden px-4 py-14 md:px-10 md:py-20">
        <div className="mx-auto max-w-[1480px]">
        <motion.div
          initial={{ opacity: 0, x: -36 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          className="mb-8 max-w-3xl"
        >
          <span className="gt-kicker">Order online · 81 dishes</span>
          <h2 className="mt-3 font-display text-[clamp(3.2rem,7.5vw,6.8rem)] font-normal leading-[0.88] tracking-[-0.04em]">
            Pick your <em className="font-serif-it text-[var(--ember)]">craving</em>
          </h2>
          <p className="mt-3 text-sm text-[var(--mut)]">
            Start with our specials below, or pick a category / search across all 81 dishes.{' '}
            <b className="text-[var(--gold)]">Order direct here for zero app markup &amp; full loyalty points.</b>
          </p>
        </motion.div>

        {/* Frictionless 1-Tap Reorder for Returning Guests */}
        {orders[0] && orders[0].lines.length > 0 && (
          <div className="gt-glass mb-5 flex flex-wrap items-center justify-between gap-3 border-[var(--gold)]/35 bg-[var(--gold)]/[.05] px-4 py-3">
            <div className="min-w-0">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[.18em] text-[var(--gold)]">
                1-Tap Reorder · Your last favourite
              </span>
              <p className="truncate text-xs text-[var(--cream)]">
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
              Order again +
            </button>
          </div>
        )}

        <div className="mb-4 flex flex-wrap items-center gap-3 border-y border-[var(--line)] py-4">
          <div className="flex min-w-[220px] flex-1 items-center gap-3 rounded-full border border-[var(--line)] bg-white/[0.03] px-4 focus-within:border-[var(--gold)]/65">
            <Search className="size-4 shrink-0 text-[var(--mut)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search burgers, mandi, pizza, mojitos..."
              className="w-full bg-transparent py-2.5 text-sm text-[var(--cream)] outline-none placeholder:text-[var(--mut)]"
            />
          </div>
          <button
            onClick={() => setVegOnly(!vegOnly)}
            className={`rounded-full border px-4 py-2.5 text-xs font-medium transition ${
              vegOnly ? 'border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)]' : 'border-[var(--line)] bg-white/[0.03] text-[var(--mut)]'
            }`}
          >
            ● Veg only
          </button>
        </div>

        <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-2">
          {MENU_TABS.map((tab) => {
            const active = menuTab === tab && !search.trim();
            return (
              <button
                key={tab}
                onClick={() => setMenuTab(tab)}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs transition ${
                  active
                    ? 'border-[var(--gold)] bg-[var(--gold)]/10 font-semibold text-[var(--gold)]'
                    : 'border-[var(--line)] bg-white/[0.03] text-[var(--mut)] hover:border-[var(--gold)]/45 hover:text-[var(--gold)]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-5">
          {filteredDishes.map((dish, idx) => {
            const firstVar = VARIANTS.find((v) => v.id === dish.id);
            return (
              <motion.article
                key={dish.id}
                initial={{ opacity: 0, y: 34, scale: 0.92, rotate: idx % 2 === 0 ? -1.2 : 1.2 }}
                whileInView={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.55, delay: Math.min((idx % 4) * 0.06, 0.24), ease: [0.2, 0.8, 0.2, 1] }}
                whileHover={{ y: -6, scale: 1.02 }}
                onClick={() => onOpenDish(dish)}
                className="gt-glass flex cursor-pointer flex-col overflow-hidden transition-colors hover:border-[var(--gold)]/45 hover:shadow-[0_20px_40px_-16px_rgba(255,110,36,0.32)]"
              >
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-black/40">
                  <img
                    src={dishPhoto(dish.id, dish.cat)}
                    alt={dish.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.src = catFallbackPhoto(dish.cat);
                    }}
                    className="absolute inset-0 size-full object-cover"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full border border-[var(--gold)]/35 bg-black/80 px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--gold)]">
                    #{firstVar?.code}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-3.5 md:p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--gold)]">
                    {dish.best ? '★ ' : ''}
                    {dish.category}
                  </span>
                  <b className="mt-1 font-serif-it text-base leading-tight md:text-xl">{dish.name}</b>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[var(--mut)]">{dish.description || 'Prepared fresh to order.'}</p>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <strong className="font-display text-xl text-[var(--gold)] md:text-2xl">{priceText(dish)}</strong>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (dish.sizes.length) onOpenDish(dish);
                        else onAddCart(dish);
                      }}
                      className="gt-btn gt-btn-gold gt-btn-sm"
                    >
                      {dish.sizes.length ? 'Sizes' : '+ Add'}
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
        </div>
      </section>

      {/* BOOK A TABLE & EVENTS */}
      <section id="booking" className="relative z-10 overflow-hidden border-t border-[var(--line)] bg-black/25 px-4 py-14 md:px-10 md:py-20">
        <div className="mx-auto max-w-[1480px]">
        <div className="mb-8 max-w-3xl">
          <span className="gt-kicker">Tables &amp; Private Event Room · 5–10 Guests</span>
          <h2 className="mt-3 font-display text-[clamp(3.2rem,7.5vw,6.8rem)] font-normal leading-[0.88] tracking-[-0.04em]">
            Lock your <em className="font-serif-it text-[var(--ember)]">table</em>
          </h2>
          <p className="mt-3 text-sm text-[var(--mut)]">
            Celebrating a <b className="text-[var(--cream)]">Birthday, Anniversary, or College Farewell</b>? Reserve our <b className="text-[var(--gold)]">Private Room with seating area (fits 5–10 people)</b>.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleBooking} className="gt-glass grid gap-4 p-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                Occasion / Event Type
              </span>
              <div className="flex flex-wrap gap-2">
                {['Regular Dining', 'Birthday Party', 'Anniversary', 'College Farewell', 'Private Room (5–10)'].map((occ) => (
                  <button
                    type="button"
                    key={occ}
                    onClick={() => {
                      setBOccasion(occ);
                      if (occ !== 'Regular Dining' && !['5–6', '7–10'].includes(bGuests)) {
                        setBGuests('5–6');
                      }
                    }}
                    className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      bOccasion === occ
                        ? 'border-transparent bg-gradient-to-r from-[#ffd98f] to-[#ff6a2b] text-[#1a0c03]'
                        : 'border-[var(--line)] bg-white/5 text-[var(--mut)] hover:border-[var(--gold)]/40'
                    }`}
                  >
                    {occ}
                  </button>
                ))}
              </div>
            </div>
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
              Name
              <input value={bName} onChange={(e) => setBName(e.target.value)} required placeholder="Your full name" className="gt-input mt-1.5" />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
              Mobile
              <input value={bPhone} onChange={(e) => setBPhone(e.target.value)} required inputMode="tel" placeholder="10-digit mobile" className="gt-input mt-1.5" />
            </label>
            <label className="text-xs font-bold uppercase tracking-wider text-[var(--mut)] sm:col-span-2">
              Date
              <input type="date" value={bDate} min={todayStr()} onChange={(e) => setBDate(e.target.value)} required className="gt-input mt-1.5" />
            </label>

            <div className="sm:col-span-2">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">
                Guests <span className="text-[var(--gold)]">(Private Room fits 5–10)</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {['2', '3', '4', '5–6', '7–10'].map((g) => (
                  <button
                    type="button"
                    key={g}
                    onClick={() => setBGuests(g)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                      bGuests === g ? 'border-transparent bg-[var(--gold)] text-[#1a0c03]' : 'border-[var(--line)] bg-white/5 text-[var(--mut)]'
                    }`}
                  >
                    {g} Guests
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--mut)]">Preferred time</span>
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
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                      bTime === val ? 'border-transparent bg-[var(--gold)] text-[#1a0c03]' : 'border-[var(--line)] bg-white/5 text-[var(--mut)]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <label className="text-xs font-bold uppercase tracking-wider text-[var(--mut)] sm:col-span-2">
              Event / Special note
              <input value={bNote} onChange={(e) => setBNote(e.target.value)} placeholder="Cake arrangement, college farewell banner, window seat..." className="gt-input mt-1.5" />
            </label>
            <button type="submit" className="gt-btn gt-btn-gold sm:col-span-2">
              {bOccasion === 'Regular Dining' ? 'Request table →' : `Request ${bOccasion} →`}
            </button>
          </form>

          <div className="gt-glass flex flex-col justify-between p-6">
            <div>
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="font-display text-3xl">Your requests</h3>
                <span className="rounded-full border border-[var(--gold)]/40 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--gold)]">
                  Open Daily · 12:45 PM – 11 PM
                </span>
              </div>
              {bookings.length ? (
                <div className="space-y-2.5">
                  {bookings.slice(0, 4).map((b) => (
                    <div key={b.id} className="flex items-center justify-between border-b border-[var(--line)] pb-2.5 text-sm">
                      <div>
                        <b>{b.name}</b> <span className="text-xs text-[var(--mut)]">· {b.guests} guests</span>
                        {b.occasion && b.occasion !== 'Regular Dining' && (
                          <span className="ml-2 rounded-full border border-[var(--gold)]/35 bg-[var(--gold)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--gold)]">
                            {b.occasion}
                          </span>
                        )}
                        <small className="block text-xs text-[var(--mut)]">
                          {b.date} · {b.timeLabel}
                        </small>
                      </div>
                      <span className="rounded-full border border-[var(--gold)]/40 px-2.5 py-0.5 text-[10px] font-bold text-[var(--gold)]">
                        {b.status}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--mut)]">No requests yet. Your bookings appear here.</p>
              )}
            </div>
            <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[var(--line)] pt-4 text-xs">
              <div>
                <small className="block text-[9px] font-bold uppercase tracking-widest text-[var(--gold)]">Location &amp; Directions</small>
                <a
                  href="https://maps.google.com/?q=Grill+Talab+Karkala+Bus+Stop+Sanoor"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 pt-1 font-bold hover:text-[var(--gold)]"
                >
                  <MapPin className="size-3.5 text-[var(--gold)]" /> Karkala Bus Stop, Sanoor ↗
                </a>
              </div>
              <div>
                <small className="block text-[9px] font-bold uppercase tracking-widest text-[var(--gold)]">Direct Line</small>
                <a href="tel:+918296155489" className="flex items-center gap-1.5 pt-1 font-bold">
                  <Phone className="size-3.5 text-[var(--gold)]" /> +91 82961 55489
                </a>
              </div>
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* TRACK YOUR FOOD */}
      <section id="orders" className="relative z-10 overflow-hidden px-4 py-14 md:px-10 md:py-20">
        <div className="mx-auto max-w-[1480px]">
        <motion.div
          initial={{ opacity: 0, x: -36 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          className="mb-8 max-w-3xl"
        >
          <span className="gt-kicker">Order online</span>
          <h2 className="mt-3 font-display text-[clamp(3.2rem,7.5vw,6.8rem)] font-normal leading-[0.88] tracking-[-0.04em]">
            Track your <em className="font-serif-it text-[var(--ember)]">food</em>
          </h2>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.94 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.72, ease: [0.2, 0.8, 0.2, 1] }}
          className="gt-glass mx-auto max-w-2xl p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h3 className="font-display text-3xl">Live kitchen status</h3>
            <button onClick={playDemoTracker} className="rounded-full border border-[var(--line)] bg-white/5 px-3 py-1.5 text-xs font-bold hover:border-[var(--gold)]">
              <Zap className="mr-1 inline size-3 text-[var(--gold)]" /> Live demo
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
              placeholder="Enter 10-digit mobile number..."
              className="gt-input flex-1 rounded-full"
            />
            <button type="submit" className="gt-btn gt-btn-gold gt-btn-sm shrink-0">
              Track
            </button>
          </form>

          <div className="relative grid grid-cols-4 gap-2 text-center">
            {TRACK_STEPS.map((s, idx) => {
              const active = idx <= activeTrackIdx;
              return (
                <div key={s.key} className="flex flex-col items-center gap-2">
                  <i
                    className={`grid size-11 place-items-center rounded-full border-2 text-lg not-italic transition ${
                      active ? 'scale-105 border-[var(--gold)] bg-[var(--gold)]/15 shadow-[0_0_20px_rgba(255,130,40,.45)]' : 'border-[var(--line)] bg-[#17120d]'
                    }`}
                  >
                    {s.icon}
                  </i>
                  <span className={`text-xs ${active ? 'font-bold text-[var(--gold)]' : 'text-[var(--mut)]'}`}>{s.label}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-center text-xs text-[var(--mut)]">
            {trackedOrder ? `Order ${trackedOrder.no} · ${money(trackedOrder.total)} · ${trackedOrder.status}` : 'Enter your mobile above or tap Live demo to preview.'}
          </p>
        </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-[var(--line)] bg-[#0b0805] px-5 pb-28 pt-14 text-xs text-[var(--mut)] md:px-10 md:pb-12">
        <div className="mx-auto grid max-w-[1480px] gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-[var(--gold)] to-[var(--fire)] text-[#1a0c03]">
                <Flame className="size-4" />
              </span>
              <div>
                <b className="block font-display text-2xl leading-none tracking-wider text-[var(--cream)]">GRILL TALAB</b>
                <small className="font-mono text-[9px] tracking-[.24em] text-[var(--gold)]">KARKALA</small>
              </div>
            </div>
            <p className="mt-4 max-w-xs leading-relaxed">
              Karkala's late-night charcoal grill, royal Mandi, crispy Zinger burgers &amp; chilled mojitos. Fired fresh daily until 11 PM.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/30 bg-[var(--gold)]/10 px-3 py-1 font-mono text-[10px] font-bold text-[var(--gold)]">
              4.9★ Rated · 1,200+ Locals
            </div>
          </div>

          <div>
            <h4 className="mb-4 font-mono text-[10px] font-bold uppercase tracking-[.22em] text-[var(--gold)]">Explore</h4>
            <ul className="space-y-2.5">
              <li><a href="#specials" className="transition hover:text-[var(--cream)]">Tonight's Heat</a></li>
              <li><a href="#reviews" className="transition hover:text-[var(--cream)]">Guest Reviews</a></li>
              <li><a href="#menu" className="transition hover:text-[var(--cream)]">Full Menu (81 Dishes)</a></li>
              <li><a href="#booking" className="transition hover:text-[var(--cream)]">Events &amp; Private Room (5–10)</a></li>
              <li><a href="#orders" className="transition hover:text-[var(--cream)]">Track Live Order</a></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-mono text-[10px] font-bold uppercase tracking-[.22em] text-[var(--gold)]">Visit &amp; Events</h4>
            <ul className="space-y-2.5">
              <li className="flex items-start gap-2 text-[var(--cream)]/90">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-[var(--gold)]" />
                <a
                  href="https://maps.google.com/?q=Grill+Talab+Karkala+Bus+Stop+Sanoor"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[var(--gold)] hover:underline"
                >
                  Karkala Bus Stop, Sanoor, Karnataka ↗
                </a>
              </li>
              <li>Open Daily · 12:45 PM – 11:00 PM</li>
              <li>
                <a href="tel:+918296155489" className="inline-flex items-center gap-1.5 font-bold text-[var(--gold)] hover:underline">
                  <Phone className="size-3.5" /> +91 82961 55489
                </a>
              </li>
              <li className="text-[11px]">Birthdays · Anniversaries · College Farewells (5–10 Guests)</li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-mono text-[10px] font-bold uppercase tracking-[.22em] text-[var(--gold)]">Loyalty &amp; Staff</h4>
            <div className="flex flex-wrap gap-2">
              <button onClick={onOpenRewards} className="rounded-full border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3.5 py-2 font-bold text-[var(--gold)] hover:bg-[var(--gold)]/20">
                Rewards Perks
              </button>
              <button onClick={() => onSwitchView('cashier')} className="rounded-full border border-[var(--line)] px-3.5 py-2 font-bold hover:border-[var(--gold)]">
                Cashier POS
              </button>
              <button onClick={() => onSwitchView('admin')} className="rounded-full border border-[var(--line)] px-3.5 py-2 font-bold hover:border-[var(--gold)]">
                Admin
              </button>
            </div>
            <a href="#booking" className="gt-btn gt-btn-gold gt-btn-sm mt-4 inline-flex">
              Book Private Room →
            </a>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-[1480px] flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-6 text-[11px]">
          <span>© {new Date().getFullYear()} Grill Talab Karkala. All rights reserved.</span>
          <span>Eat. Earn. Repeat. · Protected POS &amp; Analytics</span>
        </div>
      </footer>

      {/* EVENT ROOM HOVERING POP-UP ON VISIT */}
      <AnimatePresence>
        {introDone && eventPopOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEventPopOpen(false)}
            className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ type: 'spring', damping: 24, stiffness: 280 }}
              onClick={(e) => e.stopPropagation()}
              className="gt-glass relative max-h-[90svh] w-full max-w-lg overflow-y-auto border-[var(--gold)]/55 bg-gradient-to-br from-[#ff5a1f]/15 via-[#18110c] to-[#0b0805] p-6 shadow-[0_30px_80px_-20px_rgba(255,100,30,0.55)] sm:p-8"
            >
              <button
                type="button"
                aria-label="Close event announcement"
                onClick={() => setEventPopOpen(false)}
                className="absolute right-4 top-4 grid size-9 place-items-center rounded-full border border-[var(--line)] bg-white/5 text-lg text-[var(--mut)] transition hover:border-[var(--gold)] hover:text-[var(--gold)]"
              >
                ×
              </button>

              <span className="gt-kicker">Private Party Room · 5–10 Guests</span>
              <h3 className="mt-3 font-display text-4xl leading-[0.92] text-[var(--cream)] sm:text-5xl">
                Birthdays, Anniversaries &amp;{' '}
                <em className="font-serif-it text-[var(--ember)]">College Farewells</em>
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--mut)]">
                Private room with comfortable seating area for <b className="text-[var(--cream)]">5–10 people</b> available for celebrations and group get-togethers. Order directly from the Grill Talab menu.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="#booking"
                  onClick={() => setEventPopOpen(false)}
                  className="gt-btn gt-btn-gold"
                >
                  <CalendarDays className="size-4" /> Book Event Room →
                </a>
                <button
                  type="button"
                  onClick={() => setEventPopOpen(false)}
                  className="gt-btn gt-btn-ghost"
                >
                  Explore Menu
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HOME REWARDS POP-UP */}
      {homePopOpen && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 1.4, type: 'spring', damping: 22 }}
          className="gt-glass fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] left-3.5 right-3.5 z-40 border-[var(--gold)]/45 p-4 shadow-2xl sm:bottom-6 sm:left-auto sm:right-6 sm:w-80"
        >
          <button onClick={() => setHomePopOpen(false)} className="absolute right-3 top-3 grid size-6 place-items-center rounded-full border border-[var(--line)] text-xs text-[var(--mut)]">
            ×
          </button>
          <span className="gt-kicker">Don't leave free food on the table</span>
          <b className="mt-1 block font-display text-3xl leading-none">
            Eat. Earn. <span className="font-serif-it text-[var(--gold)]">Repeat.</span>
          </b>
          <p className="mt-1 text-xs text-[var(--mut)]">+30 pts first order · +10 pts when you return within 7 days · Free Mojito at 150 pts</p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                setHomePopOpen(false);
                onOpenRewards();
              }}
              className="gt-btn gt-btn-gold gt-btn-sm"
            >
              <Gift className="size-3.5" /> View perks
            </button>
            <a href="#menu" className="rounded-full border border-[var(--line)] px-3 py-2 text-xs font-bold">
              Order now →
            </a>
          </div>
        </motion.div>
      )}

      {/* MOBILE BOTTOM NAV */}
      <div className="fixed bottom-0 left-0 right-0 z-40 flex justify-around border-t border-[var(--line)] bg-[#120e0a]/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pt-2 backdrop-blur-xl md:hidden">
        <a href="#menu" className="flex flex-col items-center gap-0.5 text-[10px] text-[var(--mut)]">
          <Search className="size-4" /> Explore
        </a>
        <a href="#specials" className="flex flex-col items-center gap-0.5 text-[10px] text-[var(--mut)]">
          <Flame className="size-4" /> Specials
        </a>
        <button onClick={onOpenCart} className="flex flex-col items-center gap-0.5 text-[10px] text-[var(--gold)]">
          <ShoppingBag className="size-4" /> Bag {cartCount}
        </button>
        <a href="#booking" className="flex flex-col items-center gap-0.5 text-[10px] text-[var(--mut)]">
          <CalendarDays className="size-4" /> Table
        </a>
      </div>
    </div>
  );
}

export { Plus, Sparkles };
