import { KeyboardArea } from '../../components/KeyboardForm';
import { colors, darkColors, type Palette } from '../../theme';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { SearchIcon } from '../../components/SearchIcon';
import Svg, { Path } from 'react-native-svg';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppCard,
  AppText,
  Icon,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { dateLabel } from '../../services/cycle';
import {
  defaultFilters,
  periods,
  searchTransactions,
} from '../../services/search';
import { types } from '../../services/transactions';
import { money, type Entry } from '../../services/ledger';
import { useColors } from '../../theme/Appearance';
import { typography } from '../../theme';
import { useSession } from '../../store';
import { Details } from '../transactions/Details';
import { SwipeTransaction } from '../transactions/SwipeTransaction';
import { FiltersSheet } from './FiltersSheet';

export function SearchScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'Search'>) {
  const c = useColors();
  const styles = c.dark ? darkStyles : lightStyles;
  const state = useSession((s) => s);
  const { day, today, hidden, accounts, catalog } = state;
  const [query, setQuery] = useState('');
  const [filters, apply] = useState(() => defaultFilters(today, day));
  const [editing, edit] = useState(false);
  const [selected, select] = useState<Entry | null>(null);
  const result = useMemo(
    () => searchTransactions(state, query, filters),
    [state, query, filters],
  );
  const summary = [
    filters.period === 'custom'
      ? dateLabel(filters.start) + ' – ' + dateLabel(filters.end)
      : periods[filters.period],
    accounts.find((w) => w.id === filters.wallet)?.name,
    catalog.find((v) => v.id === filters.category)?.name,
    filters.min ? 'Từ ' + money(filters.min, hidden) : null,
    filters.max ? 'Đến ' + money(filters.max, hidden) : null,
    filters.attached ? 'Có ảnh' : null,
  ]
    .filter(Boolean)
    .join(' · ');
  function reset() {
    setQuery('');
    apply(defaultFilters(today, day));
  }
  return (
    <SafeAreaView
      edges={['bottom']}
      style={[s.flex, { backgroundColor: c.canvas }]}
    >
      <KeyboardArea style={[s.flex, styles.wrap]}>
        <View style={s.row}>
          <Action
            accessibilityLabel="Quay lại"
            style={[styles.back, s.center]}
            onPress={() => navigation.goBack()}
          >
            <Icon name="right" style={{ transform: [{ rotate: '180deg' }] }} />
          </Action>
          <AppText variant="section" style={[s.flex, { marginLeft: 6 }]}>
            Tìm giao dịch
          </AppText>
          <Action hitSlop={8} onPress={reset}>
            <AppText variant="link" color={c.link}>
              Xóa lọc
            </AppText>
          </Action>
        </View>
        <View style={[s.row, { gap: 8 }]}>
          <View style={[s.row, s.flex, styles.search]}>
            <SearchIcon />
            <TextInput
              accessibilityLabel="Tìm giao dịch"
              style={[
                s.flex,
                typography.label,
                { color: c.ink, minHeight: 48 },
              ]}
              placeholder="Tên, danh mục, ví…"
              placeholderTextColor={c.sub}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              autoCorrect={false}
            />
            {!!query && (
              <Action
                accessibilityLabel="Xóa từ khóa"
                hitSlop={8}
                onPress={() => setQuery('')}
              >
                <AppText variant="title" color={c.sub}>
                  ×
                </AppText>
              </Action>
            )}
          </View>
          <Action
            style={[s.row, s.center, styles.filters]}
            onPress={() => edit(true)}
          >
            <Svg
              viewBox="0 0 24 24"
              width={18}
              height={18}
              fill="none"
              stroke={c.onAction}
              strokeWidth={2}
              strokeLinejoin="round"
            >
              <Path d="M3 4H21L14 12V19L10 21V12Z" />
            </Svg>
            <AppText variant="value" color={c.onAction}>
              Bộ lọc
            </AppText>
          </Action>
        </View>
        <View style={s.row}>
          {(['all', 'expense', 'income', 'transfer'] as const).map((type) => (
            <Action
              key={type}
              accessibilityState={{ selected: type === filters.type }}
              style={[
                s.center,
                s.flex,
                styles.tab,
                filters.type === type && { backgroundColor: c.tint },
              ]}
              onPress={() =>
                apply({
                  ...filters,
                  type,
                  category:
                    type === 'all' || type === filters.type
                      ? filters.category
                      : undefined,
                })
              }
            >
              <AppText
                variant="small"
                color={type === filters.type ? c.actionText : c.sub}
              >
                {type === 'all' ? 'Tất cả' : types[type]}
              </AppText>
            </Action>
          ))}
        </View>
        <FlatList
          key={JSON.stringify([query, filters])}
          keyboardShouldPersistTaps="handled"
          data={result.rows}
          keyExtractor={(e) => e.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListHeaderComponent={
            <View style={{ gap: 10, paddingBottom: 8 }}>
              <AppText variant="detail" color={c.sub}>
                {summary}
              </AppText>
              <AppCard style={{ gap: 8 }}>
                <AppText variant="strong" accessibilityLiveRegion="polite">
                  {result.rows.length} giao dịch
                </AppText>
                {filters.type === 'transfer' ? (
                  <AppText variant="detail" color={c.sub}>
                    Chuyển giữa ví không tính vào thu chi.
                  </AppText>
                ) : (
                  <View style={s.row}>
                    {[result.income, result.spent, result.net].map((v, i) => (
                      <View style={s.flex} key={i}>
                        <AppText variant="caption" color={c.sub}>
                          {['Thu nhập', 'Chi tiêu', 'Chênh lệch'][i]}
                        </AppText>
                        <AppText
                          variant="small"
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          color={[c.positive, c.ink, c.actionText][i]}
                        >
                          {money(v, hidden)}
                        </AppText>
                      </View>
                    ))}
                  </View>
                )}
              </AppCard>
            </View>
          }
          ListEmptyComponent={
            <View style={[s.center, { gap: 10, paddingTop: 32 }]}>
              <SearchIcon />
              <AppText variant="strong">Không có giao dịch phù hợp</AppText>
              <Action onPress={reset} hitSlop={8}>
                <AppText variant="link" color={c.link}>
                  Xem tất cả giao dịch
                </AppText>
              </Action>
            </View>
          }
          renderItem={({ item, index }) => (
            <View>
              {result.rows[index - 1]?.date !== item.date && (
                <AppText
                  style={{ marginVertical: 10 }}
                  variant="value"
                  color={c.link}
                >
                  {dateLabel(item.date)}
                </AppText>
              )}
              <AppCard
                style={{
                  marginBottom: 5,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                }}
              >
                <SwipeTransaction
                  entry={item}
                  hidden={hidden}
                  onPress={() => select(item)}
                />
              </AppCard>
            </View>
          )}
        />
      </KeyboardArea>
      {editing && (
        <FiltersSheet
          initial={filters}
          close={() => edit(false)}
          apply={(value) => {
            apply(value);
            edit(false);
          }}
        />
      )}
      {selected && (
        <Sheet title={selected.title} close={() => select(null)}>
          <Details
            entry={selected}
            hidden={hidden}
            close={() => select(null)}
          />
        </Sheet>
      )}
    </SafeAreaView>
  );
}
const makeStyles = (c: Palette) =>
  StyleSheet.create({
    wrap: {
      width: '100%',
      maxWidth: 620,
      alignSelf: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingTop: 8,
    },
    back: { height: 40, width: 40, borderRadius: 20, backgroundColor: c.card },
    search: {
      backgroundColor: c.card,
      paddingHorizontal: 12,
      borderRadius: 14,
      gap: 8,
    },
    filters: {
      minHeight: 48,
      paddingHorizontal: 12,
      backgroundColor: c.action,
      borderRadius: 14,
    },
    tab: { minHeight: 40, borderRadius: 12, backgroundColor: c.card },
  });

const lightStyles = makeStyles(colors);
const darkStyles = makeStyles(darkColors);
