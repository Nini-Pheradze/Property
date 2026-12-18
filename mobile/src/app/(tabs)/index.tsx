import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/context/AppContext';
import PropertyCard from '@/components/PropertyCard';
import { Loader, SectionTitle } from '@/components/ui';
import { api } from '@/lib/api';
import type { DealType, Paginated, Property, PropertyType } from '@/lib/types';
import { tr } from '@/i18n/core';

const CATEGORIES: { type: PropertyType; icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
  { type: 'apartment', icon: 'business-outline', label: 'ბინები' },
  { type: 'house', icon: 'home-outline', label: 'სახლები' },
  { type: 'cottage', icon: 'leaf-outline', label: 'აგარაკები' },
  { type: 'commercial', icon: 'storefront-outline', label: 'კომერციული' },
  { type: 'land', icon: 'map-outline', label: 'მიწის ნაკვეთები' },
  { type: 'hotel', icon: 'bed-outline', label: 'სასტუმროები' },
];

const DEALS: DealType[] = ['sale', 'rent', 'daily'];

export default function HomeScreen() {
  const { colors, meta, currency, lang } = useApp();
  const [deal, setDeal] = useState<DealType>('sale');
  const [q, setQ] = useState('');
  const [featured, setFeatured] = useState<Property[]>([]);
  const [latest, setLatest] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    () =>
      Promise.all([
        api<{ items: Property[] }>('/properties/featured'),
        api<Paginated<Property>>('/properties', { query: { limit: 6, sort: 'newest' } }),
      ])
        .then(([f, l]) => {
          setFeatured(f.items);
          setLatest(l.items);
        })
        .catch(() => {
          /* სერვერი შეიძლება იღვიძებდეს - ქვემოთ გამოჩნდება შეტყობინება */
        })
        .finally(() => {
          setLoading(false);
          setRefreshing(false);
        }),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const search = (extra: Record<string, string> = {}) =>
    router.push({ pathname: '/search', params: { dealType: deal, q, ...extra } });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.hero }} edges={['top']}>
      <ScrollView
        style={{ backgroundColor: colors.page }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor="#fff"
          />
        }
      >
        {/* ზედა ბლოკი ძებნით */}
        <View style={[styles.hero, { backgroundColor: colors.hero }]}>
          <View style={styles.brandRow}>
            <View style={[styles.logo, { backgroundColor: colors.brand }]}>
              <Ionicons name="home" size={18} color="#fff" />
            </View>
            <Text style={styles.brand}>Property</Text>
          </View>
          <Text style={styles.heroTitle}>
            {tr('იპოვე შენი')} <Text style={{ color: '#7DD3FC' }}>{tr('ახალი სახლი')}</Text>
          </Text>
          <View style={styles.deals}>
            {DEALS.map((d) => (
              <Pressable key={d} onPress={() => setDeal(d)} style={[styles.dealTab, deal === d && { backgroundColor: '#fff' }]}>
                <Text style={{ color: deal === d ? colors.brand : '#fff', fontWeight: '700' }}>
                  {d === 'daily' ? tr('დღიურად') : meta?.dealTypes[d] ?? ''}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={[styles.searchBox, { backgroundColor: colors.surface }]}>
            <Ionicons name="search" size={20} color={colors.muted} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder={tr('ძებნა: ქუჩა, უბანი, სიტყვა...')}
              placeholderTextColor={colors.muted}
              style={{ flex: 1, color: colors.ink, fontSize: 15, paddingVertical: 14 }}
              returnKeyType="search"
              onSubmitEditing={() => search()}
            />
            <Pressable onPress={() => search()} style={[styles.searchBtn, { backgroundColor: colors.brand }]}>
              <Ionicons name="arrow-forward" size={20} color="#fff" />
            </Pressable>
          </View>
        </View>

        <View style={{ padding: 16, gap: 22 }}>
          {/* კატეგორიები */}
          <View style={{ gap: 12 }}>
            <SectionTitle title={tr('რას ეძებ?')} />
            <View style={styles.grid}>
              {CATEGORIES.map((c) => (
                <Pressable
                  key={c.type}
                  onPress={() => search({ propertyType: c.type })}
                  style={[styles.category, { backgroundColor: colors.surface, borderColor: colors.line }]}
                >
                  <View style={[styles.catIcon, { backgroundColor: colors.brandSoft }]}>
                    <Ionicons name={c.icon} size={22} color={colors.brandText} />
                  </View>
                  <Text style={{ color: colors.ink, fontWeight: '600', fontSize: 13, textAlign: 'center' }}>{tr(c.label)}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {loading ? (
            <View style={{ height: 200 }}>
              <Loader />
            </View>
          ) : (
            <>
              {featured.length > 0 && (
                <View style={{ gap: 12 }}>
                  <SectionTitle title="SUPER VIP" action={tr('ყველას ნახვა')} onAction={() => router.push('/search')} />
                  <FlatList
                    horizontal
                    data={featured}
                    extraData={currency + lang}
                    keyExtractor={(p) => p.id}
                    renderItem={({ item }) => <PropertyCard property={item} compact />}
                    ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
                    showsHorizontalScrollIndicator={false}
                  />
                </View>
              )}
              <View style={{ gap: 12 }}>
                <SectionTitle title={tr('ბოლოს დამატებული')} action={tr('ყველას ნახვა')} onAction={() => router.push('/search')} />
                {latest.map((p) => (
                  <PropertyCard key={p.id} property={p} />
                ))}
                {latest.length === 0 && (
                  <Text style={{ color: colors.muted, textAlign: 'center' }}>{tr('სერვერთან დაკავშირება ვერ მოხერხდა')}</Text>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  hero: { padding: 20, paddingTop: 12, gap: 14, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#fff', fontSize: 20, fontWeight: '800' },
  heroTitle: { color: '#fff', fontSize: 28, fontWeight: '800', lineHeight: 36 },
  deals: { flexDirection: 'row', gap: 8 },
  dealTab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.12)' },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingLeft: 14, paddingRight: 6 },
  searchBtn: { width: 42, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  category: { width: '31%', flexGrow: 1, borderWidth: 1, borderRadius: 14, padding: 12, alignItems: 'center', gap: 8 },
  catIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
