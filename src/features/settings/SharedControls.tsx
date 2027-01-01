import { useState } from 'react';
import { View, Switch } from 'react-native';
import { AppText, Action, AppCard, styles as s } from '../../components/common';
import { actions, useAppDispatch, useSession } from '../../store';
import { useColors } from '../../theme/Appearance';
import { UtilityIcon } from '../utilities/UtilityIcon';
import { DeviceAlerts } from '../utilities/DeviceAlerts';
import { DataSheet } from '../utilities/DataSheet';
import { PremiumSheet } from '../premium/PremiumSheet';
import { membership } from '../../services/entitlement';
import { statusLabels } from '../premium/MembershipSheet';
import { usePremium, useAccount } from '../../services/accountState';

export function ReminderControl() {
  const c = useColors();
  const enabled = useSession((state) => state.remindersEnabled);
  const dispatch = useAppDispatch();
  const toggle = () => {
    dispatch(actions.toggleReminders());
  };
  return (
    <AppCard>
      <View style={[s.row, { gap: 10 }]}>
        <Action
          style={[s.row, s.flex, { gap: 10 }]}
          onPress={toggle}
          accessibilityLabel="Nhắc hạn trong ứng dụng"
          accessibilityRole="switch"
          accessibilityState={{ checked: enabled }}
        >
          <UtilityIcon name="bell" />
          <View style={s.flex}>
            <AppText variant="strong">Nhắc hạn</AppText>
            <AppText variant="caption" color={c.sub}>
              {enabled ? 'Đang bật' : 'Đã tắt'} trong ứng dụng
            </AppText>
          </View>
        </Action>
        <Switch
          accessible={false}
          value={enabled}
          onValueChange={toggle}
          trackColor={{ false: c.line, true: c.positive }}
          thumbColor={c.onAction}
        />
      </View>
      <DeviceAlerts />
    </AppCard>
  );
}

export function PremiumCard() {
  const c = useColors();
  const { account, premium } = useAccount();
  const status = membership(account, premium);
  const [visible, show] = useState(false);
  return (
    <>
      <Action onPress={() => show(true)}>
        <AppCard style={[s.row, { gap: 12, backgroundColor: c.foam }]}>
          <View
            style={[
              s.center,
              {
                width: 42,
                height: 42,
                borderRadius: 14,
                backgroundColor: c.card,
              },
            ]}
          >
            <AppText variant="title" color={c.lagoon}>
              ✦
            </AppText>
          </View>
          <View style={s.flex}>
            <AppText variant="strong" color={c.lagoon}>
              Nhịp Ví Premium
            </AppText>
            <AppText variant="caption" color={c.sub}>
              {statusLabels[status]}
              {premium && status !== 'cancelled' ? ' · Quản lý gói' : ''}
            </AppText>
          </View>
          <AppText variant="title" color={c.lagoon}>
            ›
          </AppText>
        </AppCard>
      </Action>
      {visible && <PremiumSheet close={() => show(false)} />}
    </>
  );
}

export function DataControls() {
  const c = useColors();
  const premium = usePremium();
  const [panel, set] = useState<'backup' | 'csv' | null>(null);
  const close = () => set(null);
  return (
    <>
      <AppCard>
        <AppText variant="section">Dữ liệu của bạn</AppText>
        {(['backup', 'csv'] as const).map((key) => (
          <Action
            key={key}
            style={[s.row, { gap: 12, minHeight: 64 }]}
            onPress={() => set(key)}
          >
            <UtilityIcon name={key === 'backup' ? 'backup' : 'export'} />
            <View style={s.flex}>
              <AppText variant="value">
                {key === 'backup' ? 'Sao lưu và khôi phục' : 'Xuất CSV'}
              </AppText>
              <AppText variant="caption" color={c.sub}>
                {key === 'backup'
                  ? 'Toàn bộ sổ và ảnh đính kèm'
                  : premium
                    ? 'Giao dịch theo kỳ hoặc toàn bộ'
                    : 'Premium · Mở bằng Excel'}
              </AppText>
            </View>
            <AppText variant="title" color={c.link}>
              ›
            </AppText>
          </Action>
        ))}
      </AppCard>
      {panel === 'csv' && !premium ? (
        <PremiumSheet feature="csv" close={close} />
      ) : (
        panel && <DataSheet mode={panel} close={close} />
      )}
    </>
  );
}
