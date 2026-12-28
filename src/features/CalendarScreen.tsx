import { SegmentedControl } from '../components/SegmentedControl';
import { SearchIcon } from '../components/SearchIcon';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../navigation';
import { CategoryChoices } from '../components/CategoryChoices';
import { Details } from './transactions/Details';
import { useState } from 'react';
import { View } from 'react-native';
import {
  Action,
  AppText,
  AppCard,
  Page,
  styles as s,
} from '../components/common';
import { Sheet } from '../components/Sheet';
import { SwipeTransaction } from './transactions/SwipeTransaction';
import { CalendarGrid } from '../components/CalendarGrid';
import { calendarWeeks } from '../services/calendar';
import { money, summarize, type Entry } from '../services/ledger';
import { cycleFor, dateLabel, shortDate } from '../services/cycle';
import { useColors } from '../theme/Appearance';
import { useDashboard } from './dashboard/useDashboard';
import { actions, useAppDispatch } from '../store';
import { PeriodControls } from './dashboard/Controls';

const filters = ['all', 'expense', 'income'];
export function CalendarScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'Calendar'>) {
  const c = useColors();
  const { period, hidden, entries, today, offset } = useDashboard();
  const dispatch = useAppDispatch();
  const [changing, reclassify] = useState<Entry | null>(null);
  const [selected, set] = useState<Entry | null>(null);
  const [monthly, mode] = useState(false);
  const [compact, collapse] = useState(false);
  const [date, pick] = useState('');
  const [filter, choose] = useState('all');
  const range = monthly ? cycleFor(today, 1, offset) : period;
  const totals = summarize(entries, range, 0);
  const weeks = calendarWeeks(range, totals.rows);
  const active = date >= range.start && date < range.next ? date : undefined;
  const focusWeek = Math.max(
    0,
    weeks.findIndex((w) => w.some((d) => d?.date === (active || today))),
  );
  const rows = totals.rows.filter(
    (e) =>
      (!active || e.date === active) && (filter === 'all' || e.type === filter),
  );
  return (
    <Page>
      <View style={s.row}>
        <AppText style={s.flex} variant="title">
          Lịch thu chi
        </AppText>
        <Action
          accessibilityLabel="Tìm giao dịch"
          style={[s.center, { width: 44, height: 44 }]}
          onPress={() => navigation.navigate('Search')}
        >
          <SearchIcon />
        </Action>
        <Action
          style={{ paddingVertical: 10 }}
          onPress={() => dispatch(actions.togglePrivacy())}
        >
          <AppText color={c.link}>{hidden ? 'Hiện tiền' : 'Ẩn tiền'}</AppText>
        </Action>
      </View>
      <AppCard style={{ paddingHorizontal: 10 }}>
        <SegmentedControl
          inset
          labels={['Kỳ lương', 'Tháng dương lịch']}
          index={Number(monthly)}
          change={(i) => {
            mode(!!i);
            pick('');
          }}
        />
        <PeriodControls monthly={monthly} />
        <View
          style={[
            s.row,
            {
              backgroundColor: c.sky,
              borderRadius: 12,
              paddingVertical: 10,
              marginBottom: 6,
            },
          ]}
        >
          {['Thu nhập', 'Chi tiêu', 'Chênh lệch'].map((label, i) => (
            <View style={[s.flex, s.center]} key={label}>
              <AppText variant="caption" color={c.sub}>
                {label}
              </AppText>
              <AppText
                variant="link"
                adjustsFontSizeToFit
                numberOfLines={1}
                color={[c.positive, c.ink, c.link][i]}
              >
                {money([totals.income, totals.spent, totals.net][i], hidden)}
              </AppText>
            </View>
          ))}
        </View>
        <CalendarGrid
          weeks={weeks}
          focusWeek={focusWeek}
          compact={compact}
          today={today}
          selected={active}
          hidden={hidden}
          select={(d) => pick(d === active ? '' : d)}
        />
        <Action
          style={[s.center, { minHeight: 38 }]}
          accessibilityState={{ expanded: !compact }}
          onPress={() => collapse(!compact)}
        >
          <AppText variant="link" color={c.link}>
            {compact ? 'Xem cả kỳ  ⌄' : 'Thu gọn theo tuần  ⌃'}
          </AppText>
        </Action>
      </AppCard>
      <View style={s.row}>
        <AppText variant="section" style={s.flex}>
          {active ? 'Ngày ' + shortDate(active) : 'Giao dịch'}
        </AppText>
        {active && (
          <Action hitSlop={6} onPress={() => pick('')}>
            <AppText variant="link" color={c.link}>
              Bỏ chọn
            </AppText>
          </Action>
        )}
      </View>
      <SegmentedControl
        labels={['Tất cả', 'Chi tiêu', 'Thu nhập']}
        index={filters.indexOf(filter)}
        change={(i) => choose(filters[i])}
      />
      {!rows.length && <AppText>Chưa có giao dịch.</AppText>}
      {Array.from(new Set(rows.map((e) => e.date))).map((date) => (
        <AppCard key={date}>
          <AppText variant="value" color={c.link}>
            {dateLabel(date)}
          </AppText>
          {rows
            .filter((e) => e.date === date)
            .map((e) => (
              <SwipeTransaction
                key={e.id}
                entry={e}
                hidden={hidden}
                changeCategory={() => reclassify(e)}
                onPress={() => set(e)}
              />
            ))}
        </AppCard>
      ))}
      {changing && (
        <Sheet title="Đổi danh mục" close={() => reclassify(null)}>
          <CategoryChoices entry={changing} close={() => reclassify(null)} />
        </Sheet>
      )}
      {selected && (
        <Sheet title={selected.title} close={() => set(null)}>
          <Details entry={selected} hidden={hidden} close={() => set(null)} />
        </Sheet>
      )}
    </Page>
  );
}
