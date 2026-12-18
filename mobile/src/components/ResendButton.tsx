import { useState } from 'react';
import { Alert } from 'react-native';
import { Button } from './ui';
import { api, errorMessage } from '@/lib/api';
import { translateServerMessage, tr } from '@/i18n/core';

/** ელ-ფოსტის დადასტურების ბმულის თავიდან გაგზავნა */
export default function ResendButton() {
  const [loading, setLoading] = useState(false);
  return (
    <Button
      title={tr('ბმულის თავიდან გაგზავნა')}
      variant="outline"
      loading={loading}
      onPress={async () => {
        setLoading(true);
        try {
          const res = await api<{ message: string }>('/auth/resend-verification', { method: 'POST' });
          Alert.alert(translateServerMessage(res.message));
        } catch (err) {
          Alert.alert(errorMessage(err));
        } finally {
          setLoading(false);
        }
      }}
    />
  );
}

