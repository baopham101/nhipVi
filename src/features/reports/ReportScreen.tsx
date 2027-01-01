import { NativeAdCard } from '../../components/Advertising';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  Action,
  AppCard,
  AppText,
  Icon,
  OceanCard,
  Page,
  Progress,
  SectionTitle,
  styles as s,
} from '../../components/common';
import { CategoryIcon } from '../../components/CategoryIcon';
import { Sheet } from '../../components/Sheet';
import { TransactionItem } from '../../components/TransactionItem';
import { lookup, shareLabel } from '../../services/categories';
import {
  money,
  summarize,
  type Category,
  type Entry,
} from '../../services/ledger';
import { cycleFor } from '../../services/cycle';
import { breakdown, reportWindow } from '../../services/reports';
import { actions, useAppDispatch, useSession } from '../../store';
import { useColors } from '../../theme/Appearance';
import { PeriodControls } from '../dashboard/Controls';
import { Details } from '../transactions/Details';
import { CashFlowChart } from './CashFlowChart';
import { Comparison } from './Comparison';
import { PremiumSheet } from '../premium/PremiumSheet';
import { usePremium } from '../../services/accountState';

interface CategoryProps {
  rows: Entry[];
  hidden: boolean;
}
function CategoryBreakdown({ rows, hidden }: CategoryProps) {
  const c = useColors();
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [category, select] = useState<Category | null>(null);
  const [entry, open] = useState<Entry | null>(null);
  const catalog = useSession((state) => state.catalog);
  const groups = breakdown(rows, type);
  const selected = groups.find((g) => g.category === category);
  return (
    <AppCard style={{ gap: 10 }}>
      <SectionTitle title="Theo danh mục" />
      <View
        style={[
          s.row,
          { backgroundColor: c.canvas, padding: 4, borderRadius: 14 },
        ]}
      >
        {(['expense', 'income'] as const).map((key) => (
          <Action
            key={key}
            accessibilityState={{ selected: type === key }}
            onPress={() => setType(key)}
            style={[
              s.flex,
              s.center,
              { minHeight: 38, borderRadius: 10 },
              type === key && { backgroundColor: c.card },
            ]}
          >
            <AppText
              variant="value"
              color={type === key ? c.actionText : c.sub}
            >
              {key === 'income' ? 'Thu nhập' : 'Chi tiêu'}
            </AppText>
          </Action>
        ))}
      </View>
      {!groups.length && (
        <AppText variant="detail" color={c.sub}>
          Chưa có khoản {type === 'income' ? 'thu' : 'chi'} trong kỳ này.
        </AppText>
      )}
      {groups.map((g) => {
        const name = lookup(catalog, g.category).name;
        return (
          <Action
            key={g.category}
            accessibilityLabel={'Xem giao dịch ' + name}
            onPress={() => select(g.category)}
            style={[s.row, { gap: 10, minHeight: 48 }]}
          >
            <View
              style={[
                s.center,
                {
                  width: 40,
                  height: 40,
                  borderRadius: 13,
                  backgroundColor: c.canvas,
                },
              ]}
            >
              <CategoryIcon category={g.category} />
            </View>
            <View style={[s.flex, { gap: 7 }]}>
              <View
                style={[
                  s.row,
                  { justifyContent: 'space-between', flexWrap: 'wrap' },
                ]}
              >
                <AppText variant="value">{name}</AppText>
                <AppText variant="value">{money(g.total, hidden)}</AppText>
              </View>
              {!hidden && (
                <View style={s.row}>
                  <Progress style={s.flex} fraction={g.fraction} label={name} />
                  <AppText variant="small" color={c.sub}>
                    {shareLabel(g.fraction)}
                  </AppText>
                </View>
              )}
            </View>
            <Icon name="right" />
          </Action>
        );
      })}
      {selected && (
        <Sheet
          title={entry?.title ?? lookup(catalog, selected.category).name}
          close={entry ? () => open(null) : () => select(null)}
        >
          {entry ? (
            <Details
              entry={entry}
              hidden={hidden}
              close={() => {
                open(null);
                select(null);
              }}
            />
          ) : (
            <>
              <AppText variant="value" color={c.actionText}>
                {selected.rows.length} giao dịch ·{' '}
                {money(selected.total, hidden)}
              </AppText>
              {selected.rows.map((row) => (
                <TransactionItem
                  key={row.id}
                  entry={row}
                  hidden={hidden}
                  onPress={() => open(row)}
                />
              ))}
            </>
          )}
        </Sheet>
      )}
    </AppCard>
  );
}

export function ReportScreen() {
  const premium = usePremium();
  const c = useColors();
  const { entries, today, day, offset, hidden } = useSession((state) => state);
  const dispatch = useAppDispatch();
  const [comparing, compare] = useState(false);
  const points = useMemo(
    () => reportWindow(entries, today, day, offset),
    [entries, today, day, offset],
  );
  const totals = useMemo(
    () => summarize(entries, cycleFor(today, day, offset), 0),
    [entries, today, day, offset],
  );
  return (
    <Page>
      <View style={s.row}>
        <AppText variant="title" style={s.flex}>
          Báo cáo và thống kê
        </AppText>
        <Action
          onPress={() => dispatch(actions.togglePrivacy())}
          style={[
            s.center,
            {
              minWidth: 44,
              minHeight: 44,
              borderRadius: 22,
              backgroundColor: c.card,
            },
          ]}
          accessibilityLabel={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'}
        >
          {hidden ? (
            <AppText variant="small" color={c.link}>
              Hiện
            </AppText>
          ) : (
            <Icon name="eye" />
          )}
        </Action>
      </View>
      <AppCard style={{ paddingVertical: 2, paddingHorizontal: 4 }}>
        <PeriodControls />
      </AppCard>
      <OceanCard compact style={{ minHeight: 136, gap: 4, paddingBottom: 0 }}>
        <AppText variant="value" color={c.onAction}>
          Chênh lệch thu chi
        </AppText>
        <AppText
          variant="title"
          color={c.onAction}
          style={{ maxWidth: '70%' }}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {!hidden && totals.net > 0 ? '+' : ''}
          {money(totals.net, hidden)}
        </AppText>
        <View
          style={[
            s.row,
            {
              marginTop: 12,
              gap: 10,
              backgroundColor: c.action,
              marginHorizontal: -18,
              paddingHorizontal: 18,
              paddingVertical: 10,
            },
          ]}
        >
          {[totals.income, totals.spent].map((amount, i) => (
            <View
              key={i}
              style={[
                s.flex,
                {
                  gap: 2,
                  borderLeftWidth: i,
                  borderColor: c.glass,
                  paddingLeft: i * 12,
                },
              ]}
            >
              <View style={s.row}>
                <Icon name={i ? 'out' : 'in'} />
                <AppText variant="small" color={c.onAction}>
                  {i ? 'Chi tiêu' : 'Thu nhập'}
                </AppText>
              </View>
              <AppText
                variant="strong"
                color={c.onAction}
                adjustsFontSizeToFit
                numberOfLines={1}
              >
                {money(amount, hidden)}
              </AppText>
            </View>
          ))}
        </View>
      </OceanCard>
      <CashFlowChart
        points={points}
        selected={offset}
        hidden={hidden}
        choose={(index) => dispatch(actions.changePeriod(index - offset))}
        compare={() => compare(true)}
      />
      <CategoryBreakdown rows={totals.rows} hidden={hidden} />
      <NativeAdCard placement="reports" />
      {comparing &&
        (premium ? (
          <Comparison close={() => compare(false)} />
        ) : (
          <PremiumSheet feature="comparison" close={() => compare(false)} />
        ))}
    </Page>
  );
}
