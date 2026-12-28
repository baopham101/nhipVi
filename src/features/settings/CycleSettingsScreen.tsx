import { colors, darkColors, type Palette } from '../../theme';
import { useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppButton,
  AppCard,
  AppText,
  Icon,
  OceanCard,
  Page,
  styles as s,
} from '../../components/common';
import {
  dateLabel,
  defaultStartDay,
  previewCycles,
} from '../../services/cycle';
import { actions, useSession, useAppDispatch } from '../../store';
import { useColors } from '../../theme/Appearance';

interface DayProps {
  day: number;
  select: (day: number) => void;
}
export function DayGrid({ day, select }: DayProps) {
  const c = useColors();
  const styles = c.dark ? darkStyles : lightStyles;
  const { fontScale, width } = useWindowDimensions();
  const columns = width / fontScale < 320 ? 5 : 7;
  return (
    <AppCard style={styles.card}>
      <View style={styles.heading}>
        <AppText variant="strong" style={s.flex}>
          Chọn ngày nhận lương
        </AppText>
        <AppText variant="caption" color={c.sub}>
          1 – 31
        </AppText>
      </View>
      {Array.from({ length: Math.ceil(31 / columns) }, (_, row) => {
        const first = row * columns + 1;
        const size = Math.min(columns, 32 - first);
        return (
          <View key={first} style={s.row}>
            {Array.from({ length: size }, (_, i) => {
              const value = first + i;
              const active = day === value;
              return (
                <Action
                  key={value}
                  accessibilityLabel={'Ngày ' + value}
                  accessibilityState={{ selected: active }}
                  onPress={() => select(value)}
                  style={[
                    styles.cell,
                    active && { backgroundColor: c.selected },
                  ]}
                >
                  <AppText variant="value" color={active ? c.onAction : c.ink}>
                    {value}
                  </AppText>
                </Action>
              );
            })}
            {size < columns && (
              <Action
                style={[
                  styles.cell,
                  { flex: columns === 7 ? 2.15 : 4, backgroundColor: c.tint },
                ]}
                onPress={() => select(defaultStartDay)}
              >
                <AppText variant="link" color={c.link}>
                  Mặc định · {defaultStartDay}
                </AppText>
              </Action>
            )}
          </View>
        );
      })}
    </AppCard>
  );
}
interface PreviewProps {
  today: string;
  day: number;
}
function CyclePreview({ today, day }: PreviewProps) {
  const c = useColors();
  const styles = c.dark ? darkStyles : lightStyles;
  const [expanded, expand] = useState(false);
  const periods = previewCycles(today, day, expanded ? 8 : 4);
  return (
    <AppCard style={styles.card}>
      <View style={styles.heading}>
        <AppText variant="strong" style={s.flex}>
          Xem trước kỳ lương
        </AppText>
        <Action
          hitSlop={8}
          accessibilityState={{ expanded }}
          accessibilityLabel={expanded ? 'Thu gọn còn 4 kỳ' : 'Xem 8 kỳ'}
          onPress={() => expand(!expanded)}
        >
          <AppText variant="small" color={c.link}>
            {expanded ? '8 kỳ  ⌃' : '4 kỳ  ⌄'}
          </AppText>
        </Action>
      </View>
      {periods.map((period, i) => (
        <View
          key={period.start}
          style={[s.row, styles.period, i === 0 && { backgroundColor: c.tint }]}
        >
          <View
            style={[
              s.center,
              styles.badge,
              i === 0 && { backgroundColor: c.selected },
            ]}
          >
            <AppText variant="small" color={i === 0 ? c.onAction : c.sub}>
              T{period.end.slice(5, 7)}
            </AppText>
          </View>
          <AppText
            variant="detail"
            style={[s.flex, { textAlign: 'center' }]}
            color={i === 0 ? c.actionText : c.ink}
          >
            {dateLabel(period.start)} – {dateLabel(period.end)}
          </AppText>
          <AppText variant="caption" color={c.sub}>
            {period.length} ngày
          </AppText>
        </View>
      ))}
    </AppCard>
  );
}
interface FormProps {
  close: () => void;
}
function CycleForm({ close }: FormProps) {
  const c = useColors();
  const styles = c.dark ? darkStyles : lightStyles;
  const today = useSession((state) => state.today);
  const saved = useSession((state) => state.day);
  const [day, select] = useState(saved);
  const dispatch = useAppDispatch();
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[s.flex, { backgroundColor: c.canvas }]}>
      <View style={[s.row, styles.header]}>
        <Action
          accessibilityLabel="Quay lại"
          hitSlop={4}
          onPress={close}
          style={[s.center, styles.back]}
        >
          <Icon name="right" style={{ transform: [{ rotate: '180deg' }] }} />
        </Action>
        <AppText variant="section" style={s.flex}>
          Cài đặt chu kỳ chi tiêu
        </AppText>
      </View>
      <Page style={{ gap: 10, paddingBottom: 14 }}>
        <OceanCard compact style={styles.banner}>
          <AppText
            variant="value"
            style={{
              fontSize: width < 380 ? 14 : 16,
              lineHeight: 22,
              maxWidth: '65%',
            }}
            color={c.onAction}
          >
            Ngày bắt đầu hằng tháng
          </AppText>
          <AppText
            variant="title"
            color={c.onAction}
            accessibilityLiveRegion="polite"
          >
            Ngày {day}
          </AppText>
        </OceanCard>
        <DayGrid day={day} select={select} />
        <CyclePreview today={today} day={day} />
        <View style={styles.note}>
          <AppText variant="caption">
            {day > 28
              ? 'Tháng thiếu ngày ' +
                day +
                ' sẽ dùng ngày cuối tháng. Tháng sau vẫn tính theo ngày ' +
                day +
                '. '
              : day === 1
                ? 'Kỳ lương trùng với tháng dương lịch. '
                : 'Đổi kỳ chỉ thay đổi cách nhóm thu chi. '}
            Ngày giao dịch được giữ nguyên.
          </AppText>
        </View>
      </Page>
      <View
        style={{
          backgroundColor: c.card,
          paddingTop: 10,
          paddingBottom: bottom + 10,
        }}
      >
        <AppButton
          style={{
            backgroundColor: c.selected,
            width: '92%',
            maxWidth: 588,
            alignSelf: 'center',
          }}
          onPress={() => {
            if (!dispatch(actions.setDay(day))) return;
            close();
          }}
        >
          Lưu chu kỳ
        </AppButton>
      </View>
    </View>
  );
}
export function CycleSettingsScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'CycleSettings'>) {
  const focused = useIsFocused();
  return focused ? <CycleForm close={() => navigation.goBack()} /> : null;
}
const makeStyles = (c: Palette) =>
  StyleSheet.create({
    header: {
      width: '100%',
      maxWidth: 620,
      alignSelf: 'center',
      paddingHorizontal: 16,
      minHeight: 48,
      gap: 10,
    },
    back: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.card },
    banner: {
      minHeight: 82,
      paddingHorizontal: 16,
      justifyContent: 'center',
      gap: 3,
      borderRadius: 18,
    },
    card: {
      paddingHorizontal: 12,
      paddingVertical: 11,
      gap: 4,
      borderRadius: 18,
    },
    heading: { ...s.row, minHeight: 28, paddingHorizontal: 4 },
    cell: {
      ...s.flex,
      ...s.center,
      backgroundColor: c.canvas,
      borderRadius: 12,
      minHeight: 40,
    },
    period: { minHeight: 38, borderRadius: 12, paddingHorizontal: 8 },
    badge: {
      minWidth: 38,
      minHeight: 26,
      borderRadius: 8,
      backgroundColor: c.canvas,
    },
    note: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      backgroundColor: c.mint,
      borderRadius: 12,
    },
  });

const lightStyles = makeStyles(colors);
const darkStyles = makeStyles(darkColors);
