import { useState, type PropsWithChildren } from 'react';
import { View } from 'react-native';
import { Action, AppText, Icon, styles as s } from './common';
import { useColors } from '../theme/Appearance';

interface Props {
  date: string;
  move: (months: number) => void;
}

export function MonthPicker({
  date,
  move,
  children,
}: PropsWithChildren<Props>) {
  const c = useColors();
  const [year, month] = date.split('-').map(Number);
  const [panel, setPanel] = useState<'day' | 'month' | 'year'>(
    children ? 'day' : 'month',
  );
  const [first, page] = useState(year - 5);
  const years = panel === 'year';
  const unit = years ? 'nhóm năm' : panel === 'month' ? 'năm' : 'tháng';
  function shift(sign: number) {
    if (years) page(first + sign * 12);
    else move(sign * (panel === 'month' ? 12 : 1));
  }
  const arrow = (sign: number) => (
    <Action
      disabled={
        years
          ? sign < 0
            ? first <= 1001
            : first + 11 >= 9998
          : sign < 0
            ? year <= 1001
            : year >= 9998
      }
      accessibilityLabel={
        unit.charAt(0).toUpperCase() +
        unit.slice(1) +
        (sign < 0 ? ' trước' : ' sau')
      }
      style={[s.center, { width: 44, height: 44 }]}
      onPress={() => shift(sign)}
    >
      <AppText variant="title" color={c.link}>
        {sign < 0 ? '‹' : '›'}
      </AppText>
    </Action>
  );
  return (
    <>
      <View style={[s.row, { gap: 6 }]}>
        {arrow(-1)}
        {(['month', 'year'] as const).map((kind) => {
          const selected = kind === panel;
          const isYear = kind === 'year';
          return (
            <Action
              key={kind}
              accessibilityLabel={isYear ? 'Chọn năm' : 'Chọn tháng'}
              accessibilityState={{ selected }}
              style={[
                s.flex,
                s.row,
                s.center,
                {
                  minHeight: 44,
                  borderRadius: 12,
                  backgroundColor: selected ? c.action : c.tint,
                },
              ]}
              onPress={() => {
                if (isYear) page(year - 5);
                setPanel(selected ? (children ? 'day' : 'month') : kind);
              }}
            >
              <AppText variant="value" color={selected ? c.onAction : c.link}>
                {isYear ? year : 'Tháng ' + month}
              </AppText>
              <Icon
                name="right"
                tint={selected ? c.onAction : c.link}
                style={{
                  transform: [
                    { rotate: selected ? '-90deg' : '90deg' },
                    { scale: 0.72 },
                  ],
                }}
              />
            </Action>
          );
        })}
        {arrow(1)}
      </View>
      {panel === 'day' ? (
        children
      ) : (
        <>
          <AppText
            variant="caption"
            color={c.sub}
            style={{ textAlign: 'center' }}
          >
            {years
              ? 'Chọn năm · ' + first + ' – ' + (first + 11)
              : 'Chọn tháng · ' + year}
          </AppText>
          {Array.from({ length: 4 }, (_, row) => (
            <View key={row} style={[s.row, { gap: 8 }]}>
              {Array.from({ length: 3 }, (_, col) => {
                const value = (years ? first : 1) + row * 3 + col;
                const selected = value === (years ? year : month);
                return (
                  <Action
                    key={value}
                    accessibilityState={{ selected }}
                    disabled={years && (value < 1001 || value > 9998)}
                    onPress={() => {
                      move(years ? (value - year) * 12 : value - month);
                      setPanel(years || !children ? 'month' : 'day');
                    }}
                    style={[
                      s.flex,
                      s.center,
                      {
                        minHeight: 46,
                        borderRadius: 12,
                        backgroundColor: selected ? c.action : c.canvas,
                      },
                    ]}
                  >
                    <AppText
                      variant="value"
                      color={selected ? c.onAction : c.ink}
                    >
                      {years ? value : 'Tháng ' + value}
                    </AppText>
                  </Action>
                );
              })}
            </View>
          ))}
        </>
      )}
    </>
  );
}
