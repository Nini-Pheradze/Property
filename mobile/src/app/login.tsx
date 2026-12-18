import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { Button, Field, Input, Notice, sharedStyles } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { WEB_URL } from '@/lib/config';
import { tr } from '@/i18n/core';

export default function LoginScreen() {
  const { colors, login, completeTwoFactor } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const done = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      if (tempToken) {
        await completeTwoFactor(tempToken, code);
        done();
      } else {
        const res = await login(email.trim(), password);
        if ('tempToken' in res) setTempToken(res.tempToken);
        else done();
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[sharedStyles.screenPad, { paddingTop: 24 }]} keyboardShouldPersistTaps="handled">
        <Text style={{ color: colors.ink, fontSize: 26, fontWeight: '800' }}>
          {tempToken ? tr('ორფაქტორიანი შემოწმება') : tr('შესვლა')}
        </Text>
        <Text style={{ color: colors.muted }}>
          {tempToken
            ? tr('შეიყვანე 6-ნიშნა კოდი Authenticator აპიდან (Google ან Microsoft Authenticator).')
            : tr('შედი ანგარიშზე განცხადებების სამართავად')}
        </Text>

        {error ? <Notice tone="warning">{error}</Notice> : null}

        {tempToken ? (
          <Input
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            keyboardType="number-pad"
            autoFocus
            style={{ fontSize: 24, letterSpacing: 8, textAlign: 'center' }}
          />
        ) : (
          <>
            <Field label={tr('ელ-ფოსტა')}>
              <Input
                icon="mail-outline"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </Field>
            <Field label={tr('პაროლი')}>
              <Input icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
            </Field>
            <Pressable onPress={() => Linking.openURL(`${WEB_URL}/forgot-password`)} style={{ alignSelf: 'flex-end' }}>
              <Text style={{ color: colors.brandText, fontWeight: '600' }}>{tr('დაგავიწყდა პაროლი?')}</Text>
            </Pressable>
          </>
        )}

        <Button
          title={tempToken ? tr('დადასტურება') : tr('შესვლა')}
          loading={loading}
          disabled={tempToken ? code.length !== 6 : !email || !password}
          onPress={submit}
        />

        {!tempToken && (
          <View style={[sharedStyles.row, { justifyContent: 'center' }]}>
            <Text style={{ color: colors.muted }}>{tr('არ გაქვს ანგარიში? ')}</Text>
            <Pressable onPress={() => router.replace('/register')}>
              <Text style={{ color: colors.brandText, fontWeight: '700' }}>{tr('დარეგისტრირდი')}</Text>
            </Pressable>
          </View>
        )}
        <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>
          {tr('Google-ით შესვლა ხელმისაწვდომია ვებსაიტზე.')}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
