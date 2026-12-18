import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '@/context/AppContext';
import PropertyCard from '@/components/PropertyCard';
import { Button, Chip, Empty, Field, Input, Loader, Segmented, Select, sharedStyles } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import type { Paginated, Property, SortOption } from '@/lib/types';
import { tr } from '@/i18n/core';

interface Filters {
  q: string;
  dealType: string;
  propertyType: string;
  city: string;
  district: string;
  minPrice: string;
  maxPrice: string;
  rooms: number[];
  sort: SortOption;
}

const EMPTY: Filters = { q: '', dealType: '', propertyType: '', city: '', district: '', minPrice: '', maxPrice: '', rooms: [], sort: 'newest' };

export default function SearchScreen() {
  const params = useLocalSearchParams<{ q?: string; dealType?: string; propertyType?: string; city?: string }>();
  const { colors, meta, currency, setCurrency, lang } = useApp();
  const insets = useSafeAreaInsets();

  // მთავარი გვერდიდან მოსული პარამეტრები
  const fromParams = (): Filters => ({
    ...EMPTY,
    q: params.q ?? '',
    dealType: params.dealType ?? '',
    propertyType: params.propertyType ?? '',
    city: params.city ?? '',
  });
  const paramsKey = [params.q, params.dealType, params.propertyType, params.city].join('|');

  const [filters, setFilters] = useState<Filters>(fromParams);
  const [qInput, setQInput] = useState(params.q ?? '');
  const [seenParams, setSeenParams] = useState(paramsKey);
  // პარამეტრები შეიცვალა (მთავარიდან ახალი ძებნა) - ფილტრებს ვანახლებთ დახატვისას
  if (seenParams !== paramsKey) {
    setSeenParams(paramsKey);
    setFilters(fromParams());
    setQInput(params.q ?? '');
  }

  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [showFilters, setShowFilters] = useState(false);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{ key: string; items: Property[]; total: number; page: number; pages: number; error: string }>({
    key: '',
    items: [],
    total: 0,
    page: 1,
    pages: 1,
    error: '',
  });
  const [loadingMore, setLoadingMore] = useState(false);

  // ძებნის ტექსტი სერვერს 400 მწ-ის შემდეგ ეგზავნება (ყოველ ასოზე არა)
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => (f.q === qInput ? f : { ...f, q: qInput })), 400);
    return () => clearTimeout(t);
  }, [qInput]);

  const fetchPage = useCallback(
    (page: number) =>
      api<Paginated<Property>>('/properties', { query: { ...filters, rooms: filters.rooms, currency, page, limit: 10 } }),
    [filters, currency],
  );

  // ფილტრების ან ვალუტის შეცვლისას - პირველი გვერდი თავიდან
  const queryKey = JSON.stringify([filters, currency, retry]);
  useEffect(() => {
    let cancelled = false;
    fetchPage(1)
      .then((res) => !cancelled && setResult({ key: queryKey, ...res, error: '' }))
      .catch(
        (err) => !cancelled && setResult({ key: queryKey, items: [], total: 0, page: 1, pages: 1, error: errorMessage(err) }),
      );
    return () => {
      cancelled = true;
    };
  }, [fetchPage, queryKey]);

  const loading = result.key !== queryKey;
  const { items, total, page, pages, error } = result;

  const loadMore = async () => {
    if (loading || loadingMore || page >= pages) return;
    setLoadingMore(true);
    try {
      const res = await fetchPage(page + 1);
      setResult((r) => (r.key === queryKey ? { ...r, items: [...r.items, ...res.items], page: res.page, pages: res.pages } : r));
    } catch {
      /* შემდეგ გადახვევაზე თავიდან სცდის */
    } finally {
      setLoadingMore(false);
    }
  };

  const openFilters = () => {
    setDraft(filters);
    setShowFilters(true);
  };

  const activeCount = [filters.dealType, filters.propertyType, filters.city, filters.minPrice, filters.maxPrice].filter(Boolean).length + (filters.rooms.length ? 1 : 0);
  const districts = draft.city ? (meta?.cities[draft.city] ?? []) : [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      {/* ძებნის ზოლი */}
      <View style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <View style={{ flex: 1 }}>
          <Input
            icon="search"
            value={qInput}
            onChangeText={setQInput}
            placeholder={tr('ძებნა: ქუჩა, უბანი, სიტყვა...')}
            returnKeyType="search"
          />
        </View>
        <Pressable onPress={openFilters} style={[styles.filterBtn, { borderColor: colors.line, backgroundColor: colors.surface }]}>
          <Ionicons name="options-outline" size={22} color={colors.ink} />
          {activeCount > 0 && (
            <View style={[styles.dot, { backgroundColor: colors.brand }]}>
              <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{activeCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <View style={[sharedStyles.row, { justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 }]}>
        <Text style={{ color: colors.muted }}>{loading ? '' : tr('ნაპოვნია {0} განცხადება', total)}</Text>
        <Segmented
          value={currency}
          onChange={setCurrency}
          options={[
            { value: 'GEL', label: '₾' },
            { value: 'USD', label: '$' },
          ]}
        />
      </View>

      {loading ? (
        <Loader />
      ) : error ? (
        <Empty icon="cloud-offline-outline" title={error}>
          <Button title={tr('თავიდან ცდა')} variant="outline" onPress={() => setRetry((n) => n + 1)} />
        </Empty>
      ) : (
        <FlatList
          data={items}
          extraData={currency + lang}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 14 }}
          renderItem={({ item }) => <PropertyCard property={item} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={loadingMore ? <ActivityIndicator color={colors.brand} style={{ margin: 16 }} /> : undefined}
          ListEmptyComponent={
            <Empty icon="search-outline" title={tr('განცხადება ვერ მოიძებნა')} text={tr('სცადე ფილტრების შეცვლა ან გასუფთავება')}>
              <Button title={tr('ფილტრების გასუფთავება')} variant="outline" onPress={() => {
                setQInput('');
                setFilters(EMPTY);
              }} />
            </Empty>
          }
        />
      )}

      {/* ფილტრები */}
      <Modal visible={showFilters} animationType="slide" onRequestClose={() => setShowFilters(false)}>
        <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: insets.top }}>
          <View style={[styles.modalHeader, { borderColor: colors.line, backgroundColor: colors.surface }]}>
            <Pressable onPress={() => setShowFilters(false)} hitSlop={10}>
              <Ionicons name="close" size={26} color={colors.ink} />
            </Pressable>
            <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '800' }}>{tr('ფილტრი')}</Text>
            <Pressable onPress={() => setDraft({ ...EMPTY, q: draft.q })} hitSlop={10}>
              <Text style={{ color: colors.brandText, fontWeight: '600' }}>{tr('გასუფთავება')}</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={sharedStyles.screenPad}>
            <Field label={tr('გარიგების ტიპი')}>
              <View style={sharedStyles.wrap}>
                <Chip label={tr('ყველა')} active={!draft.dealType} onPress={() => setDraft({ ...draft, dealType: '' })} />
                {meta &&
                  Object.entries(meta.dealTypes).map(([k, v]) => (
                    <Chip key={k} label={v} active={draft.dealType === k} onPress={() => setDraft({ ...draft, dealType: k })} />
                  ))}
              </View>
            </Field>
            <Field label={tr('ქონების ტიპი')}>
              <Select
                value={draft.propertyType}
                onChange={(propertyType) => setDraft({ ...draft, propertyType })}
                placeholder={tr('ყველა')}
                allowEmpty
                options={meta ? Object.entries(meta.propertyTypes).map(([value, label]) => ({ value, label })) : []}
              />
            </Field>
            <Field label={tr('ქალაქი')}>
              <Select
                value={draft.city}
                onChange={(city) => setDraft({ ...draft, city, district: '' })}
                placeholder={tr('ყველა')}
                allowEmpty
                options={meta ? Object.keys(meta.cities).map((c) => ({ value: c, label: tr(c) })) : []}
              />
            </Field>
            {districts.length > 0 && (
              <Field label={tr('უბანი')}>
                <Select
                  value={draft.district}
                  onChange={(district) => setDraft({ ...draft, district })}
                  placeholder={tr('ყველა')}
                  allowEmpty
                  options={districts.map((d) => ({ value: d, label: tr(d) }))}
                />
              </Field>
            )}
            <Field label={tr('ფასი ({0})', currency === 'USD' ? '$' : '₾')}>
              <View style={sharedStyles.row}>
                <View style={{ flex: 1 }}>
                  <Input
                    value={draft.minPrice}
                    onChangeText={(minPrice) => setDraft({ ...draft, minPrice: minPrice.replace(/\D/g, '') })}
                    placeholder={tr('დან')}
                    keyboardType="number-pad"
                  />
                </View>
                <Text style={{ color: colors.muted }}>—</Text>
                <View style={{ flex: 1 }}>
                  <Input
                    value={draft.maxPrice}
                    onChangeText={(maxPrice) => setDraft({ ...draft, maxPrice: maxPrice.replace(/\D/g, '') })}
                    placeholder={tr('მდე')}
                    keyboardType="number-pad"
                  />
                </View>
              </View>
            </Field>
            <Field label={tr('ოთახები')}>
              <View style={sharedStyles.wrap}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <Chip
                    key={n}
                    label={n === 5 ? '5+' : String(n)}
                    active={draft.rooms.includes(n)}
                    onPress={() =>
                      setDraft({
                        ...draft,
                        rooms: draft.rooms.includes(n) ? draft.rooms.filter((r) => r !== n) : [...draft.rooms, n],
                      })
                    }
                  />
                ))}
              </View>
            </Field>
            <Field label={tr('დალაგება')}>
              <Select
                value={draft.sort}
                onChange={(sort) => setDraft({ ...draft, sort: sort as SortOption })}
                placeholder={tr('დალაგება')}
                options={meta ? Object.entries(meta.sortOptions).map(([value, label]) => ({ value, label })) : []}
              />
            </Field>
          </ScrollView>
          <View style={[styles.modalFooter, { borderColor: colors.line, backgroundColor: colors.surface, paddingBottom: insets.bottom + 12 }]}>
            <Button
              title={tr('ძებნა')}
              icon="search"
              onPress={() => {
                setFilters(draft);
                setShowFilters(false);
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 10, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  filterBtn: { width: 50, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 6, right: 6, minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalFooter: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
});
