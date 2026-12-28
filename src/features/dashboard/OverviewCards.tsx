import { lookup, shareLabel } from '../../services/categories';
import { usageLabel, budgetStatus } from '../../services/budgets';
import { CategoryIcon } from '../../components/CategoryIcon';
import { View } from 'react-native';
import {
  Action,
  AppCard,
  AppText,
  Icon,
  OceanCard,
  Progress,
  SectionTitle,
  styles as s,
} from '../../components/common';
import { DonutChart } from '../../components/DonutChart';
import { dateLabel, shortDate } from '../../services/cycle';
import { money, type Category } from '../../services/ledger';
import { useColors } from '../../theme/Appearance';
import type { DashboardData } from './useDashboard';

interface CardProps {
  data: DashboardData;
  onPress: () => void;
}
const percent = (n: number) => Math.round(n * 100) + '%';
export function PeriodCard({
  data: { period: p, totals: t, hidden, today },
  onPress,
}: CardProps) {
  const c = useColors();
  return (
    <Action onPress={onPress} accessibilityHint="Chọn kỳ lương">
      <OceanCard>
        <View style={[s.row, { height: 23 }]}>
          <AppText variant="value" color={c.onAction}>
            Kỳ lương tháng {p.month}
          </AppText>
          <Icon name="down" />
        </View>
        <AppText variant="caption" color={c.onAction}>
          {shortDate(p.start)} – {dateLabel(p.end)}
        </AppText>
        <AppText variant="detail" color={c.onAction} style={{ marginTop: 11 }}>
          Chênh lệch thu chi
        </AppText>
        <AppText
          variant="hero"
          color={c.onAction}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {!hidden && t.net > 0 ? '+' : ''}
          {money(t.net, hidden)}
        </AppText>
        <View style={[s.row, { gap: 12, marginVertical: 12, minHeight: 46 }]}>
          {(['in', 'out'] as const).map((key, i) => (
            <View
              key={key}
              style={[
                s.flex,
                {
                  gap: 2,
                  borderLeftWidth: i,
                  paddingLeft: i * 12,
                  borderColor: c.glass,
                },
              ]}
            >
              <View style={s.row}>
                <Icon name={key} />
                <AppText variant="small" color={c.onAction}>
                  {i ? 'Chi tiêu' : 'Thu nhập'}
                </AppText>
              </View>
              <AppText
                variant="strong"
                color={c.onAction}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {money(i ? t.spent : t.income, hidden)}
              </AppText>
            </View>
          ))}
        </View>
        <Progress fraction={p.elapsed} inverse label="Thời gian đã qua" />
        <View style={[s.row, { marginTop: 5, minHeight: 18 }]}>
          <AppText style={s.flex} variant="caption" color={c.onAction}>
            {!p.remaining
              ? 'Đã kết thúc'
              : p.start > today
                ? 'Kỳ mới · ' + p.length + ' ngày'
                : 'Còn ' + p.remaining + ' ngày, tính cả hôm nay'}
          </AppText>
          <AppText color={c.onAction} variant="small">
            {percent(p.elapsed)}
          </AppText>
        </View>
      </OceanCard>
    </Action>
  );
}
export function BudgetCard({
  data: { period: p, totals: t, hidden },
  onPress,
}: CardProps) {
  const c = useColors();
  const status =
    t.usage >= 1 ? c.negative : t.usage >= 0.8 ? c.amber : c.positive;
  return (
    <AppCard>
      <SectionTitle
        title="Ngân sách"
        link={t.limit ? 'Xem tất cả' : 'Thiết lập'}
        onPress={onPress}
      />
      {t.limit ? (
        <>
          <View
            style={[
              s.row,
              {
                backgroundColor: c.tint,
                borderRadius: 12,
                paddingHorizontal: 12,
                minHeight: 53,
              },
            ]}
          >
            <AppText variant="link" color={c.link} style={s.flex}>
              Có thể chi mỗi ngày
            </AppText>
            <AppText
              variant="section"
              color={c.link}
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{ maxWidth: '50%' }}
            >
              {money(t.daily, hidden)}
            </AppText>
          </View>
          <View style={s.row}>
            <AppText variant="value" style={s.flex}>
              Đã chi {money(t.spent, hidden)}
            </AppText>
            <AppText variant="value" color={status}>
              {usageLabel(t.usage)}
            </AppText>
          </View>
          <Progress label="Ngân sách đã dùng" fraction={t.usage} />
          <View
            style={[
              s.row,
              {
                minHeight: 18,
                justifyContent: 'space-between',
                flexWrap: 'wrap',
              },
            ]}
          >
            <AppText variant="caption" color={c.sub}>
              {t.balance < 0 ? 'Vượt ' : 'Còn '}
              {money(Math.abs(t.balance), hidden)}
            </AppText>
            <AppText variant="caption" color={c.sub}>
              Hạn mức {money(t.limit, hidden)}
            </AppText>
          </View>
          <View style={[s.row, { gap: 8 }]}>
            <Icon name="trends" />
            <AppText style={s.flex} variant="caption" color={status}>
              {t.usage >= 0.8
                ? budgetStatus(t.spent, t.limit)
                : `Đã dùng ${usageLabel(t.usage)} ngân sách sau ${percent(p.elapsed)} kỳ lương.`}
            </AppText>
          </View>
        </>
      ) : (
        <AppText variant="detail" color={c.sub}>
          Đặt hạn mức để theo dõi chi tiêu mỗi ngày.
        </AppText>
      )}
    </AppCard>
  );
}
interface AllocationProps extends CardProps {
  select: (category: Category) => void;
}
export function AllocationCard({
  data: { totals: t, catalog },
  onPress,
  select,
}: AllocationProps) {
  const c = useColors();
  return (
    <AppCard>
      <SectionTitle title="Phân bổ chi tiêu" onPress={onPress} />
      {t.expenses.length ? (
        <View style={[s.row, { gap: 12, minHeight: 128 }]}>
          <DonutChart
            count={t.expenses.length}
            segments={t.allocation.map((a) => ({
              ...a,
              color: lookup(catalog, a.category).color,
              onPress: () => select(a.category),
            }))}
          />
          <View style={[s.flex, { gap: 2 }]}>
            {t.allocation.map((a) => (
              <Action
                key={a.category}
                style={[s.row, { minHeight: 24, gap: 6 }]}
                onPress={() => select(a.category)}
              >
                <CategoryIcon category={a.category} />
                <AppText style={s.flex} variant="detail">
                  {lookup(catalog, a.category).name}
                </AppText>
                <AppText variant="link">{shareLabel(a.fraction)}</AppText>
              </Action>
            ))}
          </View>
        </View>
      ) : (
        <AppText variant="detail" color={c.sub}>
          Chưa có khoản chi trong kỳ này.
        </AppText>
      )}
    </AppCard>
  );
}
