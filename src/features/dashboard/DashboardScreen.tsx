import { NativeAdCard } from '../../components/Advertising';
import { UpdateBanner } from '../updates/PlayUpdates';
import { SwipeTransaction } from '../transactions/SwipeTransaction';
import { lookup } from '../../services/categories';
import { Details } from '../transactions/Details';
import { useState } from 'react';
import { View } from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../../navigation';
import { useAppDispatch, actions, storageLabel } from '../../store';
import {
  Page,
  Action,
  AppText,
  AppCard,
  Icon,
  SectionTitle,
  styles as s,
} from '../../components/common';
import { TransactionItem } from '../../components/TransactionItem';
import { Sheet } from '../../components/Sheet';
import { sortedSchedules, needsReminder } from '../../services/recurring';
import { type Category, type Entry } from '../../services/ledger';
import { useColors } from '../../theme/Appearance';
import { PeriodCard, BudgetCard, AllocationCard } from './OverviewCards';
import { PeriodControls } from './Controls';
import { useDashboard } from './useDashboard';

type Panel = 'period' | Entry | Category;
export function DashboardScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'Dashboard'>) {
  const c = useColors();
  const data = useDashboard(),
    dispatch = useAppDispatch();
  const { hidden, today, totals, period, demo } = data;
  const [panel, open] = useState<Panel | null>(null);
  const close = () => open(null);
  const settings = () => {
    close();
    navigation.navigate('CycleSettings');
  };
  const [y, m, d] = today.split('-').map(Number);
  const weekday = new Date(today).getUTCDay();
  const hour = demo ? 9 : (new Date().getUTCHours() + 7) % 24;
  const active = sortedSchedules(data.schedules);
  const upcoming = active.find(
    (s) => s.template.date >= period.start && s.template.date < period.next,
  )?.template;
  const alerts = active.filter(
    (s) => data.remindersEnabled && needsReminder(s, today),
  );
  return (
    <Page>
      <View style={[s.row, { minHeight: 48, gap: 6 }]}>
        <View style={s.flex}>
          <AppText variant="title">
            Chào buổi {hour < 12 ? 'sáng' : hour < 18 ? 'chiều' : 'tối'}
          </AppText>
          <AppText variant="caption" color={c.sub}>
            {
              [
                'Chủ nhật',
                'Thứ Hai',
                'Thứ Ba',
                'Thứ Tư',
                'Thứ Năm',
                'Thứ Sáu',
                'Thứ Bảy',
              ][weekday]
            }
            , {d} tháng {m}, {y}
          </AppText>
        </View>
        {(['eye', 'settings'] as const).map((name) => (
          <Action
            key={name}
            accessibilityLabel={
              name === 'settings'
                ? 'Cài đặt ứng dụng'
                : hidden
                  ? 'Hiện số tiền'
                  : 'Ẩn số tiền'
            }
            hitSlop={2}
            style={[
              s.center,
              {
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: c.card,
              },
            ]}
            onPress={() =>
              name === 'eye'
                ? dispatch(actions.togglePrivacy())
                : navigation.navigate('Settings')
            }
          >
            <Icon name={name} />
            {name === 'eye' && hidden && (
              <View
                style={{
                  position: 'absolute',
                  width: 24,
                  height: 2,
                  backgroundColor: c.ink,
                  transform: [{ rotate: '45deg' }],
                }}
              />
            )}
          </Action>
        ))}
      </View>
      <UpdateBanner />
      <PeriodCard data={data} onPress={() => open('period')} />
      {!!alerts.length && (
        <Action
          style={[
            s.row,
            { backgroundColor: c.mint, borderRadius: 15, padding: 14 },
          ]}
          onPress={() =>
            navigation.navigate('Recurring', { id: alerts[0].template.id })
          }
        >
          <Icon name="calendar" />
          <AppText variant="value" style={s.flex} color={c.positive}>
            Nhắc hạn · {alerts[0].template.title}
            {alerts.length > 1
              ? ' và ' + (alerts.length - 1) + ' khoản khác'
              : ''}
          </AppText>
          <Icon name="right" />
        </Action>
      )}
      <BudgetCard data={data} onPress={() => navigation.navigate('Budgets')} />
      <NativeAdCard placement="dashboard" />
      <AllocationCard
        data={data}
        onPress={() => navigation.navigate('Reports')}
        select={open}
      />
      <AppCard style={{ paddingVertical: 14, gap: 9 }}>
        <SectionTitle
          title="Sắp đến hạn"
          link="Định kỳ"
          onPress={() => navigation.navigate('Recurring', { id: undefined })}
        />
        {upcoming ? (
          <TransactionItem
            entry={upcoming}
            hidden={hidden}
            dueFrom={today}
            onPress={() =>
              navigation.navigate('Recurring', { id: upcoming.id })
            }
          />
        ) : (
          <AppText variant="detail" color={c.sub}>
            Không có khoản sắp đến hạn trong kỳ.
          </AppText>
        )}
      </AppCard>
      <AppCard style={{ paddingVertical: 14, gap: 10 }}>
        <SectionTitle
          title="Giao dịch gần đây"
          link="Xem lịch"
          onPress={() => navigation.navigate('Calendar')}
        />
        {totals.rows.slice(0, 3).map((entry, i) => (
          <View key={entry.id}>
            {i > 0 && (
              <View
                style={{ height: 1, backgroundColor: c.line, marginBottom: 10 }}
              />
            )}
            <SwipeTransaction
              entry={entry}
              hidden={hidden}
              onPress={() => open(entry)}
            />
          </View>
        ))}
        {!totals.rows.length && (
          <AppText variant="detail">Chưa có giao dịch trong kỳ.</AppText>
        )}
      </AppCard>
      <AppText variant="caption" color={c.sub} style={{ textAlign: 'center' }}>
        {demo ? 'Dữ liệu mẫu · ' : ''}
        {storageLabel}
      </AppText>
      {panel !== null && (
        <Sheet
          close={close}
          title={
            typeof panel === 'object'
              ? panel.title
              : panel === 'period'
                ? 'Chọn kỳ lương'
                : lookup(data.catalog, panel).name
          }
        >
          {panel === 'period' ? (
            <>
              <PeriodControls />
              <Action onPress={() => settings()}>
                <AppText color={c.link}>
                  Đổi ngày bắt đầu · Ngày {data.day}
                </AppText>
              </Action>
            </>
          ) : typeof panel === 'object' ? (
            <Details entry={panel} hidden={hidden} close={close} />
          ) : (
            totals.expenses
              .filter((e) => e.category === panel)
              .map((e) => (
                <TransactionItem
                  key={e.id}
                  entry={e}
                  hidden={hidden}
                  onPress={() => open(e)}
                />
              ))
          )}
        </Sheet>
      )}
    </Page>
  );
}
