import { Alert, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { errorMessage } from '@/lib/api';
import { tr } from '@/i18n/core';

export default function FavoriteButton({ propertyId, size = 20 }: { propertyId: string; size?: number }) {
  const { user, favorites, toggleFavorite, colors } = useApp();
  const active = favorites.has(propertyId);

  const onPress = async () => {
    if (!user) {
      Alert.alert(tr('რჩეულებში დასამატებლად შედი სისტემაში'), '', [
        { text: tr('გაუქმება'), style: 'cancel' },
        { text: tr('შესვლა'), onPress: () => router.push('/login') },
      ]);
      return;
    }
    try {
      await toggleFavorite(propertyId);
    } catch (err) {
      Alert.alert(errorMessage(err));
    }
  };

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={[styles.button, { backgroundColor: colors.surface }]}
      accessibilityLabel={active ? tr('რჩეულებიდან წაშლა') : tr('რჩეულებში დამატება')}
    >
      <Ionicons name={active ? 'heart' : 'heart-outline'} size={size} color={active ? '#E11D48' : colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
