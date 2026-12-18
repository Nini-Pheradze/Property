import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useApp } from '@/context/AppContext';
import PropertyCard from '@/components/PropertyCard';
import { Button, Empty, Loader } from '@/components/ui';
import { api } from '@/lib/api';
import type { Paginated, Property } from '@/lib/types';
import { tr } from '@/i18n/core';

export default function FavoritesScreen() {
  const { colors, user, favorites, currency, lang } = useApp();
  const [items, setItems] = useState<Property[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api<Paginated<Property>>('/favorites', { query: { limit: 50 } });
      setItems(res.items);
    } catch {
      setItems([]);
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  // ჩანართზე გადასვლისას განახლდეს
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <Empty icon="heart-outline" title={tr('რჩეულებში დასამატებლად შედი სისტემაში')}>
          <Button title={tr('შესვლა')} onPress={() => router.push('/login')} />
        </Empty>
      </View>
    );
  }
  if (!items) return <Loader />;

  // წაშლილი რჩეული მაშინვე ქრება სიიდან
  const visible = items.filter((p) => favorites.has(p.id));

  return (
    <FlatList
      style={{ backgroundColor: colors.page }}
      data={visible}
      extraData={currency + lang}
      keyExtractor={(p) => p.id}
      contentContainerStyle={{ padding: 16, gap: 14, flexGrow: 1 }}
      renderItem={({ item }) => <PropertyCard property={item} />}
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
        <Empty icon="heart-outline" title={tr('რჩეულები ცარიელია')} text={tr('მოწონებულ განცხადებებს გულის ღილაკით შეინახავ და აქ ნახავ')}>
          <Button title={tr('განცხადებების ნახვა')} variant="outline" onPress={() => router.push('/search')} />
        </Empty>
      }
    />
  );
}
