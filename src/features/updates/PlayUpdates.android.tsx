import { useEffect, useSyncExternalStore } from 'react';
import { Alert, AppState, Linking, View } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import storage from 'expo-sqlite/kv-store';
import { expo } from '../../../app.json';
import { Action, AppCard, AppText, styles as s } from '../../components/common';
import { createUpdateCheck } from '../../services/playUpdates';
import { useColors } from '../../theme/Appearance';

const play = requireOptionalNativeModule<{ check(): Promise<number> }>(
  'NhipViPlayUpdates',
);
const key = 'nhipvi.dismissed-play-version';
const updates = createUpdateCheck(
  async () => play?.check() ?? 0,
  expo.android.versionCode,
  {
    read: () => Number(storage.getItemSync(key)),
    write: (version) => storage.setItemSync(key, String(version)),
  },
);
const storeUrl =
  'https://play.google.com/store/apps/details?id=' + expo.android.package;
async function openPlay() {
  try {
    await Linking.openURL('market://details?id=' + expo.android.package);
  } catch {
    try {
      await Linking.openURL(storeUrl);
    } catch {
      Alert.alert(
        'Không mở được Google Play',
        'Hãy mở CH Play và tìm Nhịp Ví để cập nhật.',
      );
    }
  }
}
function useUpdates() {
  return useSyncExternalStore(
    updates.subscribe,
    updates.snapshot,
    updates.snapshot,
  );
}

export function UpdateBanner() {
  const c = useColors();
  const state = useUpdates();
  useEffect(() => {
    if (!play) return;
    void updates.check();
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'active') void updates.check();
    });
    return () => sub.remove();
  }, []);
  if (!play || state.status !== 'available' || state.hidden) return null;
  return (
    <AppCard style={{ backgroundColor: c.tint, gap: 4 }}>
      <AppText variant="strong" color={c.link}>
        Nhịp Ví có bản cập nhật mới
      </AppText>
      <AppText variant="detail" color={c.sub}>
        Bản mới đã sẵn sàng trên Google Play.
      </AppText>
      <View style={[s.row, { gap: 12 }]}>
        <Action
          onPress={openPlay}
          style={[
            s.center,
            {
              minHeight: 44,
              borderRadius: 12,
              paddingHorizontal: 16,
              backgroundColor: c.action,
            },
          ]}
        >
          <AppText variant="value" color={c.onAction}>
            Cập nhật
          </AppText>
        </Action>
        <Action
          onPress={updates.dismiss}
          style={[s.center, { minHeight: 44, paddingHorizontal: 8 }]}
        >
          <AppText variant="value" color={c.link}>
            Để sau
          </AppText>
        </Action>
      </View>
    </AppCard>
  );
}

export function UpdateStatus() {
  const c = useColors();
  const { status } = useUpdates();
  if (!play) return null;
  const labels = {
    idle: 'Google Play',
    checking: 'Đang kiểm tra…',
    current: 'Bạn đang dùng bản mới nhất',
    available: 'Có bản cập nhật mới',
    error: 'Chưa thể kiểm tra trên Google Play',
  };
  return (
    <AppCard style={[s.row, { gap: 8 }]}>
      <View style={s.flex}>
        <AppText variant="value">Phiên bản {expo.version}</AppText>
        <AppText
          variant="caption"
          color={c.sub}
          accessibilityLiveRegion="polite"
        >
          {labels[status]}
        </AppText>
      </View>
      <Action
        disabled={status === 'checking'}
        onPress={status === 'available' ? openPlay : () => updates.check(true)}
        style={[
          s.center,
          {
            paddingHorizontal: 12,
            minHeight: 44,
            borderRadius: 12,
            backgroundColor: c.tint,
          },
        ]}
      >
        <AppText variant="value" color={c.link}>
          {status === 'available' ? 'Cập nhật' : 'Kiểm tra'}
        </AppText>
      </Action>
    </AppCard>
  );
}
