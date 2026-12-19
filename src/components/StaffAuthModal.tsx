import { useEffect, useState, type FormEvent } from 'react';
import { LockKeyhole, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { getLockoutRemainingSec, getRemainingAttempts, verifyStaffPin, type StaffRole } from '../lib/security';

export function StaffAuthModal({
  targetRole,
  onClose,
  onSuccess,
}: {
  targetRole: StaffRole | null;
  onClose: () => void;
  onSuccess: (role: StaffRole) => void;
}) {
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [lockSec, setLockSec] = useState(0);
  const [remaining, setRemaining] = useState(5);

  useEffect(() => {
    if (!targetRole) return;
    setPin('');
    setLockSec(getLockoutRemainingSec());
    setRemaining(getRemainingAttempts());
  }, [targetRole]);

  useEffect(() => {
    if (lockSec <= 0) return;
    const t = window.setInterval(() => {
      const next = getLockoutRemainingSec();
      setLockSec(next);
      if (next <= 0) setRemaining(getRemainingAttempts());
    }, 1000);
    return () => window.clearInterval(t);
  }, [lockSec]);

  if (!targetRole) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (lockSec > 0 || busy) return;
    if (!/^\d{4,8}$/.test(pin.trim())) {
      toast.error('Enter a 4–8 digit staff PIN');
      return;
    }
    setBusy(true);
    try {
      const res = await verifyStaffPin(targetRole, pin);
      if (res.ok) {
        toast.success(targetRole === 'admin' ? 'Admin portal unlocked' : 'Cashier POS unlocked');
        setPin('');
        onSuccess(targetRole);
      } else if (res.lockedSec) {
        setLockSec(res.lockedSec);
        setRemaining(0);
        toast.error(`Too many failed attempts. Locked for ${res.lockedSec}s`);
      } else {
        setRemaining(res.remaining ?? 0);
        toast.error(`Incorrect PIN (${res.remaining ?? 0} attempts left)`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="gt-glass relative w-full max-w-md p-6">
        <button
          onClick={onClose}
          aria-label="Close staff authentication"
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-full border border-[var(--line)] bg-white/5 text-[var(--gold)]"
        >
          <X className="size-4" />
        </button>

        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/30 bg-[var(--gold)]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--gold)]">
          <ShieldCheck className="size-3.5" /> Protected Staff Access
        </div>

        <h3 className="font-display text-4xl">
          {targetRole === 'admin' ? 'Admin Analytics' : 'Cashier POS'}
        </h3>
        <p className="mt-1 text-xs text-[var(--mut)]">
          Enter your {targetRole === 'admin' ? 'Owner / Admin' : 'Cashier'} PIN to access customer records, billing, and analytics. Session auto-locks after 30 minutes.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--mut)]">
            Staff PIN
            <input
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              autoFocus
              disabled={lockSec > 0}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="••••"
              className="gt-input mt-2 text-center font-mono text-2xl tracking-[0.5em]"
            />
          </label>

          {lockSec > 0 ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-center text-xs text-red-300">
              Too many failed attempts. Try again in <b>{lockSec}s</b>.
            </div>
          ) : (
            <div className="flex items-center justify-between text-[11px] text-[var(--mut)]">
              <span>Remaining attempts: {remaining}</span>
              <span className="font-mono text-[var(--gold)]/80">
                Demo PIN: {targetRole === 'admin' ? '9999' : '1234'}
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={lockSec > 0 || busy}
            className="gt-btn gt-btn-gold w-full justify-center disabled:opacity-50"
          >
            <LockKeyhole className="size-4" />
            {busy ? 'Verifying...' : 'Unlock Portal'}
          </button>
        </form>
      </div>
    </div>
  );
}
