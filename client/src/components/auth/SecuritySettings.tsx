'use client';

import { translateServerMessage, tr } from '@/i18n/core';
import { CircleCheck, MailWarning, ShieldCheck, ShieldOff } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Modal, Spinner } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';
import type { User } from '@/lib/types';
import { useResendVerification } from './VerifyBanner';

function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      className="input py-3 text-center text-2xl font-bold tracking-[0.5em]"
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      placeholder="000000"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
    />
  );
}

/** პროფილის "უსაფრთხოება" ბლოკი: ელ-ფოსტის სტატუსი და 2FA */
export default function SecuritySettings() {
  const { user, setUser } = useAuth();
  const { resend, sending } = useResendVerification();
  const [setup, setSetup] = useState<{ qr: string; secret: string } | null>(null);
  const [disableOpen, setDisableOpen] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const startSetup = async () => {
    setBusy(true);
    try {
      const res = await api.post<{ qr: string; secret: string }>('/auth/2fa/setup');
      setSetup(res.data);
      setCode('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (action: 'enable' | 'disable') => {
    setBusy(true);
    try {
      const res = await api.post<{ message: string; user: User }>(`/auth/2fa/${action}`, { code });
      setUser(res.data.user);
      toast.success(translateServerMessage(res.data.message));
      setSetup(null);
      setDisableOpen(false);
      setCode('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card mt-6 space-y-5 p-6">
      <h2 className="flex items-center gap-2 font-bold">
        <ShieldCheck size={18} className="text-brand-600" /> {tr('უსაფრთხოება')}
      </h2>

      {/* ელ-ფოსტა */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
        <div className="flex items-center gap-3">
          {user.emailVerified ? (
            <CircleCheck className="text-emerald-600" size={22} />
          ) : (
            <MailWarning className="text-amber-600" size={22} />
          )}
          <div>
            <p className="text-sm font-semibold">{tr('ელ-ფოსტა')}</p>
            <p className="text-xs text-muted">
              {user.email} · {user.emailVerified ? tr('დადასტურებულია') : tr('არ არის დადასტურებული')}
            </p>
          </div>
        </div>
        {!user.emailVerified && (
          <button onClick={resend} disabled={sending} className="btn-outline px-3 py-2 text-xs">
            {sending ? tr('იგზავნება...') : tr('ბმულის თავიდან გაგზავნა')}
          </button>
        )}
      </div>

      {/* 2FA */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
        <div className="flex items-center gap-3">
          {user.twoFactorEnabled ? (
            <ShieldCheck className="text-emerald-600" size={22} />
          ) : (
            <ShieldOff className="text-slate-400" size={22} />
          )}
          <div>
            <p className="text-sm font-semibold">{tr('ორფაქტორიანი ავტორიზაცია (2FA)')}</p>
            <p className="text-xs text-muted">
              {user.twoFactorEnabled
                ? tr('ჩართულია - შესვლისას კოდი მოგეთხოვება')
                : tr('შესვლისას დამატებითი კოდი Authenticator აპიდან')}
            </p>
          </div>
        </div>
        {user.twoFactorEnabled ? (
          <button
            onClick={() => {
              setCode('');
              setDisableOpen(true);
            }}
            className="btn-outline px-3 py-2 text-xs hover:border-rose-500 hover:text-rose-600"
          >
            {tr('გათიშვა')}
          </button>
        ) : (
          <button onClick={startSetup} disabled={busy} className="btn-primary px-3 py-2 text-xs">
            {tr('ჩართვა')}
          </button>
        )}
      </div>

      {/* ჩართვის ფანჯარა: QR + კოდი */}
      <Modal open={Boolean(setup)} onClose={() => setSetup(null)} title={tr('2FA-ს ჩართვა')}>
        {setup && (
          <div className="space-y-4">
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600">
              <li>
                {tr('ტელეფონზე გახსენი')} <b>Google Authenticator</b> {tr('ან')} <b>Microsoft Authenticator</b>
              </li>
              <li>{tr('დაასკანერე QR კოდი')}</li>
              <li>{tr('შეიყვანე აპში გამოჩენილი 6-ნიშნა კოდი')}</li>
            </ol>
            <img src={setup.qr} alt="2FA QR" className="mx-auto h-48 w-48 rounded-xl border border-line" />
            <p className="text-center text-xs text-muted">
              {tr('ან ჩაწერე ხელით:')} <code className="break-all font-mono text-ink">{setup.secret}</code>
            </p>
            <CodeInput value={code} onChange={setCode} />
            <button onClick={() => confirm('enable')} disabled={busy || code.length !== 6} className="btn-primary w-full py-3">
              {busy ? <Spinner className="h-5 w-5 text-white" /> : tr('დადასტურება და ჩართვა')}
            </button>
          </div>
        )}
      </Modal>

      {/* გათიშვის ფანჯარა */}
      <Modal open={disableOpen} onClose={() => setDisableOpen(false)} title={tr('2FA-ს გათიშვა')}>
        <div className="space-y-4">
          <p className="text-sm text-muted">{tr('დასადასტურებლად შეიყვანე მიმდინარე კოდი Authenticator აპიდან.')}</p>
          <CodeInput value={code} onChange={setCode} />
          <button onClick={() => confirm('disable')} disabled={busy || code.length !== 6} className="btn-danger w-full py-3">
            {busy ? <Spinner className="h-5 w-5 text-white" /> : tr('გათიშვა')}
          </button>
        </div>
      </Modal>
    </div>
  );
}
