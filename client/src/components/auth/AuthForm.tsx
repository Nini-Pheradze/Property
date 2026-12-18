'use client';

import { tr } from '@/i18n/core';
import { Briefcase, Building2, FileBadge, House, Lock, Mail, Phone, Search, ShieldCheck, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Spinner } from '@/components/ui';
import { useAuth, type LoginResult } from '@/context/AuthContext';
import { getErrorMessage } from '@/lib/api';
import { cn } from '@/lib/format';
import type { AccountType, User } from '@/lib/types';

const ACCOUNT_OPTIONS: { value: AccountType; label: string; hint: string; icon: React.ReactNode }[] = [
  { value: 'buyer', label: 'ვეძებ', hint: 'ვყიდულობ / ვქირაობ', icon: <Search size={20} /> },
  { value: 'owner', label: 'მესაკუთრე', hint: 'ვყიდი / ვაქირავებ', icon: <House size={20} /> },
  { value: 'agent', label: 'აგენტი', hint: 'ბროკერი / სააგენტო', icon: <Briefcase size={20} /> },
];
import GoogleButton from './GoogleButton';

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

/** შესვლის მეორე ნაბიჯი: 6-ნიშნა კოდი Authenticator აპიდან */
function TwoFactorStep({ tempToken, onDone, onBack }: { tempToken: string; onDone: (u: User) => void; onBack: () => void }) {
  const { completeTwoFactor } = useAuth();
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      onDone(await completeTwoFactor(tempToken, code));
    } catch (err) {
      toast.error(getErrorMessage(err));
      setCode('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div className="flex items-start gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-800">
        <ShieldCheck size={20} className="mt-0.5 shrink-0" />
        {tr('შეიყვანე 6-ნიშნა კოდი Authenticator აპიდან (Google ან Microsoft Authenticator).')}
      </div>
      <input
        className="input py-3 text-center text-2xl font-bold tracking-[0.5em]"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={6}
        placeholder="000000"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
      />
      <button type="submit" disabled={submitting || code.length !== 6} className="btn-primary w-full py-3 text-base">
        {submitting ? <Spinner className="h-5 w-5 text-white" /> : tr('დადასტურება')}
      </button>
      <button type="button" onClick={onBack} className="w-full text-sm text-muted hover:text-ink">
        {tr('← უკან')}
      </button>
    </form>
  );
}

export default function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/';

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', agencyName: '', licenseNumber: '' });
  const [accountType, setAccountType] = useState<AccountType>('buyer');
  const [submitting, setSubmitting] = useState(false);
  const [tempToken, setTempToken] = useState<string | null>(null);
  const isLogin = mode === 'login';

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const done = (user: User) => {
    toast.success(tr('გამარჯობა, {0}!', user.name));
    // Google-ით ახლად შემოსულს ტელეფონი არ აქვს - ვთავაზობთ პროფილის შევსებას
    router.push(user.phone ? next : '/profile');
  };

  const handleResult = (result: LoginResult) => {
    if ('tempToken' in result) setTempToken(result.tempToken);
    else done(result.user);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isLogin) {
        handleResult(await login(form.email, form.password));
      } else {
        const user = await register({ ...form, accountType });
        toast.success(tr('დადასტურების ბმული გამოგიგზავნეთ ელ-ფოსტაზე'), { duration: 6000 });
        done(user);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-12">
      <div className="card w-full max-w-md p-8 shadow-xl shadow-slate-200/60">
        <h1 className="text-2xl font-extrabold">
          {tempToken ? tr('ორფაქტორიანი შემოწმება') : isLogin ? tr('შესვლა') : tr('რეგისტრაცია')}
        </h1>
        {!tempToken && (
          <p className="mt-1 text-sm text-muted">
            {isLogin ? tr('შედი ანგარიშზე განცხადებების სამართავად') : tr('შექმენი ანგარიში და დაამატე განცხადება')}
          </p>
        )}

        {tempToken ? (
          <TwoFactorStep tempToken={tempToken} onDone={done} onBack={() => setTempToken(null)} />
        ) : (
          <>
            <form onSubmit={submit} className="mt-6 space-y-3">
              {!isLogin && (
                <>
                  <div className="grid grid-cols-3 gap-2 pb-1">
                    {ACCOUNT_OPTIONS.map((o) => (
                      <button
                        type="button"
                        key={o.value}
                        onClick={() => setAccountType(o.value)}
                        className={cn(
                          'flex flex-col items-center gap-1 rounded-xl border-2 px-2 py-3 text-center transition',
                          accountType === o.value ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line hover:border-slate-300',
                        )}
                      >
                        {o.icon}
                        <span className="text-sm font-semibold">{tr(o.label)}</span>
                        <span className="text-[11px] leading-tight text-muted">{tr(o.hint)}</span>
                      </button>
                    ))}
                  </div>
                  <Field icon={<UserRound size={18} />} placeholder={tr('სახელი')} value={form.name} onChange={set('name')} required />
                  <Field
                    icon={<Phone size={18} />}
                    placeholder={tr('ტელეფონი (მაგ. 555 12 34 56)')}
                    value={form.phone}
                    onChange={set('phone')}
                    required
                  />
                  {accountType === 'agent' && (
                    <>
                      <Field
                        icon={<Building2 size={18} />}
                        placeholder={tr('სააგენტოს სახელი (არასავალდებულო)')}
                        value={form.agencyName}
                        onChange={set('agencyName')}
                      />
                      <Field
                        icon={<FileBadge size={18} />}
                        placeholder={tr('ლიცენზიის / რეესტრის ნომერი')}
                        value={form.licenseNumber}
                        onChange={set('licenseNumber')}
                      />
                      <p className="text-xs text-muted">{tr('აგენტის პროფილს ადმინისტრაცია დაადასტურებს და მიიღებ ✓ ნიშანს.')}</p>
                    </>
                  )}
                </>
              )}
              <Field
                icon={<Mail size={18} />}
                type="email"
                placeholder={tr('ელ-ფოსტა')}
                value={form.email}
                onChange={set('email')}
                autoComplete="email"
                required
              />
              <Field
                icon={<Lock size={18} />}
                type="password"
                placeholder={tr('პაროლი')}
                value={form.password}
                onChange={set('password')}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                minLength={isLogin ? undefined : 6}
                required
              />

              {isLogin && (
                <div className="text-right">
                  <Link href="/forgot-password" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                    {tr('დაგავიწყდა პაროლი?')}
                  </Link>
                </div>
              )}

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3 text-base">
                {submitting ? <Spinner className="h-5 w-5 text-white" /> : isLogin ? tr('შესვლა') : tr('რეგისტრაცია')}
              </button>
            </form>

            <GoogleButton onResult={handleResult} />

            <p className="mt-6 text-center text-sm text-muted">
              {isLogin ? tr('არ გაქვს ანგარიში? ') : tr('უკვე გაქვს ანგარიში? ')}
              <Link
                href={`${isLogin ? '/register' : '/login'}${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`}
                className="font-semibold text-brand-600 hover:text-brand-700"
              >
                {isLogin ? tr('დარეგისტრირდი') : tr('შედი')}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
