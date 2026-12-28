import { View } from 'react-native';
import { AppText, styles as s } from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { dateLabel } from '../../services/cycle';
import { money } from '../../services/ledger';
import { comparePeriods } from '../../services/reports';
import { useColors } from '../../theme/Appearance';
import { useSession } from '../../store';
interface ComparisonProps {
  close: () => void;
}
export function Comparison({ close }: ComparisonProps) {
  const c = useColors();
  const { entries, today, day, offset, hidden } = useSession((state) => state);
  const data = comparePeriods(entries, today, day, offset);
  if (!data) return null;
  const { days, current, previous } = data;
  return (
    <Sheet title="So sánh với kỳ trước" close={close}>
      <View
        style={{
          backgroundColor: c.tint,
          borderRadius: 14,
          padding: 12,
          gap: 6,
        }}
      >
        <AppText variant="value" color={c.link}>
          {days
            ? 'So sánh ' + days + ' ngày đầu mỗi kỳ'
            : 'So sánh hai kỳ trọn vẹn'}
        </AppText>
        {[current, previous].map((p, i) => (
          <View
            key={p.start}
            style={[
              s.row,
              { flexWrap: 'wrap', justifyContent: 'space-between' },
            ]}
          >
            <AppText variant="caption" color={c.sub}>
              {i ? 'Kỳ trước' : 'Kỳ chọn'}
            </AppText>
            <AppText variant="small">
              {dateLabel(p.start)} – {dateLabel(p.end)}
            </AppText>
          </View>
        ))}
      </View>
      {(['income', 'spent', 'net'] as const).map((key, i) => {
        const diff = current[key] - previous[key];
        const favorable = key === 'spent' ? diff < 0 : diff > 0;
        return (
          <View
            key={key}
            style={{
              gap: 6,
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderColor: c.line,
            }}
          >
            <AppText variant="strong">
              {['Thu nhập', 'Chi tiêu', 'Chênh lệch thu chi'][i]}
            </AppText>
            {[current, previous].map((p, j) => (
              <View
                key={p.start}
                style={[
                  s.row,
                  { flexWrap: 'wrap', justifyContent: 'space-between' },
                ]}
              >
                <AppText variant="detail" color={c.sub}>
                  {j ? 'Kỳ trước' : 'Kỳ chọn'}
                </AppText>
                <AppText variant="value">{money(p[key], hidden)}</AppText>
              </View>
            ))}
            {!hidden && (
              <AppText
                variant="value"
                color={!diff ? c.sub : favorable ? c.positive : c.negative}
              >
                {diff
                  ? (diff > 0 ? 'Tăng ' : 'Giảm ') + money(Math.abs(diff))
                  : 'Không đổi'}
              </AppText>
            )}
          </View>
        );
      })}
    </Sheet>
  );
}
