import { usePremium, hasPremium } from '../services/accountState';
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from 'react';
import { Switch, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { isRunningInExpoGo } from 'expo';
import storage from 'expo-sqlite/kv-store';
import { useColors } from '../theme/Appearance';
import { AppText, styles as s } from './common';

const available = !isRunningInExpoGo();
const preference = 'admob-test-opt-in-v1';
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
        <AppText variant="strong">Quảng cáo thử nghiệm</AppText>
        <AppText variant="caption" color={c.sub}>
          Khi bật, Google có thể xử lý địa chỉ IP, mã thiết bị, dữ liệu chẩn
          đoán và tương tác quảng cáo. Ứng dụng không gửi nội dung sổ cho
          Google.
        </AppText>
      </View>
      <Switch
        accessibilityLabel="Quảng cáo thử nghiệm"
        value={active}
        onValueChange={toggle}
        trackColor={{ false: c.line, true: c.positive }}
        thumbColor={c.onAction}
      />
    </View>
  );
}

let initialized: Promise<ComponentType> | undefined;
function prepare() {
  if (!initialized)
    initialized = import('./TestPlacement.native')
      .then(async (module) => {
        if (!enabled()) throw Error('Disabled');
        await module.initialize();
        return module.TestPlacement;
      })
      .catch((error) => {
        initialized = undefined;
        throw error;
      });
  return initialized;
}

export function NativeAdCard() {
  const active = useSyncExternalStore(subscribe, enabled);
  const premium = usePremium();
  const focused = useIsFocused() && !premium;
  const [Placement, setPlacement] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!active || !focused || Placement) return;
    let current = true;
    prepare()
      .then((component) => {
        if (current) setPlacement(() => component);
      })
      .catch(() => {
        /* Keep the ledger usable offline. */
      });
    return () => {
      current = false;
    };
  }, [active, focused, Placement]);
  return active && focused && Placement ? <Placement /> : null;
}
