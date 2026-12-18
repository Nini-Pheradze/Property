import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { formatPrice, placeLabel, priceSuffix, timeAgo } from '@/lib/format';
import type { Property } from '@/lib/types';
import { tr } from '@/i18n/core';
import { VipBadge } from './ui';
import FavoriteButton from './FavoriteButton';

export default function PropertyCard({ property: p, compact }: { property: Property; compact?: boolean }) {
  const { colors, currency, meta } = useApp();
  return (
    <Pressable
      onPress={() => router.push(`/property/${p.id}`)}
      style={({ pressed }) => [
        styles.card,
        compact && { width: 260 },
        { backgroundColor: colors.surface, borderColor: colors.line, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.soft }]}>
        {p.images[0] ? (
          <Image source={{ uri: p.images[0] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
        ) : (
          <Ionicons name="home-outline" size={36} color={colors.muted} />
        )}
        <View style={styles.badges}>
          <VipBadge level={p.vipLevel} />
          <View style={[styles.deal, { backgroundColor: colors.surface }]}>
            <Text style={{ color: colors.ink, fontSize: 11, fontWeight: '700' }}>{meta?.dealTypes[p.dealType] ?? ''}</Text>
          </View>
        </View>
        <View style={styles.fav}>
          <FavoriteButton propertyId={p.id} />
        </View>
      </View>
      <View style={styles.body}>
        <Text style={[styles.price, { color: colors.ink }]}>
          {formatPrice(p, currency)}
          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '500' }}>{priceSuffix(p.dealType)}</Text>
        </Text>
        <Text style={{ color: colors.ink, fontWeight: '600' }} numberOfLines={1}>
          {p.title}
        </Text>
        <View style={styles.row}>
          <Ionicons name="location-outline" size={14} color={colors.muted} />
          <Text style={{ color: colors.muted, fontSize: 13, flex: 1 }} numberOfLines={1}>
            {placeLabel(p)}
          </Text>
        </View>
        <View style={[styles.row, { gap: 14 }]}>
          <Text style={[styles.meta, { color: colors.muted }]}>{tr('{0} მ²', p.area)}</Text>
          {p.rooms ? <Text style={[styles.meta, { color: colors.muted }]}>{p.rooms} {tr('ოთ.')}</Text> : null}
          {p.floor ? (
            <Text style={[styles.meta, { color: colors.muted }]}>
              {p.floor}
              {p.totalFloors ? `/${p.totalFloors}` : ''} {tr('სართ.')}
            </Text>
          ) : null}
          <Text style={[styles.meta, { color: colors.muted, marginLeft: 'auto' }]}>{timeAgo(p.bumpedAt || p.createdAt)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  imageWrap: { height: 180, alignItems: 'center', justifyContent: 'center' },
  badges: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 6 },
  deal: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  fav: { position: 'absolute', top: 8, right: 8 },
  body: { padding: 12, gap: 5 },
  price: { fontSize: 18, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { fontSize: 12 },
});
