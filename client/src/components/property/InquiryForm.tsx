'use client';

import { translateServerMessage, tr } from '@/i18n/core';
import { Send } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Spinner } from '@/components/ui';
import { useAuth } from '@/context/AuthContext';
import { api, getErrorMessage } from '@/lib/api';

/** "მიწერე მესაკუთრეს/აგენტს" - მოთხოვნა მიდის მის პანელში და ელ-ფოსტაზე */
export default function InquiryForm({ propertyId, title }: { propertyId: string; title: string }) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    message: tr('გამარჯობა! დაინტერესებული ვარ განცხადებით „{0}“. შესაძლებელია ნახვა?', title),
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      // შესული მომხმარებლის სახელი/ელ-ფოსტა პროფილიდან მოდის
      const body = user ? { ...form, name: user.name, email: user.email, phone: form.phone || user.phone } : form;
      const res = await api.post<{ message: string }>(`/properties/${propertyId}/inquiries`, body);
      toast.success(translateServerMessage(res.data.message));
      setSent(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-xl bg-emerald-50 p-4 text-center text-sm text-emerald-800">
        {tr('✓ შეტყობინება გაიგზავნა. პასუხს მიიღებ ტელეფონზე ან ელ-ფოსტაზე.')}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-2.5">
      <p className="text-sm font-semibold">{tr('შეტყობინების გაგზავნა')}</p>
      {!user && (
        <>
          <input className="input py-2" placeholder={tr('სახელი')} value={form.name} onChange={set('name')} required />
          <input className="input py-2" type="email" placeholder={tr('ელ-ფოსტა')} value={form.email} onChange={set('email')} required />
        </>
      )}
      <input
        className="input py-2"
        placeholder={user?.phone || tr('ტელეფონი')}
        value={form.phone}
        onChange={set('phone')}
        required={!user?.phone}
      />
      <textarea className="input min-h-24 py-2" value={form.message} onChange={set('message')} required />
      <button disabled={sending} className="btn-outline w-full">
        {sending ? <Spinner className="h-5 w-5" /> : <Send size={16} />} {tr('გაგზავნა')}
      </button>
    </form>
  );
}
