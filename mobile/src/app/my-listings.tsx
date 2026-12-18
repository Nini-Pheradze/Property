import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { router, useFocusEffect } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { Button, Empty, Loader, VipBadge, sharedStyles } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import { formatPrice } from '@/lib/format';
import type { Paginated, Property } from '@/lib/types';
import { tr } from '@/i18n/core';

export default function MyListingsScreen() {
  const { colors, currency, user, lang } = useApp();
  const [items, setItems] = useState<Property[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api<Paginated<Property>>('/properties/mine', { query: { limit: 50 } });
      setItems(res.items);
    } catch {
      setItems([]);
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  // ეკრანზე დაბრუნებისას (მაგ. გადახდის შემდეგ) სია განახლდეს
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user) return <Empty icon="lock-closed-outline" title={tr('ჯერ შედი სისტემაში')} />;
  if (!items) return <Loader />;

  const pay = async (p: Property) => {
    setBusy(p.id);
    try {
      const { url } = await api<{ url: string }>(`/payments/listing/${p.id}`, { method: 'POST' });
      await WebBrowser.openBrowserAsync(url);
      load();
    } catch (err) {
      Alert.alert(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const bump = async (p: Property) => {
    setBusy(p.id);
    try {
      await api(`/properties/${p.id}/bump`, { method: 'PATCH' });
      Alert.alert(tr('განცხადება ავიდა სიის თავში'));
      load();
    } catch (err) {
      Alert.alert(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const remove = (p: Property) =>
    Alert.alert(tr('განცხადების წაშლა'), tr('ნამდვილად გინდა წაშალო „{0}“? ამ მოქმედების გაუქმება შეუძლებელია.', p.title), [
      { text: tr('გაუქმება'), style: 'cancel' },
      {
        text: tr('წაშლა'),
        style: 'destructive',
        onPress: async () => {
          try {
            await api(`/properties/${p.id}`, { method: 'DELETE' });
            setItems((prev) => prev?.filter((x) => x.id !== p.id) ?? null);
          } catch (err) {
            Alert.alert(errorMessage(err));
          }
        },
      },
    ]);

  return (
    <FlatList
      style={{ backgroundColor: colors.page }}
      data={items}
      extraData={currency + lang + busy}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
        />
      }
      ListEmptyComponent={
        <Empty icon="albums-outline" title={tr('ჯერ არ გაქვს განცხადება')} text={tr('დაამატე პირველი განცხადება რამდენიმე წუთში')}>
          <Button title={tr('განცხადების დამატება')} onPress={() => router.push('/add')} />
        </Empty>
      }
      renderItem={({ item: p }) => {
        const pending = p.listingStatus === 'pending_payment';
        return (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <Pressable onPress={() => router.push(`/property/${p.id}`)} style={sharedStyles.row}>
              <View style={[styles.thumb, { backgroundColor: colors.soft }]}>
                {p.images[0] ? (
                  <Image source={{ uri: p.images[0] }} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : (
                  <Ionicons name="home-outline" size={24} color={colors.muted} />
                )}
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ color: colors.ink, fontWeight: '700' }} numberOfLines={2}>
                  {p.title}
                </Text>
                <Text style={{ color: colors.ink }}>{formatPrice(p, currency)}</Text>
                <View style={sharedStyles.row}>
                  <View style={[styles.status, { backgroundColor: pending ? colors.warningSoft : colors.successSoft }]}>
                    <Text style={{ color: pending ? colors.warning : colors.success, fontSize: 11, fontWeight: '700' }}>
                      {pending ? tr('მოლოდინში') : tr('აქტიური')}
                    </Text>
                  </View>
                  <VipBadge level={p.vipLevel} />
                  <Text style={{ color: colors.muted, fontSize: 12 }}>
                    <Ionicons name="eye-outline" size={12} /> {p.views}
                  </Text>
                </View>
              </View>
            </Pressable>
            <View style={[sharedStyles.row, { marginTop: 10 }]}>
              {pending ? (
                <Button small title={tr('გადახდა და გამოქვეყნება')} icon="card-outline" loading={busy === p.id} onPress={() => pay(p)} style={{ flex: 1 }} />
              ) : (
                <Button small variant="outline" title={tr('სიის თავში აწევა')} icon="arrow-up" loading={busy === p.id} onPress={() => bump(p)} style={{ flex: 1 }} />
              )}
              <Button small variant="danger" title={tr('წაშლა')} icon="trash-outline" onPress={() => remove(p)} />
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 12 },
  thumb: { width: 76, height: 76, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  status: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
});
