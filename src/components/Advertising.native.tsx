import { usePremium, hasPremium } from '../services/accountState';
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from 'react';
import Constants from 'expo-constants';
import {
  liveUnits,
  mayRequestAd,
  type AdCardProps,
} from '../services/advertising';
import { Alert, Platform, Pressable, Switch, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { isRunningInExpoGo } from 'expo';
import storage from 'expo-sqlite/kv-store';
import { useColors } from '../theme/Appearance';
import { AppText, styles as s } from './common';

const available = !isRunningInExpoGo();
const units = liveUnits(
  Platform.OS,
  __DEV__,
  Constants.expoConfig?.extra?.androidNativeAds,
);
const appTest = units && Constants.expoConfig?.extra?.adMobTestVersion;
const preference = appTest
  ? 'admob-version-test-' + appTest
  : units
    ? 'admob-live-opt-in-v1'
    : 'admob-test-opt-in-v1';
const title = appTest
  ? 'Thử nghiệm AdMob'
  : units
    ? 'Quảng cáo không cá nhân hóa'
    : 'Quảng cáo thử nghiệm';
let privacyRequired = false;
let consent = !units;
const requiresPrivacy = () => privacyRequired;
const canRequest = () => consent;
function notify() {
  listeners.forEach((listener) => listener());
}
function updateConsent(info: {
  canRequestAds: boolean;
  privacyOptionsRequirementStatus: string;
}) {
  privacyRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
  consent = info.canRequestAds;
  notify();
}
let showing = false;
async function showOptions() {
  if (showing) return;
  showing = true;
  consent = false;
  notify();
  try {
    const sdk = await import('./NativePlacement.native');
    updateConsent(await sdk.privacy());
  } catch {
    Alert.alert(
      'Chưa mở được tùy chọn quảng cáo',
      'Vui lòng kiểm tra kết nối mạng và thử lại.',
    );
  } finally {
    showing = false;
  }
}
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function enabled() {
  return available && !hasPremium() && storage.getItemSync(preference) === '1';
}
function toggle(value: boolean) {
  storage.setItemSync(preference, value ? '1' : '0');
  listeners.forEach((listener) => listener());
}
export function AdPreference() {
  const c = useColors();
  const active = useSyncExternalStore(subscribe, enabled);
  const premium = usePremium();
  const options = useSyncExternalStore(subscribe, requiresPrivacy);
  if (!available || premium) return null;
  return (
    <View
      style={[
        s.row,
        {
          gap: 12,
          paddingVertical: 12,
          borderTopWidth: 1,
          borderColor: c.line,
        },
      ]}
    >
      <View style={[s.flex, { gap: 4 }]}>
        <AppText variant="strong">{title}</AppText>
        <AppText variant="caption" color={c.sub}>
          Khi bật, Google có thể xử lý địa chỉ IP, mã thiết bị, dữ liệu chẩn
          đoán và tương tác quảng cáo. Ứng dụng không gửi nội dung sổ cho
          Google.
        </AppText>
        {!!appTest && active && (
          <>
            <AppText variant="caption" color={c.sub}>
              Xem dưới Ngân sách ở Tổng quan hoặc dưới biểu đồ danh mục ở Báo
              cáo.
            </AppText>
            <Pressable
              accessibilityRole="button"
              style={{ minHeight: 44, justifyContent: 'center' }}
              onPress={async () => {
                try {
                  await prepare();
                  if (enabled())
                    await (await import('./NativePlacement.native')).inspect();
                } catch {
                  Alert.alert(
                    'Chưa mở được Ad Inspector',
                    'Kiểm tra mạng, cài đặt quyền riêng tư và chế độ Test apps cho phiên bản ' +
                      appTest +
                      '.',
                  );
                }
              }}
            >
              <AppText variant="strong" color={c.link}>
                Mở Ad Inspector
              </AppText>
            </Pressable>
          </>
        )}
        {options && (
          <Pressable
            style={{ minHeight: 44, justifyContent: 'center' }}
            accessibilityRole="button"
            onPress={showOptions}
          >
            <AppText variant="strong" color={c.link}>
              Quyền riêng tư quảng cáo
            </AppText>
          </Pressable>
        )}
      </View>
      <Switch
        accessibilityLabel={title}
        value={active}
        onValueChange={toggle}
        trackColor={{ false: c.line, true: c.positive }}
        thumbColor={c.onAction}
      />
    </View>
  );
}

type PlacementComponent = ComponentType<{
  unit?: string;
  diagnostic?: boolean;
}>;
let initialized: Promise<PlacementComponent> | undefined;
function prepare() {
  if (!initialized)
    initialized = import('./NativePlacement.native')
      .then(async (module) => {
        if (!enabled()) throw Error('Disabled');
        if (units) {
          try {
            updateConsent(await module.gather());
          } catch {
            throw Error('UMP');
          }
          if (!consent) throw Error('CONSENT');
          if (!enabled()) throw Error('Disabled');
        }
        await module.initialize();
        return module.NativePlacement;
      })
      .catch((error) => {
        initialized = undefined;
        throw error;
      });
  return initialized;
}

export function NativeAdCard({ placement }: AdCardProps) {
  const active = useSyncExternalStore(subscribe, enabled);
  const premium = usePremium();
  const focused = useIsFocused();
  const allowed = useSyncExternalStore(subscribe, canRequest);
  const c = useColors();
  const [attempt, setAttempt] = useState(0);
  const [issue, setIssue] = useState('');
  const [Placement, setPlacement] = useState<PlacementComponent | null>(null);
  useEffect(() => {
    if (!active || premium || !focused || Placement) return;
    let current = true;
    prepare()
      .then((component) => {
        if (current) setPlacement(() => component);
      })
      .catch((error: unknown) => {
        if (!current || !appTest) return;
        const code = error instanceof Error ? error.message : '';
        setIssue(
          code === 'UMP'
            ? 'Không cập nhật được quyền riêng tư Google (UMP). Kiểm tra mạng và cấu hình Privacy & messaging.'
            : code === 'CONSENT'
              ? 'Google chưa cho phép tải quảng cáo. Kiểm tra quyền riêng tư trong Cài đặt.'
              : 'Không khởi động được SDK quảng cáo.',
        );
      });
    return () => {
      current = false;
    };
  }, [active, premium, focused, Placement, attempt]);
  if (appTest && active && focused && !premium && (!Placement || !allowed)) {
    return (
      <View
        style={{
          backgroundColor: c.card,
          borderRadius: 16,
          padding: 14,
          gap: 6,
        }}
      >
        <AppText variant="strong">Thử nghiệm AdMob</AppText>
        <AppText variant="caption" color={c.sub}>
          {issue ||
            (Placement
              ? 'Google chưa cho phép tải quảng cáo. Kiểm tra quyền riêng tư quảng cáo trong Cài đặt.'
              : 'Đang kiểm tra quyền riêng tư và kết nối AdMob…')}
        </AppText>
        {!!issue && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setIssue('');
              setAttempt((n) => n + 1);
            }}
            style={{ paddingVertical: 12 }}
          >
            <AppText variant="strong" color={c.link}>
              Thử lại
            </AppText>
          </Pressable>
        )}
      </View>
    );
  }
  return mayRequestAd(active, premium, focused, allowed) && Placement ? (
    <Placement unit={units?.[placement]} diagnostic={!!appTest} />
  ) : null;
}
