'use client';

import { KeyRound, UserRound } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import RequireAuth from '@/components/RequireAuth';
import { Spinner } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import type { User } from '@/lib/types';

function ProfileForms() {
  const { user, setUser } = useAuth();
  const [info, setInfo] = useState({ name: user!.name, phone: user!.phone });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState<'info' | 'pw' | null>(null);

  const saveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving('info');
    try {
      const res = await api.patch<{ user: User }>('/auth/me', info);
      setUser(res.data.user);
      toast.success('პროფილი განახლდა');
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
      await api.patch('/auth/password', pw);
      setPw({ currentPassword: '', newPassword: '' });
      toast.success('პაროლი შეიცვალა');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="container-page max-w-3xl py-8">
      <div className="mb-6 flex items-center gap-4">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-2xl font-extrabold text-brand-700">
          {user!.name.charAt(0).toUpperCase()}
        </span>
        <div>
          <h1 className="text-2xl font-extrabold">{user!.name}</h1>
          <p className="text-sm text-muted">
            {user!.email} · წევრი {formatDate(user!.createdAt)}-დან
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={saveInfo} className="card space-y-4 p-6">
          <h2 className="flex items-center gap-2 font-bold">
            <UserRound size={18} className="text-brand-600" /> პირადი ინფორმაცია
          </h2>
          <label className="block">
            <span className="label">სახელი</span>
            <input className="input" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} />
          </label>
          <label className="block">
            <span className="label">ტელეფონი</span>
            <input className="input" value={info.phone} onChange={(e) => setInfo({ ...info, phone: e.target.value })} />
          </label>
          <button disabled={saving === 'info'} className="btn-primary w-full">
            {saving === 'info' ? <Spinner className="h-5 w-5 text-white" /> : 'შენახვა'}
          </button>
        </form>

        <form onSubmit={savePassword} className="card space-y-4 p-6">
          <h2 className="flex items-center gap-2 font-bold">
            <KeyRound size={18} className="text-brand-600" /> პაროლის შეცვლა
          </h2>
          <label className="block">
            <span className="label">მიმდინარე პაროლი</span>
            <input
              type="password"
              className="input"
              value={pw.currentPassword}
              onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
              required
            />
          </label>
          <label className="block">
            <span className="label">ახალი პაროლი</span>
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
            {saving === 'pw' ? <Spinner className="h-5 w-5 text-white" /> : 'პაროლის შეცვლა'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <ProfileForms />
    </RequireAuth>
  );
}
