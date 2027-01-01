import { AccountCard } from './AccountCard';
import { AdPreference } from '../../components/Advertising';
import { Brand } from '../../components/Brand';
import { PrivacyInfo } from './PrivacyInfo';
import { ThemePicker } from './ThemePicker';
import { useState } from 'react';
import { View, Switch, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppCard,
  AppText,
  Icon,
  OceanCard,
  Page,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { actions, useAppDispatch, useSession, storageLabel } from '../../store';
import { useColors } from '../../theme/Appearance';
import { cycleFor, dateLabel, shortDate } from '../../services/cycle';
import { kinds } from '../../services/wallets';
import { SecurityControl } from '../security/Security';
import { UtilityIcon } from '../utilities/UtilityIcon';
import { DataControls, ReminderControl, PremiumCard } from './SharedControls';
import { UpdateStatus } from '../updates/PlayUpdates';

function DefaultWallet() {
  const c = useColors();
  const [open, set] = useState(false);
  const dispatch = useAppDispatch();
  const accounts = useSession((state) => state.accounts);
  const selected = useSession((state) => state.defaultWalletId);
  const active = accounts.filter((w) => w.active);
  const name = active.find((w) => w.id === selected)?.name;
  const choices = [
    {
      id: '',
      name: 'Tự động',
      detail: 'Ưu tiên tài khoản ngân hàng khi chuyển tiền',
    },
    ...active.map((w) => ({ id: w.id, name: w.name, detail: kinds[w.kind] })),
  ];
  return (
    <>
      <Action
        accessibilityLabel="Ví mặc định"
        accessibilityValue={{ text: name ?? 'Tự động' }}
        style={[s.row, { gap: 12, minHeight: 62 }]}
        onPress={() => set(true)}
      >
        <UtilityIcon name="wallets" />
        <View style={s.flex}>
          <AppText variant="strong">Ví mặc định</AppText>
          <AppText variant="detail" color={c.sub}>
            {name ?? 'Tự động'}
          </AppText>
        </View>
        <Icon name="right" />
      </Action>
      {open && (
        <Sheet title="Ví mặc định" close={() => set(false)}>
          <AppText color={c.sub} variant="detail">
            Áp dụng cho giao dịch và lịch định kỳ mới. Khi nhập từ một ví cụ
            thể, ứng dụng sẽ dùng ví đó.
          </AppText>
          {choices.map((w) => (
            <Action
              key={w.id}
              accessibilityState={{ selected: selected === w.id }}
              style={[
                s.row,
                {
                  minHeight: 52,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: selected === w.id ? c.tint : c.canvas,
                },
              ]}
              onPress={() => {
                if (dispatch(actions.setDefaultWallet(w.id))) set(false);
              }}
            >
              <View style={s.flex}>
                <AppText
                  variant="value"
                  color={selected === w.id ? c.link : c.ink}
                >
                  {w.name}
                </AppText>
                {w.detail !== w.name && (
                  <AppText variant="caption" color={c.sub}>
                    {w.detail}
                  </AppText>
                )}
              </View>
              {selected === w.id && (
                <AppText variant="strong" color={c.primary}>
                  ✓
                </AppText>
              )}
            </Action>
          ))}
        </Sheet>
      )}
    </>
  );
}
export function SettingsScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'Settings'>) {
  const c = useColors();
  const { day, today, hidden, demo } = useSession((state) => state);
  const p = cycleFor(today, day);
  const { width, fontScale } = useWindowDimensions();
  const narrow = width / fontScale < 376;
  const dispatch = useAppDispatch();
  return (
    <SafeAreaView edges={['bottom']} style={s.flex}>
      <Page>
        <View style={s.row}>
          <Action
            style={[s.center, { width: 40, height: 44 }]}
            accessibilityLabel="Quay lại"
            onPress={() => navigation.goBack()}
          >
            <Icon name="right" style={{ transform: [{ rotate: '180deg' }] }} />
          </Action>
          <AppText variant="title" style={s.flex}>
            Cài đặt ứng dụng
          </AppText>
        </View>
        <PremiumCard />
        <UpdateStatus />
        <Action
          accessibilityLabel="Cài đặt chu kỳ"
          onPress={() => navigation.navigate('CycleSettings')}
        >
          <OceanCard
            compact
            style={{ minHeight: 144, justifyContent: 'center', gap: 5 }}
          >
            <View style={{ gap: 5, maxWidth: '60%' }}>
              <AppText variant="value" color={c.onAction}>
                {narrow ? 'Bắt đầu ngày ' : 'Kỳ lương bắt đầu ngày '}
                {day}
              </AppText>
              <AppText variant="section" color={c.onAction}>
                {shortDate(p.start)} –{' '}
                {narrow ? shortDate(p.end) : dateLabel(p.end)}
              </AppText>
              <AppText variant="link" color={c.seaFoam}>
                Đổi ngày nhận lương ›
              </AppText>
            </View>
          </OceanCard>
        </Action>
        <ThemePicker />
        <AppCard>
          <DefaultWallet />
          <View
            style={[
              s.row,
              {
                gap: 12,
                minHeight: 72,
                borderTopWidth: 1,
                borderColor: c.line,
                paddingTop: 8,
              },
            ]}
          >
            <UtilityIcon name="privacy" />
            <View style={s.flex}>
              <AppText variant="strong">Ẩn số tiền</AppText>
              <AppText variant="caption" color={c.sub}>
                Trên các màn hình xem sổ
              </AppText>
            </View>
            <Switch
              accessibilityLabel="Ẩn số tiền"
              value={hidden}
              onValueChange={() => {
                dispatch(actions.togglePrivacy());
              }}
              trackColor={{ false: c.line, true: c.positive }}
              thumbColor={c.onAction}
            />
          </View>
        </AppCard>
        <AccountCard />
        <SecurityControl />
        <ReminderControl />
        <DataControls />
        <AppCard style={{ gap: 8 }}>
          <Brand />
          <AppText variant="strong">
            {demo ? 'Sổ minh họa' : 'Sổ cá nhân'}
          </AppText>
          <AppText variant="detail" color={c.sub}>
            {storageLabel}
          </AppText>
          <AppText variant="detail" color={c.sub}>
            Tiếng Việt · VND · Giờ Việt Nam (UTC+7)
          </AppText>
          <AdPreference />
          <PrivacyInfo />
        </AppCard>
      </Page>
    </SafeAreaView>
  );
}
