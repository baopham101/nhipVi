import { lookup } from '../services/categories';
import { useSession } from '../store';
import { dueLabel } from '../services/recurring';
import { Animated, View, type StyleProp, type ViewStyle } from 'react-native';
import { Action, Icon, AppText, styles } from './common';
import { money, type Entry } from '../services/ledger';
import { CategoryIcon } from './CategoryIcon';
import { shortDate } from '../services/cycle';
import { useColors } from '../theme/Appearance';
interface RowProps {
  entry: Entry;
  hidden: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  amountOpacity?: Animated.AnimatedInterpolation<number>;
  dueFrom?: string;
  changeCategory?: () => void;
}
export function TransactionItem({
  entry,
  hidden,
  style,
  onPress,
  amountOpacity,
  dueFrom,
  changeCategory,
}: RowProps) {
  const c = useColors();
  const { category, title, date, type, amount } = entry;
  const catalog = useSession((s) => s.catalog);
  const sign =
    hidden || dueFrom || type === 'transfer'
      ? ''
      : type === 'expense'
        ? '−'
        : '+';
  const change = changeCategory && type !== 'transfer';
  return (
    <Action
      style={[styles.row, { minHeight: 48, gap: 10 }, style]}
      onPress={onPress}
    >
      <View
        style={[
          styles.center,
          { width: 42, height: 42, backgroundColor: c.sky, borderRadius: 13 },
        ]}
      >
        {dueFrom && title === 'Internet' ? (
          <Icon name="wifi" />
        ) : (
          <CategoryIcon category={category} />
        )}
      </View>
      <View style={[styles.flex, { gap: 3 }]}>
        <AppText variant="value">{title}</AppText>
        {change ? (
          <Action
            accessibilityLabel={'Đổi danh mục của ' + title}
            onPress={(event) => {
              event.stopPropagation();
              changeCategory();
            }}
            style={[
              styles.row,
              {
                alignSelf: 'flex-start',
                maxWidth: '100%',
                backgroundColor: lookup(catalog, category).color + '22',
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 10,
              },
            ]}
          >
            <AppText
              variant="caption"
              style={{ flexShrink: 1 }}
              numberOfLines={1}
            >
              {lookup(catalog, category).name} ⌄
            </AppText>
          </Action>
        ) : (
          <AppText variant="caption" color={dueFrom ? c.amber : c.sub}>
            {dueFrom
              ? shortDate(date) + ' · ' + dueLabel(date, dueFrom)
              : (type === 'transfer'
                  ? 'Chuyển tiền'
                  : lookup(catalog, category).name) +
                ' · ' +
                shortDate(date)}
          </AppText>
        )}
      </View>
      <Animated.View style={{ opacity: amountOpacity ?? 1, maxWidth: '48%' }}>
        <AppText
          variant="value"
          color={type === 'income' ? c.positive : c.ink}

          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {sign + money(amount, hidden)}
        </AppText>
      </Animated.View>
    </Action>
  );
}
