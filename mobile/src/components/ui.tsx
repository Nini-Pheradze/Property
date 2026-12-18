/** საერთო UI ელემენტები: ღილაკი, ველი, ჩიპი, ბარათი, არჩევის სია... */
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '@/context/AppContext';
import type { VipLevel } from '@/lib/types';
import { tr } from '@/i18n/core';

type IconName = keyof typeof Ionicons.glyphMap;

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  small,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'ghost' | 'danger';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const { colors } = useApp();
  const bg =
    variant === 'primary' ? colors.brand : variant === 'danger' ? colors.dangerSoft : variant === 'outline' ? colors.surface : 'transparent';
  const fg = variant === 'primary' ? '#fff' : variant === 'danger' ? colors.danger : variant === 'ghost' ? colors.brandText : colors.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        variant === 'outline' && { borderWidth: 1, borderColor: colors.line },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={small ? 16 : 18} color={fg} />}
          <Text style={[styles.buttonText, small && { fontSize: 13 }, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({ label, children }: { label?: string; children: ReactNode }) {
  const { colors } = useApp();
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={[styles.label, { color: colors.ink }]}>{label}</Text> : null}
      {children}
    </View>
  );
}

export function Input({ icon, style, ...props }: TextInputProps & { icon?: IconName }) {
  const { colors } = useApp();
  return (
    <View style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      {icon && <Ionicons name={icon} size={18} color={colors.muted} />}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[{ flex: 1, color: colors.ink, fontSize: 15, paddingVertical: 12 }, style]}
        {...props}
      />
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  const { colors } = useApp();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { borderColor: active ? colors.brand : colors.line, backgroundColor: active ? colors.brandSoft : colors.surface },
      ]}
    >
      <Text style={{ color: active ? colors.brandText : colors.ink, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useApp();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }, style]}>{children}</View>;
}

export function Loader() {
  const { colors } = useApp();
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.brand} />
    </View>
  );
}

export function Empty({ icon, title, text, children }: { icon: IconName; title: string; text?: string; children?: ReactNode }) {
  const { colors } = useApp();
  return (
    <View style={[styles.center, { gap: 10, paddingVertical: 48 }]}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.brandSoft }]}>
        <Ionicons name={icon} size={30} color={colors.brandText} />
      </View>
      <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '700', textAlign: 'center' }}>{title}</Text>
      {text ? <Text style={{ color: colors.muted, textAlign: 'center', maxWidth: 300 }}>{text}</Text> : null}
      {children}
    </View>
  );
}

export function VipBadge({ level }: { level: VipLevel }) {
  const { colors } = useApp();
  if (level === 'none') return null;
  const map = {
    vip: { bg: colors.vip, label: 'VIP' },
    vip_plus: { bg: colors.vipPlus, label: 'VIP+' },
    super_vip: { bg: colors.superVip, label: 'S-VIP' },
  } as const;
  const v = map[level];
  return (
    <View style={[styles.badge, { backgroundColor: v.bg }]}>
      <Text style={{ color: '#fff', fontSize: 11, fontWeight: '800' }}>{v.label}</Text>
    </View>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warning' | 'success'; children: ReactNode }) {
  const { colors } = useApp();
  const t = {
    info: [colors.brandSoft, colors.brandText],
    warning: [colors.warningSoft, colors.warning],
    success: [colors.successSoft, colors.success],
  }[tone];
  return (
    <View style={[styles.notice, { backgroundColor: t[0] }]}>
      {typeof children === 'string' ? <Text style={{ color: t[1], lineHeight: 20 }}>{children}</Text> : children}
    </View>
  );
}

/** ღილაკების ჯგუფი ერთი მნიშვნელობის ასარჩევად (მაგ. ₾ / $) */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const { colors } = useApp();
  return (
    <View style={[styles.segmented, { backgroundColor: colors.soft, borderColor: colors.line }]}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[styles.segment, active && { backgroundColor: colors.surface }]}
          >
            <Text style={{ color: active ? colors.brandText : colors.muted, fontWeight: '700' }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** ჩამოსაშლელი სია: დაჭერისას ქვემოდან ამოდის არჩევანი */
export function Select({
  value,
  options,
  onChange,
  placeholder,
  allowEmpty,
}: {
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
  placeholder: string;
  allowEmpty?: boolean;
}) {
  const { colors } = useApp();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const list = allowEmpty ? [{ value: '', label: placeholder }, ...options] : options;
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <Text style={{ flex: 1, paddingVertical: 12, fontSize: 15, color: current ? colors.ink : colors.muted }} numberOfLines={1}>
          {current?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 12 }]}>
          <Text style={[styles.sheetTitle, { color: colors.ink }]}>{placeholder}</Text>
          <FlatList
            data={list}
            keyExtractor={(o) => o.value || '_empty'}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                style={[styles.option, { borderColor: colors.line }]}
              >
                <Text style={{ color: item.value === value ? colors.brandText : colors.ink, fontSize: 16, flex: 1 }}>
                  {item.label}
                </Text>
                {item.value === value && <Ionicons name="checkmark" size={20} color={colors.brandText} />}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { colors } = useApp();
  return (
    <View style={styles.sectionTitle}>
      <Text style={{ color: colors.ink, fontSize: 19, fontWeight: '800' }}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction}>
          <Text style={{ color: colors.brandText, fontWeight: '600' }}>{action} →</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export const sharedStyles = StyleSheet.create({
  screenPad: { padding: 16, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 18,
    minHeight: 48,
  },
  buttonSmall: { minHeight: 38, paddingHorizontal: 12, borderRadius: 10 },
  buttonText: { fontSize: 15, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '600' },
  input: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  badge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  notice: { borderRadius: 12, padding: 12 },
  segmented: { flexDirection: 'row', borderRadius: 999, borderWidth: 1, padding: 3 },
  segment: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { maxHeight: '70%', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 16 },
  sheetTitle: { fontSize: 17, fontWeight: '800', paddingHorizontal: 20, paddingBottom: 8 },
  option: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, borderBottomWidth: StyleSheet.hairlineWidth },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});

/** tr-ის გამოყენების გარეშე ფაილს ექსპორტი არ სჭირდება, მაგრამ placeholder-ებში ხშირად გვჭირდება */
export { tr };
