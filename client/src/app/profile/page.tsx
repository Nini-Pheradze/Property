'use client';

import { translateServerMessage, tr } from '@/i18n/core';
import { BadgeCheck, Briefcase, Clock, KeyRound, UserRound } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import SecuritySettings from '@/components/auth/SecuritySettings';
import DashboardShell from '@/components/dashboard/DashboardShell';
import { Select, Spinner } from '@/components/ui';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { User } from '@/lib/types';

function ProfileForms() {
  const { user, setUser } = useAuth();
  const { meta } = useApp();
  const [info, setInfo] = useState({ name: user!.name, phone: user!.phone, accountType: user!.accountType });
  const [agent, setAgent] = useState({
    agencyName: user!.agencyName ?? '',
    licenseNumber: user!.licenseNumber ?? '',
    bio: user!.bio ?? '',
  });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState<'info' | 'pw' | null>(null);

  const saveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving('info');
    try {
      const body = info.accountType === 'agent' ? { ...info, ...agent } : info;
      const res = await api.patch<{ user: User }>('/auth/me', body);
      setUser(res.data.user);
      toast.success(tr('პროფილი განახლდა'));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving('pw');
    try {
      const res = await api.patch<{ message: string; user: User }>('/auth/password', pw);
      setUser(res.data.user);
      setPw({ currentPassword: '', newPassword: '' });
      toast.success(translateServerMessage(res.data.message));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="mb-6 flex items-center gap-4">
        {user!.avatar ? (
          <img src={user!.avatar} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-2xl font-extrabold text-brand-700">
            {user!.name.charAt(0).toUpperCase()}
          </span>
        )}
        <div>
          <h1 className="text-2xl font-extrabold">{user!.name}</h1>
          <p className="text-sm text-muted">
            {user!.email} · {tr('წევრი {0}-დან', formatDate(user!.createdAt))}
          </p>
        </div>
      </div>

      {!user!.phone && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800">
          {tr('დაამატე ტელეფონის ნომერი - ის ავტომატურად ჩაიწერება შენს განცხადებებში.')}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={saveInfo} className="card space-y-4 p-6">
          <h2 className="flex items-center gap-2 font-bold">
            <UserRound size={18} className="text-brand-600" /> {tr('პირადი ინფორმაცია')}
          </h2>
          <label className="block">
            <span className="label">{tr('სახელი')}</span>
            <input className="input" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} />
          </label>
          <label className="block">
            <span className="label">{tr('ტელეფონი')}</span>
            <input className="input" value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} />
          </label>
          <div>
            <span className="label">{tr('ანგარიშის ტიპი')}</span>
            <Select
              value={info.accountType}
              onChange={(v) => setInfo({ ...info, accountType: v as User['accountType'] })}
              options={meta?.accountTypes ?? {}}
            />
          </div>
          <button disabled={saving === 'info'} className="btn-primary w-full">
            {saving === 'info' ? <Spinner className="h-5 w-5 text-white" /> : tr('შენახვა')}
          </button>
        </form>

        <form onSubmit={savePassword} className="card space-y-4 p-6">
          <h2 className="flex items-center gap-2 font-bold">
            <KeyRound size={18} className="text-brand-600" /> {user!.hasPassword ? tr('პაროლის შეცვლა') : tr('პაროლის დაყენება')}
          </h2>
          {user!.hasPassword ? (
            <label className="block">
              <span className="label">{tr('მიმდინარე პაროლი')}</span>
              <input
                type="password"
                className="input"
                value={pw.currentPassword}
                onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                required
              />
            </label>
          ) : (
            <p className="text-sm text-muted">{tr('Google-ით შემოხვედი. პაროლს თუ დააყენებ, ელ-ფოსტითაც შეძლებ შესვლას.')}</p>
          )}
          <label className="block">
            <span className="label">{tr('ახალი პაროლი')}</span>
            <input
              type="password"
              className="input"
              minLength={6}
              value={pw.newPassword}
              onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
              required
            />
          </label>
          <button disabled={saving === 'pw'} className="btn-primary w-full">
            {saving === 'pw' ? <Spinner className="h-5 w-5 text-white" /> : user!.hasPassword ? tr('პაროლის შეცვლა') : tr('პაროლის დაყენება')}
          </button>
        </form>
      </div>

      {info.accountType === 'agent' && (
        <form onSubmit={saveInfo} className="card mt-6 space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-bold">
              <Briefcase size={18} className="text-brand-600" /> {tr('აგენტის პროფილი')}
            </h2>
            {user!.agentVerified ? (
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <BadgeCheck size={14} /> {tr('დადასტურებული აგენტი')}
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                <Clock size={14} /> {tr('ელოდება ადმინის დადასტურებას')}
              </span>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="label">{tr('სააგენტო')}</span>
              <input className="input" value={agent.agencyName} onChange={(e) => setAgent({ ...agent, agencyName: e.target.value })} />
            </label>
            <label className="block">
              <span className="label">{tr('ლიცენზიის ნომერი')}</span>
              <input
                className="input"
                value={agent.licenseNumber}
                onChange={(e) => setAgent({ ...agent, licenseNumber: e.target.value })}
              />
            </label>
          </div>
          <label className="block">
            <span className="label">{tr('ჩემ შესახებ (ჩანს საჯარო პროფილზე)')}</span>
            <textarea
              className="input min-h-24"
              maxLength={1000}
              value={agent.bio}
              onChange={(e) => setAgent({ ...agent, bio: e.target.value })}
            />
          </label>
          <button disabled={saving === 'info'} className="btn-primary">
            {saving === 'info' ? <Spinner className="h-5 w-5 text-white" /> : tr('შენახვა')}
          </button>
        </form>
      )}

      <SecuritySettings />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <DashboardShell>
      <ProfileForms />
    </DashboardShell>
  );
}
