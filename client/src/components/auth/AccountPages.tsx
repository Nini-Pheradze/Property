'use client';

/** ელ-ფოსტის დადასტურება, პაროლის აღდგენის მოთხოვნა და ახალი პაროლის დაყენება */
import { translateServerMessage, tr } from '@/i18n/core';
import { CircleCheck, CircleX, KeyRound, Mail } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Spinner } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';
import type { User } from '@/lib/types';

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-12">
      <div className="card w-full max-w-md p-8 text-center shadow-xl shadow-slate-200/60">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">{icon}</div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {children}
      </div>
    </div>
  );
}

// ---------- /verify-email?token=... ----------
export function VerifyEmail() {
  const token = useSearchParams().get('token') ?? '';
  const { user, setUser } = useAuth();
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const sent = useRef(false);

  useEffect(() => {
    // React Strict Mode-ში effect ორჯერ ეშვება - ტოკენი ერთჯერადია, ამიტომ ერთხელ ვაგზავნით
    if (sent.current) return;
    sent.current = true;
    api
      .post<{ message: string; user: User }>('/auth/verify-email', { token })
      .then((res) => setState({ ok: true, message: translateServerMessage(res.data.message) }))
      .catch((err) => setState({ ok: false, message: getErrorMessage(err) }));
  }, [token]);

  // თუ ამავე ბრაუზერში შესულია - მისი სტატუსიც განვაახლოთ
  useEffect(() => {
    if (state?.ok && user && !user.emailVerified) setUser({ ...user, emailVerified: true });
  }, [state, user, setUser]);

  if (!state) {
    return (
      <Card icon={<Spinner />} title={tr('მოწმდება...')}>
        <p className="mt-2 text-sm text-muted">{tr('ელ-ფოსტის დადასტურება')}</p>
      </Card>
    );
  }

  return (
    <Card icon={state.ok ? <CircleCheck size={28} /> : <CircleX size={28} className="text-rose-500" />} title={state.ok ? tr('მზადაა!') : tr('ვერ მოხერხდა')}>
      <p className="mt-2 text-muted">{state.message}</p>
      <div className="mt-6 flex justify-center gap-2">
        {state.ok ? (
          <Link href="/add" className="btn-primary">
            {tr('განცხადების დამატება')}
          </Link>
        ) : (
          <Link href={user ? '/profile' : '/login'} className="btn-primary">
            {user ? tr('ახალი ბმულის მოთხოვნა') : tr('შესვლა')}
          </Link>
        )}
      </div>
    </Card>
  );
}

// ---------- /forgot-password ----------
export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post<{ message: string }>('/auth/forgot-password', { email });
      setSentMessage(translateServerMessage(res.data.message));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (sentMessage) {
    return (
      <Card icon={<Mail size={28} />} title={tr('შეამოწმე ელ-ფოსტა')}>
        <p className="mt-2 text-muted">{sentMessage}</p>
        <p className="mt-2 text-xs text-muted">{tr('წერილი თუ ვერ იპოვე, შეამოწმე Spam საქაღალდე.')}</p>
        <Link href="/login" className="btn-outline mt-6">
          {tr('შესვლაზე დაბრუნება')}
        </Link>
      </Card>
    );
  }

  return (
    <Card icon={<KeyRound size={28} />} title={tr('პაროლის აღდგენა')}>
      <p className="mt-2 text-sm text-muted">{tr('მიუთითე ელ-ფოსტა და გამოგიგზავნით ახალი პაროლის დაყენების ბმულს')}</p>
      <form onSubmit={submit} className="mt-6 space-y-3 text-left">
        <input
          type="email"
          className="input py-3"
          placeholder={tr('ელ-ფოსტა')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button disabled={submitting} className="btn-primary w-full py-3">
          {submitting ? <Spinner className="h-5 w-5 text-white" /> : tr('ბმულის გაგზავნა')}
        </button>
      </form>
      <Link href="/login" className="mt-5 inline-block text-sm text-muted hover:text-ink">
        {tr('← შესვლაზე დაბრუნება')}
      </Link>
    </Card>
  );
}

// ---------- /reset-password?token=... ----------
export function ResetPassword() {
  const token = useSearchParams().get('token') ?? '';
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) return toast.error(tr('პაროლები არ ემთხვევა'));
    setSubmitting(true);
    try {
      const res = await api.post<{ message: string }>('/auth/reset-password', { token, password });
      toast.success(translateServerMessage(res.data.message));
      router.push('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card icon={<KeyRound size={28} />} title={tr('ახალი პაროლი')}>
      <form onSubmit={submit} className="mt-6 space-y-3 text-left">
        <input
          type="password"
          className="input py-3"
          placeholder={tr('ახალი პაროლი (მინ. 6 სიმბოლო)')}
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <input
          type="password"
          className="input py-3"
          placeholder={tr('გაიმეორე პაროლი')}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
        <button disabled={submitting || !token} className="btn-primary w-full py-3">
          {submitting ? <Spinner className="h-5 w-5 text-white" /> : tr('პაროლის შეცვლა')}
        </button>
        {!token && <p className="text-center text-sm text-rose-600">{tr('ბმული არასწორია - მოითხოვე ახალი')}</p>}
      </form>
    </Card>
  );
}
