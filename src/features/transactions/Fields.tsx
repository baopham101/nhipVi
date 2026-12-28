import { useState } from 'react';
import { View } from 'react-native';
import { Action, AppText, Icon, styles as s } from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { cycleFor, dateLabel } from '../../services/cycle';
import { calendarWeeks } from '../../services/calendar';
import { useColors } from '../../theme/Appearance';
interface Options {
  label: string;
  value: string;
  choose: (v: string) => void;
  items: string[];
  details?: string[];
}
export function Choice({ label, value, choose, items, details }: Options) {
  const c = useColors();
  const [open, set] = useState(false);
  return (
    <>
      <Action
        accessibilityLabel={label}
        onPress={() => set(true)}
        style={[
          s.row,
          { minHeight: 54, borderBottomWidth: 1, borderColor: c.line },
        ]}
      >
        <AppText color={c.sub} style={s.flex}>
          {label}
        </AppText>
        <AppText style={{ maxWidth: '62%' }} numberOfLines={2} variant="value">
          {value}
        </AppText>
        <Icon name="right" />
      </Action>
      {open && (
        <Sheet title={label} close={() => set(false)}>
          {items.map((item, i) => (
            <Action
              key={item}
              style={[s.row, { minHeight: 44 }]}
              onPress={() => {
                choose(item);
                set(false);
              }}
              accessibilityState={{ selected: value === item }}
            >
              <AppText
                style={s.flex}
                variant="value"
                color={item === value ? c.link : c.ink}
              >
                {item}
              </AppText>
              {details && (
                <AppText variant="caption" color={c.sub}>
                  {details[i]}
                </AppText>
              )}
              {value === item && <AppText color={c.link}>✓</AppText>}
            </Action>
          ))}
        </Sheet>
      )}
    </>
  );
}
interface DateProps {
  label?: string;
  planning?: boolean;
  date: string;
  today: string;
  choose: (date: string) => void;
}
export function DateField({ date, today, choose, planning, label }: DateProps) {
  const c = useColors();
  const title = label ?? (planning ? 'Ngày đến hạn' : 'Ngày giao dịch');
  const [offset, set] = useState<number | null>(null);
  const p = cycleFor(date, 1, offset ?? 0);
  function pick(value: string) {
    choose(value);
    set(null);
  }
  return (
    <>
      <Action
        accessibilityLabel={title}
        onPress={() => set(0)}
        style={[
          s.row,
          { minHeight: 54, borderBottomWidth: 1, borderColor: c.line },
        ]}
      >
        <AppText style={s.flex} color={c.sub}>
          {title}
        </AppText>
        <AppText variant="value">
          {date === today ? 'Hôm nay · ' : ''}
          {dateLabel(date)}
        </AppText>
        <Icon name="right" />
      </Action>
      {offset !== null && (
        <Sheet title={title} close={() => set(null)}>
          <View style={s.row}>
            <Action
              accessibilityLabel="Tháng trước"
              onPress={() => set(offset - 1)}
              style={{ padding: 10 }}
            >
              <AppText variant="title">‹</AppText>
            </Action>
            <AppText variant="strong" style={[s.flex, { textAlign: 'center' }]}>
              Tháng {p.month}/{p.start.slice(0, 4)}
            </AppText>
            <Action
              accessibilityLabel="Tháng sau"
              onPress={() => set(offset + 1)}
              style={{ padding: 10 }}
            >
              <AppText variant="title">›</AppText>
            </Action>
          </View>
          <View style={s.row}>
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label) => (
              <AppText
                color={c.sub}
                style={[s.flex, { textAlign: 'center' }]}
                key={label}
              >
                {label}
              </AppText>
            ))}
          </View>
          {calendarWeeks(p, []).map((week, i) => (
            <View key={i} style={s.row}>
              {week.map((d, j) =>
                d ? (
                  <Action
                    accessibilityLabel={dateLabel(d.date)}
                    key={d.date}
                    onPress={() => pick(d.date)}
                    style={[
                      s.center,
                      s.flex,
                      {
                        minHeight: 41,
                        borderRadius: 12,
                        backgroundColor:
                          d.date === date
                            ? c.action
                            : d.date === today
                              ? c.tint
                              : c.canvas,
                      },
                    ]}
                  >
                    <AppText color={d.date === date ? c.onAction : c.ink}>
                      {Number(d.date.slice(-2))}
                    </AppText>
                  </Action>
                ) : (
                  <View key={j} style={s.flex} />
                ),
              )}
            </View>
          ))}
          <Action
            onPress={() => pick(today)}
            style={[s.center, { minHeight: 44 }]}
          >
            <AppText variant="value" color={c.link}>
              Hôm nay
            </AppText>
          </Action>
        </Sheet>
      )}
    </>
  );
}
