import { MonthPicker } from '../../components/MonthPicker';
import { Sheet } from '../../components/Sheet';
import { FormInput } from '../../components/KeyboardForm';
import { useState } from 'react';
import { View } from 'react-native';
import {
  Action,
  AppButton,
  AppText,
  styles as s,
} from '../../components/common';
import { useColors } from '../../theme/Appearance';
import { cycleFor, dateLabel } from '../../services/cycle';
import { money } from '../../services/ledger';
import { useAppDispatch, actions, useSession } from '../../store';

export function PeriodControls({ monthly = false }: { monthly?: boolean }) {
  const c = useColors();
  const dispatch = useAppDispatch();
  const { today, day, offset } = useSession((s) => s);
  const [jump, setJump] = useState<number | null>(null);
  const period = cycleFor(today, monthly ? 1 : day, offset);
  const preview = cycleFor(today, monthly ? 1 : day, jump ?? offset);
  function apply(value: number) {
    dispatch(actions.changePeriod(value - offset));
    setJump(null);
  }
  return (
    <View style={s.row}>
      <Action
        onPress={() => dispatch(actions.changePeriod(-1))}
        accessibilityLabel="Kỳ trước"
        style={{ padding: 12 }}
      >
        <AppText variant="title" color={c.link}>
          ‹
        </AppText>
      </Action>
      <Action style={[s.flex, s.center]} onPress={() => setJump(offset)}>
        <AppText variant="value">
          {dateLabel(period.start)} – {dateLabel(period.end)}
        </AppText>
        <AppText variant="caption" color={c.link}>
          {monthly ? 'Chọn tháng và năm' : 'Chọn kỳ lương'}
        </AppText>
      </Action>
      <Action
        onPress={() => dispatch(actions.changePeriod(1))}
        accessibilityLabel="Kỳ sau"
        style={{ padding: 12 }}
      >
        <AppText variant="title" color={c.link}>
          ›
        </AppText>
      </Action>
      {jump !== null && (
        <Sheet
          title={monthly ? 'Chọn tháng và năm' : 'Chọn kỳ lương'}
          close={() => setJump(null)}
        >
          <MonthPicker
            date={preview.end}
            move={(delta) => setJump(jump + delta)}
          />
          <AppText style={{ textAlign: 'center' }} variant="value">
            {dateLabel(preview.start)} – {dateLabel(preview.end)}
          </AppText>
          <AppButton onPress={() => apply(jump)}>Áp dụng</AppButton>
          <Action
            style={[s.center, { minHeight: 44 }]}
            onPress={() => apply(0)}
          >
            <AppText color={c.link} variant="value">
              {monthly ? 'Về tháng này' : 'Về kỳ này'}
            </AppText>
          </Action>
        </Sheet>
      )}
    </View>
  );
}
interface AmountProps {
  placeholder?: string;
  compact?: boolean;
  value: number;
  change: (value: number) => void;
  label: string;
}
export function CurrencyInput({
  value,
  change,
  label,
  placeholder = '0đ',
  compact = false,
}: AmountProps) {
  const c = useColors();
  const [focused, focus] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <AppText variant="value">{label} (đ)</AppText>
      <FormInput
        accessibilityLabel={label}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        selectionColor={c.primary}
        keyboardType="number-pad"
        value={value ? money(value).slice(0, -1) : ''}
        placeholder={placeholder}
        placeholderTextColor={c.sub}
        style={{
          padding: compact ? 10 : 14,
          minHeight: compact ? 48 : undefined,
          borderWidth: 1,
          outlineColor: c.primary,
          outlineWidth: focused ? 1 : 0,
          outlineStyle: 'solid',
          borderColor: focused ? c.primary : c.line,
          backgroundColor: focused ? c.sky : c.card,
          borderRadius: 12,
          color: c.ink,
          fontFamily: compact
            ? 'BeVietnamPro_500Medium'
            : 'BeVietnamPro_700Bold',
          fontSize: compact ? 14 : 22,
        }}
        onChangeText={(s) => change(Number(s.replace(/\D/g, '').slice(0, 12)))}
      />
    </View>
  );
}
