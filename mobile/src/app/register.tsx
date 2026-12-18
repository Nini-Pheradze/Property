import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { Button, Chip, Field, Input, Notice, sharedStyles } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import type { AccountType } from '@/lib/types';
import { tr } from '@/i18n/core';

const TYPES: { value: AccountType; label: string }[] = [
  { value: 'buyer', label: 'ვყიდულობ / ვქირაობ' },
  { value: 'owner', label: 'ვყიდი / ვაქირავებ' },
  { value: 'agent', label: 'ბროკერი / სააგენტო' },
];

export default function RegisterScreen() {
  const { colors, register } = useApp();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    accountType: 'owner' as AccountType,
    agencyName: '',
    licenseNumber: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      const isAgent = form.accountType === 'agent';
      await register({
        ...form,
        email: form.email.trim(),
        agencyName: isAgent ? form.agencyName || undefined : undefined,
        licenseNumber: isAgent ? form.licenseNumber || undefined : undefined,
      });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <View style={[sharedStyles.screenPad, { flex: 1, backgroundColor: colors.page, justifyContent: 'center' }]}>
        <Notice tone="success">{tr('დადასტურების ბმული გამოგიგზავნეთ ელ-ფოსტაზე')}</Notice>
        <Text style={{ color: colors.muted, textAlign: 'center' }}>{tr('წერილი თუ ვერ იპოვე, შეამოწმე Spam საქაღალდე.')}</Text>
        <Button title={tr('მთავარზე დაბრუნება')} onPress={() => router.dismissAll()} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[sharedStyles.screenPad, { paddingTop: 24 }]} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.ink, fontSize: 26, fontWeight: '800' }}>{tr('რეგისტრაცია')}</Text>
        <Text style={{ color: colors.muted }}>{tr('შექმენი ანგარიში და დაამატე განცხადება')}</Text>
        {error ? <Notice tone="warning">{error}</Notice> : null}

        <Field label={tr('ანგარიშის ტიპი')}>
          <View style={sharedStyles.wrap}>
            {TYPES.map((t) => (
              <Chip key={t.value} label={tr(t.label)} active={form.accountType === t.value} onPress={() => setForm({ ...form, accountType: t.value })} />
            ))}
          </View>
        </Field>
        <Field label={tr('სახელი')}>
          <Input icon="person-outline" value={form.name} onChangeText={(name) => setForm({ ...form, name })} autoComplete="name" />
        </Field>
        <Field label={tr('ელ-ფოსტა')}>
          <Input
            icon="mail-outline"
            value={form.email}
            onChangeText={(email) => setForm({ ...form, email })}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
        </Field>
        <Field label={tr('ტელეფონი')}>
          <Input
            icon="call-outline"
            value={form.phone}
            onChangeText={(phone) => setForm({ ...form, phone })}
            keyboardType="phone-pad"
            placeholder="555 12 34 56"
          />
        </Field>
        <Field label={tr('პაროლი')}>
          <Input
            icon="lock-closed-outline"
            value={form.password}
            onChangeText={(password) => setForm({ ...form, password })}
            secureTextEntry
            placeholder={tr('პაროლი მინიმუმ 6 სიმბოლო')}
          />
        </Field>
        {form.accountType === 'agent' && (
          <>
            <Field label={tr('სააგენტოს სახელი (არასავალდებულო)')}>
              <Input value={form.agencyName} onChangeText={(agencyName) => setForm({ ...form, agencyName })} />
            </Field>
            <Field label={tr('ლიცენზიის / რეესტრის ნომერი')}>
              <Input value={form.licenseNumber} onChangeText={(licenseNumber) => setForm({ ...form, licenseNumber })} />
            </Field>
          </>
        )}

        <Button title={tr('რეგისტრაცია')} loading={loading} onPress={submit} />
        <View style={[sharedStyles.row, { justifyContent: 'center' }]}>
          <Text style={{ color: colors.muted }}>{tr('უკვე გაქვს ანგარიში? ')}</Text>
          <Pressable onPress={() => router.replace('/login')}>
            <Text style={{ color: colors.brandText, fontWeight: '700' }}>{tr('შედი')}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
