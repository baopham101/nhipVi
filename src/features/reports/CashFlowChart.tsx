import { useTween } from '../../theme/motion';
import {
  Animated,
  View,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  Action,
  AppCard,
  AppText,
  SectionTitle,
  styles as s,
} from '../../components/common';
import { dateLabel } from '../../services/cycle';
import { money } from '../../services/ledger';
import type { ReportPoint } from '../../services/reports';
import { useColors } from '../../theme/Appearance';

function Bar({ height, color }: { height: number; color: string }) {
  const size = useTween(height, 360, true, 0);
  return (
    <Animated.View
      style={[styles.bar, { height: size, backgroundColor: color }]}
    />
  );
}
interface ChartProps {
  points: ReportPoint[];
  selected: number;
  hidden: boolean;
  choose: (offset: number) => void;
  compare: () => void;
  style?: StyleProp<ViewStyle>;
}
export function CashFlowChart({
  points,
  selected,
  hidden,
  choose,
  compare,
  style,
}: ChartProps) {
  const c = useColors();
  const max = Math.max(1, ...points.flatMap((p) => [p.income, p.spent]));
  return (
    <AppCard style={[{ gap: 10 }, style]}>
      <SectionTitle
        title="Biến động thu chi"
        link={selected <= 0 ? 'So sánh' : undefined}
        onPress={selected <= 0 ? compare : undefined}
      />
      <View style={[s.row, { gap: 14 }]}>
        {['Thu nhập', 'Chi tiêu'].map((title, i) => (
          <View key={title} style={s.row}>
            <View
              style={[styles.dot, { backgroundColor: i ? c.primary : c.teal }]}
            />
            <AppText variant="caption" color={c.sub}>
              {title}
            </AppText>
          </View>
        ))}
      </View>
      {hidden ? (
        <AppText variant="detail" color={c.sub}>
          Hiện số tiền để xem biểu đồ.
        </AppText>
      ) : (
        <View style={s.row}>
          {points.map((p) => {
            const active = selected === p.offset;
            const month = p.end.slice(5, 7);
            return (
              <Action
                key={p.start}
                onPress={() => choose(p.offset)}
                accessibilityLabel={'Kỳ ' + month + '/' + p.end.slice(0, 4)}
                accessibilityHint={
                  dateLabel(p.start) +
                  ' đến ' +
                  dateLabel(p.end) +
                  ', thu ' +
                  money(p.income) +
                  ', chi ' +
                  money(p.spent)
                }
                accessibilityState={{ selected: active }}
                style={[
                  s.flex,
                  s.center,
                  styles.column,
                  active && { backgroundColor: c.tint },
                ]}
              >
                <View style={[s.row, styles.bars]}>
                  {[p.income, p.spent].map((value, i) => (
                    <Bar
                      key={i}
                      height={value ? Math.max(3, (84 * value) / max) : 2}
                      color={value ? (i ? c.primary : c.teal) : c.line}
                    />
                  ))}
                </View>
                <AppText variant="small" color={active ? c.actionText : c.sub}>
                  T{month}
                </AppText>
              </Action>
            );
          })}
        </View>
      )}
    </AppCard>
  );
}
const styles = StyleSheet.create({
  column: { borderRadius: 12, paddingVertical: 6, gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 4 },
  bars: { alignItems: 'flex-end', height: 84, gap: 3 },
  bar: { width: 10, borderTopLeftRadius: 5, borderTopRightRadius: 5 },
});
