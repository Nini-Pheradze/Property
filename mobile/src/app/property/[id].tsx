import { useEffect, useState } from 'react';
import {
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import FavoriteButton from '@/components/FavoriteButton';
import { Button, Card, Chip, Empty, Input, Loader, Notice, Segmented, VipBadge, sharedStyles } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { WEB_URL } from '@/lib/config';
import { formatDate, formatPerSqm, formatPrice, placeLabel, priceSuffix, timeAgo } from '@/lib/format';
import type { Property } from '@/lib/types';
import { tr } from '@/i18n/core';

const WIDTH = Dimensions.get('window').width;

export default function PropertyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, meta, currency, setCurrency, user } = useApp();
  const insets = useSafeAreaInsets();
  const [p, setP] = useState<Property | null>(null);
  const [error, setError] = useState('');
  const [slide, setSlide] = useState(0);
  const [showPhone, setShowPhone] = useState(false);

  useEffect(() => {
    api<{ property: Property }>(`/properties/${id}`)
      .then((res) => setP(res.property))
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  if (error) return <Empty icon="alert-circle-outline" title={tr('განცხადება ვერ მოიძებნა')} text={error} />;
  if (!p) return <Loader />;

  const params: { label: string; value: string | number | null }[] = [
    { label: tr('ფართი'), value: tr('{0} მ²', p.area) },
    { label: tr('ოთახები'), value: p.rooms },
    { label: tr('საძინებლები'), value: p.bedrooms },
    { label: tr('სველი წერტილი'), value: p.bathrooms },
    { label: tr('სართული'), value: p.floor ? `${p.floor}${p.totalFloors ? ` / ${p.totalFloors}` : ''}` : null },
    { label: tr('სტატუსი'), value: p.status ? meta?.statuses[p.status] ?? null : null },
    { label: tr('მდგომარეობა'), value: p.condition ? meta?.conditions[p.condition] ?? null : null },
  ].filter((x) => x.value !== null && x.value !== undefined);

  const isOwner = user?.id === p.ownerId;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: `#${p.id.slice(0, 6).toUpperCase()}`,
          headerRight: () => (
            <View style={sharedStyles.row}>
              <Pressable
                hitSlop={8}
                onPress={() => Share.share({ message: `${p.title}\n${WEB_URL}/properties/${p.id}` })}
                style={{ padding: 6 }}
              >
                <Ionicons name="share-outline" size={22} color={colors.ink} />
              </Pressable>
              <FavoriteButton propertyId={p.id} />
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }}>
        {/* ფოტოები */}
        <View style={{ height: 280, backgroundColor: colors.soft }}>
          {p.images.length ? (
            <>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => setSlide(Math.round(e.nativeEvent.contentOffset.x / WIDTH))}
              >
                {p.images.map((src) => (
                  <Image key={src} source={{ uri: src }} style={{ width: WIDTH, height: 280 }} contentFit="cover" transition={200} />
                ))}
              </ScrollView>
              <View style={styles.counter}>
                <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>
                  {slide + 1} / {p.images.length}
                </Text>
              </View>
            </>
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="home-outline" size={48} color={colors.muted} />
            </View>
          )}
        </View>

        <View style={sharedStyles.screenPad}>
          <View style={sharedStyles.row}>
            <VipBadge level={p.vipLevel} />
            <View style={[styles.tag, { backgroundColor: colors.brandSoft }]}>
              <Text style={{ color: colors.brandText, fontWeight: '700', fontSize: 12 }}>{meta?.dealTypes[p.dealType]}</Text>
            </View>
            <Text style={{ color: colors.muted, fontSize: 12, marginLeft: 'auto' }}>
              <Ionicons name="eye-outline" size={12} /> {p.views}
            </Text>
          </View>

          <Text style={{ color: colors.ink, fontSize: 22, fontWeight: '800' }}>{p.title}</Text>
          <View style={sharedStyles.row}>
            <Ionicons name="location-outline" size={16} color={colors.muted} />
            <Text style={{ color: colors.muted, flex: 1 }}>{[p.street, placeLabel(p)].filter(Boolean).join(', ')}</Text>
          </View>

          {p.listingStatus === 'pending_payment' && isOwner && (
            <Notice tone="warning">{tr('განცხადება ელოდება გადახდას და ჯერ არ ჩანს საიტზე')}</Notice>
          )}

          {/* ფასი */}
          <Card style={{ gap: 6 }}>
            <View style={[sharedStyles.row, { justifyContent: 'space-between' }]}>
              <Text style={{ color: colors.ink, fontSize: 26, fontWeight: '800' }}>
                {formatPrice(p, currency)}
                <Text style={{ color: colors.muted, fontSize: 15, fontWeight: '500' }}>{priceSuffix(p.dealType)}</Text>
              </Text>
              <Segmented
                value={currency}
                onChange={setCurrency}
                options={[
                  { value: 'GEL', label: '₾' },
                  { value: 'USD', label: '$' },
                ]}
              />
            </View>
            <Text style={{ color: colors.muted }}>{formatPerSqm(p, currency)}</Text>
          </Card>

          {/* პარამეტრები */}
          <Card style={{ gap: 10 }}>
            <Text style={[styles.h2, { color: colors.ink }]}>{tr('პარამეტრები')}</Text>
            {params.map((x) => (
              <View key={x.label} style={[styles.paramRow, { borderColor: colors.line }]}>
                <Text style={{ color: colors.muted }}>{x.label}</Text>
                <Text style={{ color: colors.ink, fontWeight: '600' }}>{x.value}</Text>
              </View>
            ))}
          </Card>

          {p.amenities.length > 0 && (
            <Card style={{ gap: 10 }}>
              <Text style={[styles.h2, { color: colors.ink }]}>{tr('კეთილმოწყობა')}</Text>
              <View style={sharedStyles.wrap}>
                {p.amenities.map((a) => (
                  <Chip key={a} label={`✓ ${meta?.amenities[a] ?? a}`} />
                ))}
              </View>
            </Card>
          )}

          {p.description ? (
            <Card style={{ gap: 8 }}>
              <Text style={[styles.h2, { color: colors.ink }]}>{tr('აღწერა')}</Text>
              <Text style={{ color: colors.ink, lineHeight: 22 }}>{p.description}</Text>
            </Card>
          ) : null}

          {p.lat && p.lng ? (
            <Button
              title={tr('რუკაზე ნახვა')}
              icon="map-outline"
              variant="outline"
              onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`)}
            />
          ) : null}

          {/* მესაკუთრე */}
          <Card style={{ gap: 10 }}>
            <View style={sharedStyles.row}>
              <View style={[styles.avatar, { backgroundColor: colors.brandSoft }]}>
                <Text style={{ color: colors.brandText, fontWeight: '800', fontSize: 18 }}>
                  {(p.owner?.name ?? p.contactName).charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.ink, fontWeight: '700' }}>{p.contactName}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  {p.owner?.accountType === 'agent' ? tr('აგენტი') : tr('მესაკუთრე')} · {timeAgo(p.updatedAt)}
                </Text>
              </View>
            </View>
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              {tr('დამატებულია:')} {formatDate(p.createdAt)}
            </Text>
          </Card>

          {!isOwner && <InquiryForm property={p} />}
        </View>
      </ScrollView>

      {/* ქვედა ზოლი: დარეკვა */}
      <View style={[styles.bottom, { backgroundColor: colors.surface, borderColor: colors.line, paddingBottom: insets.bottom + 10 }]}>
        <Button
          style={{ flex: 1 }}
          icon="call"
          title={showPhone ? p.contactPhone : tr('ნომრის ჩვენება')}
          onPress={() => (showPhone ? Linking.openURL(`tel:${p.contactPhone.replace(/\s/g, '')}`) : setShowPhone(true))}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function InquiryForm({ property }: { property: Property }) {
  const { colors, user } = useApp();
  const [form, setForm] = useState({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    message: tr('გამარჯობა! დაინტერესებული ვარ განცხადებით „{0}“. შესაძლებელია ნახვა?', property.title),
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      await api(`/properties/${property.id}/inquiries`, { method: 'POST', body: form });
      setSent(true);
    } catch (err) {
      Alert.alert(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <Card style={{ gap: 10 }}>
      <Text style={[styles.h2, { color: colors.ink }]}>{tr('შეტყობინების გაგზავნა')}</Text>
      {sent ? (
        <Notice tone="success">{tr('✓ შეტყობინება გაიგზავნა. პასუხს მიიღებ ტელეფონზე ან ელ-ფოსტაზე.')}</Notice>
      ) : (
        <>
          <Input value={form.name} onChangeText={(name) => setForm({ ...form, name })} placeholder={tr('სახელი')} />
          <Input
            value={form.email}
            onChangeText={(email) => setForm({ ...form, email })}
            placeholder={tr('ელ-ფოსტა')}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Input value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} placeholder={tr('ტელეფონი')} keyboardType="phone-pad" />
          <Input
            value={form.message}
            onChangeText={(message) => setForm({ ...form, message })}
            multiline
            style={{ minHeight: 90, textAlignVertical: 'top' }}
          />
          <Button title={tr('გაგზავნა')} icon="send" variant="outline" loading={sending} onPress={send} />
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  counter: { position: 'absolute', right: 12, bottom: 12, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  tag: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  h2: { fontSize: 16, fontWeight: '800' },
  paramRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', padding: 12, borderTopWidth: StyleSheet.hairlineWidth },
});
