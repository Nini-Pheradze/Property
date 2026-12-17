'use client';

import { Lock, Mail, Phone, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Spinner } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';

function Field({
  icon,
  ...props
}: { icon: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>
      <input {...props} className="input py-3 pl-11" />
    </div>
  );
}

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/';

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const isLogin = mode === 'login';

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = isLogin ? await login(form.email, form.password) : await register(form);
      toast.success(`გამარჯობა, ${user.name}!`);
      router.push(next);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-12">
      <div className="card w-full max-w-md p-8 shadow-xl shadow-slate-200/60">
        <h1 className="text-2xl font-extrabold">{isLogin ? 'შესვლა' : 'რეგისტრაცია'}</h1>
        <p className="mt-1 text-sm text-muted">
          {isLogin ? 'შედი ანგარიშზე განცხადებების სამართავად' : 'შექმენი ანგარიში და დაამატე განცხადება უფასოდ'}
        </p>

        <form onSubmit={submit} className="mt-6 space-y-3">
          {!isLogin && (
            <>
              <Field icon={<UserRound size={18} />} placeholder="სახელი" value={form.name} onChange={set('name')} required />
              <Field
                icon={<Phone size={18} />}
                placeholder="ტელეფონი (მაგ. 555 12 34 56)"
                value={form.phone}
                onChange={set('phone')}
                required
              />
            </>
          )}
          <Field
            icon={<Mail size={18} />}
            type="email"
            placeholder="ელ-ფოსტა"
            value={form.email}
            onChange={set('email')}
            autoComplete="email"
            required
          />
          <Field
            icon={<Lock size={18} />}
            type="password"
            placeholder="პაროლი"
            value={form.password}
            onChange={set('password')}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            minLength={isLogin ? undefined : 6}
            required
          />

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
            {submitting ? <Spinner className="h-5 w-5 text-white" /> : isLogin ? 'შესვლა' : 'რეგისტრაცია'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          {isLogin ? 'არ გაქვს ანგარიში? ' : 'უკვე გაქვს ანგარიში? '}
          <Link
            href={`${isLogin ? '/register' : '/login'}${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            {isLogin ? 'დარეგისტრირდი' : 'შედი'}
          </Link>
        </p>
      </div>
    </div>
  );
}
