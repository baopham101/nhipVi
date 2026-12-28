import { View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { AppCard, AppText, Action, styles as s } from '../../components/common';
import { useAppearance } from '../../theme/Appearance';

const choices = [
  {
    id: 'light',
    title: 'Sáng',
    path: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19',
  },
  {
    id: 'dark',
    title: 'Tối',
    path: 'M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z',
  },
  {
    id: 'system',
    title: 'Theo hệ thống',
    path: 'M5 4h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM9 21h6M12 18v3M3 14h18',
  },
] as const;

export function ThemePicker() {
  const { mode, change, temporary, colors: c } = useAppearance();
  const { width, fontScale } = useWindowDimensions();
  const narrow = width / fontScale < 350;
  return (
    <AppCard style={{ gap: 10 }}>
      <View style={s.row}>
        <AppText variant="strong" style={s.flex}>
          Giao diện
        </AppText>
        {mode === 'system' && (
          <AppText variant="caption" color={c.sub}>
            {c.dark ? 'Đang dùng nền tối' : 'Đang dùng nền sáng'}
          </AppText>
        )}
      </View>
      <View
        accessibilityRole="radiogroup"
        style={{ flexDirection: narrow ? 'column' : 'row', gap: 6 }}
      >
        {choices.map(({ id, title, path }) => {
          const active = mode === id;
          const color = active ? c.link : c.sub;
          return (
            <Action
              accessibilityRole="radio"
              aria-checked={active}
              key={id}
              onPress={() => change(id)}
              style={[
                s.center,
                narrow ? s.row : { flex: id === 'system' ? 1.5 : 1 },
                {
                  borderWidth: 1,
                  borderRadius: 12,
                  minHeight: narrow ? 44 : 66,
                  gap: 6,
                  borderColor: active ? c.primary : c.line,
                  backgroundColor: active ? c.tint : c.card,
                },
              ]}
            >
              <Svg width={21} height={21} viewBox="0 0 24 24">
                <Path
                  d={path}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <AppText
                variant={active ? 'link' : 'detail'}
                color={color}
                style={{ textAlign: 'center' }}
              >
                {title}
              </AppText>
            </Action>
          );
        })}
      </View>
      {temporary && (
        <AppText variant="caption" color={c.amber}>
          Không lưu được lựa chọn. Giao diện chỉ áp dụng trong phiên này.
        </AppText>
      )}
    </AppCard>
  );
}
