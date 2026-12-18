import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { router } from 'expo-router';
import { useApp } from '@/context/AppContext';
import { Button, Chip, Empty, Field, Input, Notice, Segmented, Select, sharedStyles } from '@/components/ui';
import { api, errorMessage } from '@/lib/api';
import type { Currency, DealType, Property, PropertyType, User } from '@/lib/types';
import { getLang, tr } from '@/i18n/core';
import ResendButton from '@/components/ResendButton';

const MAX_PHOTOS = 15;

/** ქართული ადგილობითი: "თბილისი" -> "თბილისში", "ძველი ბათუმი" -> "ძველ ბათუმში" */
function locative(place: string) {
  const words = place.split(' ').map((w, i, all) => (i < all.length - 1 && w.endsWith('ი') ? w.slice(0, -1) : w));
  const last = words[words.length - 1];
  words[words.length - 1] = (last.endsWith('ი') ? last.slice(0, -1) : last) + 'ში';
  return words.join(' ');
}

interface Form {
  dealType: DealType;
  propertyType: PropertyType;
  city: string;
  district: string;
  street: string;
  area: string;
  rooms: string;
  floor: string;
  totalFloors: string;
  price: string;
  currency: Currency;
  title: string;
  description: string;
  amenities: string[];
  images: string[];
  contactName: string;
  contactPhone: string;
}

export default function AddScreen() {
  const { colors, user, meta, setUser } = useApp();
  const [form, setForm] = useState<Form>(() => ({
    dealType: 'sale',
    propertyType: 'apartment',
    city: '',
    district: '',
    street: '',
    area: '',
    rooms: '',
    floor: '',
    totalFloors: '',
    price: '',
    currency: 'USD',
    title: '',
    description: '',
    amenities: [],
    images: [],
    contactName: user?.name ?? '',
    contactPhone: user?.phone ?? '',
  }));
  const [uploading, setUploading] = useState(false);
  // მომხმარებელი მოგვიანებით ჩაიტვირთა - საკონტაქტო ველები ავტომატურად შევავსოთ
  const [prefilledFor, setPrefilledFor] = useState(user?.id ?? null);
  if (user && prefilledFor !== user.id) {
    setPrefilledFor(user.id);
    setForm((f) => ({ ...f, contactName: f.contactName || user.name, contactPhone: f.contactPhone || user.phone || '' }));
  }
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  // ---------- წვდომის შემოწმება ----------
  if (!user) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <Empty icon="add-circle-outline" title={tr('განცხადების დამატება')} text={tr('შექმენი ანგარიში და დაამატე განცხადება')}>
          <Button title={tr('შესვლა')} onPress={() => router.push('/login')} />
          <Button title={tr('რეგისტრაცია')} variant="ghost" onPress={() => router.push('/register')} />
        </Empty>
      </View>
    );
  }
  if (!user.emailVerified) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <Empty
          icon="mail-unread-outline"
          title={tr('ჯერ დაადასტურე ელ-ფოსტა')}
          text={tr('განცხადების დასამატებლად გადადი ბმულზე, რომელიც გამოგიგზავნეთ მისამართზე {0}', user.email)}
        >
          <ResendButton />
        </Empty>
      </View>
    );
  }
  if (user.accountType === 'buyer') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.page }}>
        <Empty icon="key-outline" title={tr('გინდა ქონების გაყიდვა ან გაქირავება?')} text={tr('პროფილში შეცვალე ანგარიშის ტიპი „მესაკუთრე“ ან „აგენტი“.')}>
          <Button
            title={tr('ანგარიშის ტიპი: მესაკუთრე')}
            onPress={async () => {
              try {
                const res = await api<{ user: User }>('/auth/me', { method: 'PATCH', body: { accountType: 'owner' } });
                setUser(res.user);
              } catch (err) {
                Alert.alert(errorMessage(err));
              }
            }}
          />
        </Empty>
      </View>
    );
  }

  // ---------- ფოტოები ----------
  const pickPhotos = async () => {
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) return Alert.alert(tr('ფოტოებზე წვდომა არ არის დაშვებული'));
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - form.images.length,
      quality: 0.7,
    });
    if (result.canceled || !result.assets.length) return;

    const data = new FormData();
    for (const [i, asset] of result.assets.entries()) {
      const type = asset.mimeType ?? 'image/jpeg';
      const name = asset.fileName ?? `photo-${i}.${type.split('/')[1] ?? 'jpg'}`;
      if (Platform.OS === 'web') {
        // ბრაუზერში ფაილი Blob-ად უნდა გადაიქცეს
        const blob = await (await fetch(asset.uri)).blob();
        data.append('images', blob, name);
      } else {
        // React Native-ში ფაილი ასე ემატება FormData-ს
        data.append('images', { uri: asset.uri, name, type } as unknown as Blob);
      }
    }
    setUploading(true);
    try {
      const res = await api<{ urls: string[] }>('/uploads', { method: 'POST', body: data });
      setForm((f) => ({ ...f, images: [...f.images, ...res.urls].slice(0, MAX_PHOTOS) }));
    } catch (err) {
      Alert.alert(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  // ---------- გაგზავნა ----------
  // "იყიდება 3 ოთახიანი ბინა ვაკეში" / "For sale 3-room apartment in Vake"
  const autoTitle = () => {
    if (!meta) return;
    const place = form.district || form.city;
    const en = getLang() === 'en';
    const parts = [
      meta.dealTypes[form.dealType],
      form.rooms ? (en ? `${form.rooms}-room` : `${form.rooms} ოთახიანი`) : '',
      meta.propertyTypes[form.propertyType].toLowerCase(),
      place ? (en ? `in ${tr(place)}` : locative(place)) : '',
    ];
    set('title', parts.filter(Boolean).join(' '));
  };

  const submit = async () => {
    if (!form.city || form.street.trim().length < 2) return Alert.alert(tr('მიუთითე ქალაქი და მისამართი'));
    if (!Number(form.area)) return Alert.alert(tr('მიუთითე ფართი'));
    if (!Number(form.price)) return Alert.alert(tr('მიუთითე ფასი'));
    if (form.title.trim().length < 5) return Alert.alert(tr('სათაური მინიმუმ 5 სიმბოლო'));

    const num = (v: string) => (v ? Number(v) : null);
    setSaving(true);
    try {
      const { property } = await api<{ property: Property }>('/properties', {
        method: 'POST',
        body: {
          ...form,
          district: form.district || null,
          area: Number(form.area),
          price: Number(form.price),
          rooms: num(form.rooms),
          floor: num(form.floor),
          totalFloors: num(form.totalFloors),
        },
      });

      if (property.listingStatus === 'pending_payment') {
        // გადახდა Stripe-ის გვერდზე (ბრაუზერში)
        const { url } = await api<{ url: string }>(`/payments/listing/${property.id}`, { method: 'POST' });
        await WebBrowser.openBrowserAsync(url);
        router.replace('/my-listings');
      } else {
        Alert.alert(tr('განცხადება დაემატა!'));
        router.replace(`/property/${property.id}`);
      }
    } catch (err) {
      Alert.alert(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const districts = form.city ? (meta?.cities[form.city] ?? []) : [];
  const fee = meta?.payments.enabled ? meta.payments.listingFee : 0;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.page }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[sharedStyles.screenPad, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
        <Field label={tr('გარიგების ტიპი')}>
          <View style={sharedStyles.wrap}>
            {meta &&
              (Object.entries(meta.dealTypes) as [DealType, string][]).map(([k, v]) => (
                <Chip key={k} label={v} active={form.dealType === k} onPress={() => set('dealType', k)} />
              ))}
          </View>
        </Field>
        <Field label={tr('ქონების ტიპი')}>
          <View style={sharedStyles.wrap}>
            {meta &&
              (Object.entries(meta.propertyTypes) as [PropertyType, string][]).map(([k, v]) => (
                <Chip key={k} label={v} active={form.propertyType === k} onPress={() => set('propertyType', k)} />
              ))}
          </View>
        </Field>

        <Field label={tr('ქალაქი *')}>
          <Select
            value={form.city}
            onChange={(city) => setForm((f) => ({ ...f, city, district: '' }))}
            placeholder={tr('აირჩიე ქალაქი')}
            options={meta ? Object.keys(meta.cities).map((c) => ({ value: c, label: tr(c) })) : []}
          />
        </Field>
        {districts.length > 0 && (
          <Field label={tr('უბანი')}>
            <Select
              value={form.district}
              onChange={(district) => set('district', district)}
              placeholder={tr('აირჩიე უბანი')}
              allowEmpty
              options={districts.map((d) => ({ value: d, label: tr(d) }))}
            />
          </Field>
        )}
        <Field label={tr('მისამართი *')}>
          <Input value={form.street} onChangeText={(v) => set('street', v)} placeholder={tr('მაგ. ჭავჭავაძის გამზ. 45')} />
        </Field>

        <View style={sharedStyles.row}>
          <View style={{ flex: 1 }}>
            <Field label={tr('ფართი *')}>
              <Input value={form.area} onChangeText={(v) => set('area', v.replace(/[^\d.]/g, ''))} placeholder={tr('მ²')} keyboardType="decimal-pad" />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label={tr('ოთახები')}>
              <Input value={form.rooms} onChangeText={(v) => set('rooms', v.replace(/\D/g, ''))} keyboardType="number-pad" />
            </Field>
          </View>
        </View>
        <View style={sharedStyles.row}>
          <View style={{ flex: 1 }}>
            <Field label={tr('სართული')}>
              <Input value={form.floor} onChangeText={(v) => set('floor', v.replace(/[^\d-]/g, ''))} keyboardType="number-pad" />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label={tr('სართულიანობა')}>
              <Input value={form.totalFloors} onChangeText={(v) => set('totalFloors', v.replace(/\D/g, ''))} keyboardType="number-pad" />
            </Field>
          </View>
        </View>

        {meta && (
          <Field label={tr('კეთილმოწყობა')}>
            <View style={sharedStyles.wrap}>
              {Object.entries(meta.amenities).map(([k, v]) => (
                <Chip
                  key={k}
                  label={v}
                  active={form.amenities.includes(k)}
                  onPress={() =>
                    set('amenities', form.amenities.includes(k) ? form.amenities.filter((a) => a !== k) : [...form.amenities, k])
                  }
                />
              ))}
            </View>
          </Field>
        )}

        {/* ფოტოები */}
        <Field label={tr('ფოტოები')}>
          <View style={sharedStyles.wrap}>
            {form.images.map((src, i) => (
              <View key={src} style={styles.thumb}>
                <Image source={{ uri: src }} style={StyleSheet.absoluteFill} contentFit="cover" />
                {i === 0 && (
                  <View style={[styles.mainBadge, { backgroundColor: colors.brand }]}>
                    <Ionicons name="star" size={12} color="#fff" accessibilityLabel={tr('მთავარი ფოტო')} />
                  </View>
                )}
                <Pressable
                  onPress={() => set('images', form.images.filter((x) => x !== src))}
                  style={styles.remove}
                  hitSlop={6}
                >
                  <Ionicons name="close" size={14} color="#fff" />
                </Pressable>
              </View>
            ))}
            {form.images.length < MAX_PHOTOS && (
              <Pressable onPress={pickPhotos} disabled={uploading} style={[styles.thumb, styles.addPhoto, { borderColor: colors.line, backgroundColor: colors.surface }]}>
                <Ionicons name={uploading ? 'hourglass-outline' : 'camera-outline'} size={26} color={colors.brandText} />
                <Text style={{ color: colors.muted, fontSize: 11 }}>
                  {uploading ? tr('იტვირთება...') : `${form.images.length}/${MAX_PHOTOS}`}
                </Text>
              </Pressable>
            )}
          </View>
        </Field>

        <Field label={tr('ფასი *')}>
          <View style={sharedStyles.row}>
            <View style={{ flex: 1 }}>
              <Input value={form.price} onChangeText={(v) => set('price', v.replace(/\D/g, ''))} keyboardType="number-pad" />
            </View>
            <Segmented
              value={form.currency}
              onChange={(c) => set('currency', c)}
              options={[
                { value: 'USD', label: '$' },
                { value: 'GEL', label: '₾' },
              ]}
            />
          </View>
        </Field>

        <Field label={tr('სათაური *')}>
          <Input value={form.title} onChangeText={(v) => set('title', v)} placeholder={tr('მაგ. იყიდება 3 ოთახიანი ბინა ვაკეში')} />
          <Pressable onPress={autoTitle}>
            <Text style={{ color: colors.brandText, fontWeight: '600' }}>✨ {tr('ავტომატურად შევსება')}</Text>
          </Pressable>
        </Field>
        <Field label={tr('აღწერა')}>
          <Input
            value={form.description}
            onChangeText={(v) => set('description', v)}
            placeholder={tr('აღწერე ქონება: ხედი, რემონტი, ინფრასტრუქტურა...')}
            multiline
            style={{ minHeight: 100, textAlignVertical: 'top' }}
          />
        </Field>

        <View style={sharedStyles.row}>
          <View style={{ flex: 1 }}>
            <Field label={tr('საკონტაქტო სახელი *')}>
              <Input value={form.contactName} onChangeText={(v) => set('contactName', v)} />
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label={tr('ტელეფონი *')}>
              <Input value={form.contactPhone} onChangeText={(v) => set('contactPhone', v)} keyboardType="phone-pad" />
            </Field>
          </View>
        </View>

        {fee > 0 && user.role !== 'admin' && (
          <Notice tone="info">{`${tr('განცხადების გამოქვეყნების საფასური:')} ${fee} ₾${tr('. „გამოქვეყნებაზე“ დაჭერის შემდეგ გადახვალ Stripe-ის უსაფრთხო გადახდის გვერდზე.')}`}</Notice>
        )}
        <Button
          title={fee > 0 && user.role !== 'admin' ? tr('გადახდა ({0} ₾) და გამოქვეყნება', fee) : tr('გამოქვეყნება')}
          icon="checkmark"
          loading={saving}
          disabled={uploading}
          onPress={submit}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 96, height: 96, borderRadius: 12, overflow: 'hidden' },
  addPhoto: { borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 4 },
  mainBadge: { position: 'absolute', left: 4, top: 4, borderRadius: 5, paddingHorizontal: 5, paddingVertical: 2 },
  remove: { position: 'absolute', right: 4, top: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
});
