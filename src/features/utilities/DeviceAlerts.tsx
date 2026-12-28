import { useState } from 'react';
import { View, Linking, Switch, Alert } from 'react-native';
import { Action, AppText, styles as s } from '../../components/common';
import { useColors } from '../../theme/Appearance';
import { localStorageEnabled } from '../../store';
import {
  setAlerts,
  testAlert,
  useDeviceStatus,
} from '../../services/deviceAlerts';

export function DeviceAlerts() {
  const c = useColors();
  const { enabled, mode, busy, count } = useDeviceStatus();
  const [testing, setTesting] = useState(false);
  if (!localStorageEnabled) return null;
  const blocked = mode === 'blocked';
  return (
    <View
      style={{
        gap: 8,
        borderTopWidth: 1,
        borderColor: c.line,
        paddingTop: 12,
        marginTop: 6,
      }}
    >
      <View style={[s.row, { gap: 8 }]}>
        <AppText style={s.flex} variant="strong">
          Thông báo thiết bị
        </AppText>
        <Switch
          accessibilityLabel="Thông báo thiết bị"
          disabled={busy}
          value={enabled}
          onValueChange={(value) => {
            setTesting(false);
            setAlerts(value);
          }}
          trackColor={{ false: c.line, true: c.positive }}
          thumbColor={c.onAction}
        />
      </View>
      <AppText variant="detail" color={c.sub}>
        Nhắc giao dịch định kỳ lúc 9 giờ sáng (giờ Việt Nam) và báo khi dùng
        80%, 90% hoặc 100% ngân sách. Không hiện tên hay số tiền.
      </AppText>
      {blocked && (
        <AppText color={c.amber}>
          Thiết bị đang chặn thông báo. Hãy cho phép trong cài đặt.
        </AppText>
      )}
      {mode === 'error' && (
        <AppText color={c.negative}>
          Chưa thể cập nhật thông báo. Hãy thử lại.
        </AppText>
      )}
      {mode === 'on' && (
        <AppText variant="caption" color={c.positive}>
          {count
            ? 'Đã đặt ' + count + ' lời nhắc sắp tới.'
            : 'Chưa có lời nhắc sắp tới.'}
        </AppText>
      )}
      {mode !== 'off' && (
        <Action
          disabled={busy}
          style={[
            s.center,
            { backgroundColor: c.tint, borderRadius: 12, minHeight: 44 },
          ]}
          onPress={() => {
            if (blocked)
              void Linking.openSettings().catch(() =>
                Alert.alert('Không mở được cài đặt'),
              );
            else if (mode === 'error') setAlerts(enabled);
            else {
              testAlert();
              setTesting(true);
            }
          }}
        >
          <AppText variant="value" color={c.link}>
            {busy
              ? 'Đang cập nhật…'
              : blocked
                ? 'Mở cài đặt'
                : mode === 'error'
                  ? 'Thử lại'
                  : testing
                    ? 'Gửi lại sau 10 giây'
                    : 'Gửi thử sau 10 giây'}
          </AppText>
        </Action>
      )}
    </View>
  );
}
