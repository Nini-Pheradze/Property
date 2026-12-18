import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/context/AppContext';
import ResendButton from '@/components/ResendButton';
import { Button, Card, Notice, Segmented, sharedStyles } from '@/components/ui';
import { WEB_URL } from '@/lib/config';
import { tr } from '@/i18n/core';

export default function ProfileScreen() {
  const { colors, user, meta, logout, currency, setCurrency, lang, setLang, theme, setTheme } = useApp();

  return (
    <ScrollView style={{ backgroundColor: colors.page }} contentContainerStyle={sharedStyles.screenPad}>
      {user ? (
        <>
          <Card style={[sharedStyles.row, { gap: 14 }]}>
            <View style={[styles.avatar, { backgroundColor: colors.brand }]}>
              <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{user.name.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '800' }}>{user.name}</Text>
              <Text style={{ color: colors.muted }}>{user.email}</Text>
              <Text style={{ color: colors.brandText, fontWeight: '600', fontSize: 13 }}>
                {user.role === 'admin' ? tr('ადმინისტრატორი') : meta?.accountTypes[user.accountType]}
              </Text>
            </View>
          </Card>

          {!user.emailVerified && (
            <Notice tone="warning">
              <View style={{ gap: 10 }}>
                <Text style={{ color: colors.warning }}>
                  {tr('დაადასტურე ელ-ფოსტა')} ({user.email}){tr(' - ბმული წერილში გამოგიგზავნეთ.')}
                </Text>
                <ResendButton />
              </View>
            </Notice>
          )}

          <Card style={{ padding: 0 }}>
            <Row icon="grid-outline" label={tr('ჩემი განცხადებები')} onPress={() => router.push('/my-listings')} />
            <Row icon="heart-outline" label={tr('რჩეულები')} onPress={() => router.push('/favorites')} />
            <Row icon="add-circle-outline" label={tr('განცხადების დამატება')} onPress={() => router.push('/add')} />
            <Row
              icon="globe-outline"
              label={tr('სრული პანელი საიტზე')}
              onPress={() => Linking.openURL(`${WEB_URL}/dashboard`)}
              last
            />
          </Card>
        </>
      ) : (
        <Card style={{ gap: 12, alignItems: 'center' }}>
          <View style={[styles.avatar, { backgroundColor: colors.brandSoft }]}>
            <Ionicons name="person-outline" size={28} color={colors.brandText} />
          </View>
          <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '800' }}>{tr('შედი ანგარიშზე განცხადებების სამართავად')}</Text>
          <Button title={tr('შესვლა')} style={{ alignSelf: 'stretch' }} onPress={() => router.push('/login')} />
          <Button title={tr('რეგისტრაცია')} variant="outline" style={{ alignSelf: 'stretch' }} onPress={() => router.push('/register')} />
        </Card>
      )}

      {/* პარამეტრები */}
      <Card style={{ gap: 16 }}>
        <Text style={{ color: colors.ink, fontSize: 16, fontWeight: '800' }}>{tr('აპის პარამეტრები')}</Text>
        <Setting label={tr('ენა')}>
          <Segmented
            value={lang}
            onChange={setLang}
            options={[
              { value: 'ka', label: 'ქართული' },
              { value: 'en', label: 'English' },
            ]}
          />
        </Setting>
        <Setting label={tr('თემა')}>
          <Segmented
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: tr('ღია') },
              { value: 'dark', label: tr('მუქი') },
            ]}
          />
        </Setting>
        <Setting label={tr('ვალუტა')}>
          <Segmented
            value={currency}
            onChange={setCurrency}
            options={[
              { value: 'GEL', label: '₾ GEL' },
              { value: 'USD', label: '$ USD' },
            ]}
          />
        </Setting>
      </Card>

      {user && <Button title={tr('გასვლა')} icon="log-out-outline" variant="danger" onPress={logout} />}
      <Text style={{ color: colors.muted, textAlign: 'center', fontSize: 12 }}>© Property</Text>
    </ScrollView>
  );

  function Row({ icon, label, onPress, last }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void; last?: boolean }) {
    return (
      <Pressable onPress={onPress} style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line }]}>
        <Ionicons name={icon} size={20} color={colors.brandText} />
        <Text style={{ color: colors.ink, flex: 1, fontSize: 15 }}>{label}</Text>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>
    );
  }

  function Setting({ label, children }: { label: string; children: React.ReactNode }) {
    return (
      <View style={[sharedStyles.row, { justifyContent: 'space-between' }]}>
        <Text style={{ color: colors.ink, fontSize: 15 }}>{label}</Text>
        {children}
      </View>
    );
  }
}

const styles = StyleSheet.create({
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 15 },
});
