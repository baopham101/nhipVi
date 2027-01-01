import { NativeAdCard } from '../../components/Advertising';
import { SecurityControl } from '../security/Security';
import {
  ReminderControl,
  DataControls,
  PremiumCard,
} from '../settings/SharedControls';

import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppCard,
  AppText,
  OceanCard,
  Page,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { CategoryChoices } from '../../components/CategoryChoices';
import { TransactionItem } from '../../components/TransactionItem';
import { actions, useAppDispatch, useSession } from '../../store';
import { cycleFor, shortDate, dateLabel } from '../../services/cycle';
import { summarize, type Entry } from '../../services/ledger';
import { useColors } from '../../theme/Appearance';
import { UtilityIcon, type SymbolName } from './UtilityIcon';

interface Shortcut {
  name: SymbolName;
  title: string;
  run?: () => void;
}
interface GridProps {
  heading: string;
  items: Shortcut[];
}
function UtilityGrid({ heading, items }: GridProps) {
  const c = useColors();
  const { width, fontScale } = useWindowDimensions();
  const column = Math.min(width, 620) / fontScale < 345 ? '33.333%' : '25%';
  return (
    <AppCard style={{ paddingHorizontal: 6, gap: 14, paddingVertical: 16 }}>
      <AppText variant="section" style={{ paddingHorizontal: 10 }}>
        {heading}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 16 }}>
        {items.map(({ name, title, run }) => {
          const content = (
            <>
              <UtilityIcon name={name} muted={!run} />
              <AppText
                variant="caption"
                color={run ? c.ink : c.sub}
                style={{ textAlign: 'center' }}
              >
                {title.replace(/ (\S+) (\S+)$/, ' $1\u00a0$2')}
              </AppText>
            </>
          );
          const style = {
            width: column,
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 2,
          } as const;
          return run ? (
            <Action
              key={name}
              accessibilityLabel={title}
              onPress={run}
              style={style}
            >
              {content}
            </Action>
          ) : (
            <View key={name} style={style}>
              {content}
            </View>
          );
        })}
      </View>
    </AppCard>
  );
}
function ClassifySheet({ close }: { close: () => void }) {
  const c = useColors();
  const { today, day, entries, hidden } = useSession((state) => state);
  const [entry, choose] = useState<Entry | null>(null);
  const period = cycleFor(today, day);
  const rows = summarize(entries, period, 0).rows.filter(
    (e) => e.type !== 'transfer',
  );
  return (
    <Sheet
      title={entry ? 'Đổi danh mục' : 'Phân loại giao dịch'}
      close={entry ? () => choose(null) : close}
    >
      {entry ? (
        <CategoryChoices entry={entry} close={() => choose(null)} />
      ) : (
        <>
          <AppText variant="value">
            Kỳ lương này · {shortDate(period.start)} – {dateLabel(period.end)}
          </AppText>
          <AppText variant="detail" color={c.sub}>
            {rows.length
              ? 'Chọn khoản thu hoặc chi để đổi danh mục.'
              : 'Chưa có khoản thu hoặc chi trong kỳ này.'}
          </AppText>
          {rows.map((e) => (
            <TransactionItem
              key={e.id}
              entry={e}
              hidden={hidden}
              onPress={() => choose(e)}
            />
          ))}
        </>
      )}
    </Sheet>
  );
}
export function UtilitiesScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'Utilities'>) {
  const c = useColors();
  const [panel, set] = useState<'classify' | null>(null);
  const close = () => set(null);
  const { today, day, hidden, goals } = useSession((state) => state);
  const period = cycleFor(today, day);
  const dispatch = useAppDispatch();
  const cycle = () => navigation.navigate('CycleSettings');
  const report = () => navigation.navigate('Reports');
  const items: Shortcut[] = [
    {
      name: 'add',
      title: 'Nhập giao dịch',
      run: () => navigation.navigate('Add', { transfer: false }),
    },
    {
      name: 'calendar',
      title: 'Lịch',
      run: () => navigation.navigate('Calendar'),
    },
    {
      name: 'repeat',
      title: 'Giao dịch định kỳ',
      run: () => navigation.navigate('Recurring', { id: undefined }),
    },
    {
      name: 'classify',
      title: 'Phân loại giao dịch',
      run: () => set('classify'),
    },
    {
      name: 'wallets',
      title: 'Quản lý ví',
      run: () => navigation.navigate('Wallets'),
    },
    {
      name: 'transfer',
      title: 'Chuyển giữa ví',
      run: () => navigation.navigate('Add', { transfer: true }),
    },
    {
      name: 'budget',
      title: 'Ngân sách chi tiêu',
      run: () => navigation.navigate('Budgets'),
    },
    {
      name: 'categories',
      title: 'Quản lý danh mục',
      run: () => navigation.navigate('Categories'),
    },
    { name: 'trend', title: 'Biến động thu chi', run: report },
    { name: 'report', title: 'Báo cáo thống kê', run: report },
    { name: 'cycle', title: 'Cài đặt chu kỳ', run: cycle },
    {
      name: 'privacy',
      title: hidden ? 'Hiện số tiền' : 'Ẩn số tiền',
      run: () => dispatch(actions.togglePrivacy()),
    },
  ];
  return (
    <Page>
      <View style={s.row}>
        <AppText variant="title" style={s.flex}>
          Tiện ích
        </AppText>
        <Action
          accessibilityLabel="Cài đặt ứng dụng"
          onPress={() => navigation.navigate('Settings')}
          style={[s.row, { gap: 6, minHeight: 44 }]}
        >
          <UtilityIcon
            name="settings"
            style={{
              width: 38,
              height: 38,
              borderRadius: 14,
              backgroundColor: c.card,
            }}
          />
          <AppText variant="value" color={c.link}>
            Cài đặt
          </AppText>
        </Action>
      </View>
      <PremiumCard />
      <Action onPress={cycle} accessibilityLabel="Cài đặt kỳ lương">
        <OceanCard style={{ minHeight: 128, gap: 5, justifyContent: 'center' }}>
          <AppText variant="value" color={c.onAction}>
            Kỳ lương tháng {period.month}
          </AppText>
          <AppText variant="section" color={c.onAction}>
            {shortDate(period.start)} – {dateLabel(period.end)}
          </AppText>
          <AppText variant="link" color={c.seaFoam}>
            Đổi ngày bắt đầu ›
          </AppText>
        </OceanCard>
      </Action>
      <AppCard>
        <Action
          style={[s.row, { gap: 12 }]}
          onPress={() => navigation.navigate('Goals')}
        >
          <UtilityIcon name="goal" />
          <View style={s.flex}>
            <AppText variant="strong">Mục tiêu tiết kiệm</AppText>
            <AppText variant="detail" color={c.sub}>
              {goals.length
                ? goals.length + ' mục tiêu · Xem tiến độ'
                : 'Lên kế hoạch theo kỳ lương'}
            </AppText>
          </View>
          <AppText color={c.link} variant="title">
            ›
          </AppText>
        </Action>
      </AppCard>
      <SecurityControl />
      <ReminderControl />
      <UtilityGrid heading="Quản lý tài chính" items={items} />
      <DataControls />
      <NativeAdCard />

      {panel === 'classify' && <ClassifySheet close={close} />}
    </Page>
  );
}
