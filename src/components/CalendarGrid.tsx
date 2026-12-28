import { useTween } from '../theme/motion';
import { Animated, useWindowDimensions, View } from 'react-native';
import { Action, AppText, styles as s } from './common';
import { dateLabel, shortDate } from '../services/cycle';
import { compactMoney, type calendarWeeks } from '../services/calendar';
import { useColors } from '../theme/Appearance';
interface GridProps {
  weeks: ReturnType<typeof calendarWeeks>;
  focusWeek: number;
  compact: boolean;
  today: string;
  selected?: string;
  hidden: boolean;
  select: (date: string) => void;
}
export function CalendarGrid({
  weeks,
  focusWeek,
  compact,
  today,
  selected,
  hidden,
  select,
}: GridProps) {
  const c = useColors();
  const { width, fontScale } = useWindowDimensions();
  const rowHeight = Math.max(60, Math.ceil(48 * fontScale) + 10);
  const height = useTween(!compact ? rowHeight + 6 : 0, 240, true);
  const amount = (n: number) => (n ? (hidden ? '•••' : compactMoney(n)) : '');
  return (
    <>
      <View style={s.row}>
        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
          <AppText
            key={d}
            variant="caption"
            color={c.sub}
            style={[s.flex, { textAlign: 'center' }]}
          >
            {d}
          </AppText>
        ))}
      </View>
      <View>
        {weeks.map((week, i) => {
          const folded = compact && i !== focusWeek;
          return (
            <Animated.View
              key={i}
              pointerEvents={folded ? 'none' : 'auto'}
              accessibilityElementsHidden={folded}
              importantForAccessibility={
                folded ? 'no-hide-descendants' : 'auto'
              }
              style={{
                height: i === focusWeek ? rowHeight + 6 : height,
                overflow: 'hidden',
              }}
            >
              <View style={[s.row, { height: rowHeight }]}>
                {week.map((day, index) => {
                  if (!day) return <View key={index} style={s.flex} />;
                  const { date, income, expense } = day;
                  const active = selected === date;
                  const current = date === today;
                  return (
                    <Action
                      key={date}
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={[
                        dateLabel(date),
                        current ? 'Hôm nay' : '',
                        income ? 'Thu ' + amount(income) : '',
                        expense ? 'Chi ' + amount(expense) : '',
                      ]
                        .filter(Boolean)
                        .join(', ')}
                      onPress={() => select(date)}
                      style={[
                        s.flex,
                        s.center,
                        {
                          height: rowHeight,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: current || active ? c.primary : c.line,
                          backgroundColor: active
                            ? c.action
                            : current
                              ? c.tint
                              : c.card,
                        },
                      ]}
                    >
                      <AppText
                        variant="small"
                        color={active ? c.onAction : current ? c.link : c.ink}
                      >
                        {date.endsWith('-01')
                          ? '1/' + Number(shortDate(date).slice(3))
                          : Number(date.slice(-2))}
                      </AppText>
                      <AppText
                        variant="nav"
                        style={width < 365 ? { fontSize: 10 } : undefined}
                        adjustsFontSizeToFit
                        numberOfLines={1}
                        color={active ? c.seaFoam : c.positive}
                      >
                        {amount(income) || ' '}
                      </AppText>
                      <AppText
                        variant="nav"
                        style={width < 365 ? { fontSize: 10 } : undefined}
                        adjustsFontSizeToFit
                        numberOfLines={1}
                        color={
                          active
                            ? c.onAction
                            : expense >= 1000000 && !hidden
                              ? c.negative
                              : c.sub
                        }
                      >
                        {amount(expense) || ' '}
                      </AppText>
                    </Action>
                  );
                })}
              </View>
            </Animated.View>
          );
        })}
      </View>
    </>
  );
}
