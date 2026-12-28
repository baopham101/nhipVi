import type { Palette } from '../../theme';
import { useSession } from '../../store';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import {
  Action,
  AppText,
  Icon,
  OceanCard,
  Progress,
  styles as s,
} from '../../components/common';
import { CategoryIcon } from '../../components/CategoryIcon';
import { titleFor, usageLabel, type Budget } from '../../services/budgets';
import { money } from '../../services/ledger';
import { useColors } from '../../theme/Appearance';
interface Props {
  budget: Budget;
  hidden: boolean;
  open: () => void;
}
export function statusColor(c: Palette, usage: number) {
  return usage >= 1 ? c.negative : usage >= 0.8 ? c.amber : c.positive;
}
export function CategoryRow({ budget: b, hidden, open }: Props) {
  const c = useColors();
  const catalog = useSession((s) => s.catalog);
  const color = statusColor(c, b.usage);
  const length = 2 * Math.PI * 22;
  return (
    <Action onPress={open} style={[s.row, { minHeight: 80, gap: 10 }]}>
      <View style={[s.center, { width: 52, height: 52 }]}>
        <Svg width={52} height={52} style={{ position: 'absolute' }}>
          <Circle
            cx={26}
            cy={26}
            r={22}
            strokeWidth={4}
            stroke={c.canvas}
            fill="none"
          />
          {b.usage > 0 && (
            <Circle
              cx={26}
              cy={26}
              r={22}
              strokeWidth={4}
              fill="none"
              stroke={b.usage >= 0.8 ? color : c.teal}
              strokeLinecap="round"
              strokeDasharray={[length * Math.min(1, b.usage), length]}
              transform="rotate(-90 26 26)"
            />
          )}
        </Svg>
        {b.scope !== 'total' && <CategoryIcon category={b.scope} />}
      </View>
      <View style={[s.flex, { gap: 4 }]}>
        <View style={s.row}>
          <AppText variant="value" style={s.flex}>
            {titleFor(b.scope, catalog)}
          </AppText>
          <AppText variant="small" color={color}>
            {usageLabel(b.usage)}
          </AppText>
        </View>
        <AppText variant="caption" color={color}>
          {b.balance < 0 ? 'Vượt ' : b.balance === 0 ? 'Đã hết' : 'Còn '}
          {b.balance !== 0 ? money(Math.abs(b.balance), hidden) : ''}
          {b.usage >= 1
            ? ''
            : b.usage >= 0.9
              ? ' · Sắp hết'
              : b.usage >= 0.8
                ? ' · Gần hạn mức'
                : ' · Tốt'}
        </AppText>
        <AppText variant="caption" color={c.sub}>
          {money(b.spent, hidden)} / {money(b.limit, hidden)}
        </AppText>
      </View>
      <Icon name="right" />
    </Action>
  );
}
export function TotalCard({
  budget: b,
  hidden,
  open,
  remaining,
  forecast,
}: Props & { remaining: number; forecast: boolean }) {
  const c = useColors();
  return (
    <Action onPress={open} accessibilityLabel="Chi tiết ngân sách tổng">
      <OceanCard style={{ minHeight: 176, gap: 7 }}>
        <AppText variant="small" color={c.seaFoam}>
          {forecast ? 'DỰ TÍNH · ' : ''}
          {b.balance < 0 ? 'VƯỢT NGÂN SÁCH' : 'NGÂN SÁCH CÒN LẠI'}
        </AppText>
        <AppText
          variant="hero"
          numberOfLines={1}
          adjustsFontSizeToFit
          color={c.onAction}
          style={{
            width: '68%',
            fontSize: b.balance.toString().length >= 8 ? 23 : 28,
          }}
        >
          {money(Math.abs(b.balance), hidden)}
        </AppText>
        <View style={s.row}>
          <AppText variant="small" color={c.onAction} style={s.flex}>
            Đã chi {money(b.spent, hidden)}
          </AppText>
          <AppText variant="small" color={c.onAction}>
            {usageLabel(b.usage)}
          </AppText>
        </View>
        <Progress label="Ngân sách đã dùng" fraction={b.usage} inverse />
        <AppText variant="caption" color={c.onAction}>
          Hạn mức {money(b.limit, hidden)}
          {b.carry ? ' · Gồm ' + money(b.carry, hidden) + ' dư kỳ trước' : ''}
        </AppText>
        <View
          style={[
            s.row,
            { borderTopWidth: 1, borderColor: c.glass, paddingTop: 8 },
          ]}
        >
          <AppText variant="small" color={c.onAction} style={s.flex}>
            {remaining ? 'Còn ' + remaining + ' ngày' : 'Đã kết thúc kỳ'}
          </AppText>
          {remaining > 0 && (
            <AppText variant="value" color={c.onAction}>
              {money(b.daily, hidden)} / ngày
            </AppText>
          )}
        </View>
      </OceanCard>
    </Action>
  );
}
