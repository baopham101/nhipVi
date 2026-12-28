import { useState } from 'react';
import { Switch, View } from 'react-native';
import {
  Action,
  AppText,
  AppButton,
  styles as s,
} from '../../components/common';
import { CurrencyInput } from '../dashboard/Controls';
import { useColors } from '../../theme/Appearance';
import { actions, useAppDispatch } from '../../store';
import {
  budgetFor,
  setRule,
  titleFor,
  type Budget,
} from '../../services/budgets';
import { money } from '../../services/ledger';
import { cycleFor, shortDate, dateLabel } from '../../services/cycle';
import type { DashboardData } from '../dashboard/useDashboard';

interface EditorProps {
  budget: Budget;
  data: DashboardData;
  close: () => void;
}
export function BudgetEditor({ budget, data, close }: EditorProps) {
  const c = useColors();
  const { today, day, period, offset, budgets, entries } = data;
  const dispatch = useAppDispatch();
  const [amount, setAmount] = useState(budget.base);
  const [rollover, toggle] = useState(budget.rollover);
  const [confirm, setConfirm] = useState(false);
  const rule = {
    scope: budget.scope,
    amount,
    rollover,
    from: offset === 0 ? today : period.start,
  };
  const revised = setRule(budgets, rule, period);
  const next = cycleFor(today, day, offset + 1);
  const forecast = budgetFor(rule.scope, revised, entries, next, day);
  function save(disable = false) {
    if (
      !dispatch(
        actions.saveBudget(
          disable ? { ...rule, amount: 0, rollover: false } : rule,
        ),
      )
    )
      return;
    close();
  }
  if (confirm)
    return (
      <>
        <AppText variant="strong">
          Tắt {titleFor(rule.scope, data.catalog).toLowerCase()} từ kỳ này?
        </AppText>
        <AppText>
          Phần dư sẽ không chuyển sang kỳ sau. Giao dịch và các kỳ trước vẫn
          được giữ lại.
        </AppText>
        <AppButton
          style={{ backgroundColor: c.destructive }}
          onPress={() => save(true)}
        >
          Xác nhận tắt
        </AppButton>
        <Action
          style={[s.center, { minHeight: 44 }]}
          onPress={() => setConfirm(false)}
        >
          <AppText color={c.link}>Hủy</AppText>
        </Action>
      </>
    );
  return (
    <>
      <AppText variant="detail" color={c.sub}>
        Áp dụng từ kỳ {shortDate(period.start)} – {dateLabel(period.end)} cho
        đến khi có hạn mức mới.
      </AppText>
      <CurrencyInput label="Hạn mức mỗi kỳ" value={amount} change={setAmount} />
      {!!budget.carry && (
        <AppText variant="caption" color={c.link}>
          Dư kỳ trước cộng thêm {money(budget.carry)}
        </AppText>
      )}
      <View style={s.row}>
        <AppText variant="value" style={s.flex}>
          Chuyển dư sang kỳ sau
        </AppText>
        <Switch
          accessibilityLabel="Chuyển dư sang kỳ sau"
          value={rollover}
          onValueChange={toggle}
          trackColor={{ true: c.primary, false: c.line }}
        />
      </View>
      <View
        style={{
          padding: 14,
          gap: 6,
          borderRadius: 14,
          backgroundColor: c.sky,
        }}
      >
        <AppText variant="value" color={c.link}>
          Dự tính kỳ {shortDate(next.start)} – {dateLabel(next.end)}
        </AppText>
        <AppText variant="detail">
          {money(forecast.base)} hạn mức + {money(forecast.carry)} chuyển dư
        </AppText>
        <AppText variant="title" color={c.link}>
          {money(forecast.limit)}
        </AppText>
        <AppText variant="caption" color={c.sub}>
          Tạm tính nếu không chi thêm trong kỳ này.
        </AppText>
      </View>
      <AppText variant="detail" color={c.sub}>
        Cảnh báo trong ứng dụng khi dùng 80%, 90% và 100%. Khoản vượt hạn mức
        không chuyển sang kỳ sau.
      </AppText>
      <AppButton disabled={!amount} onPress={() => save()}>
        Lưu hạn mức
      </AppButton>
      {!!budget.base && (
        <Action
          style={[s.center, { minHeight: 44 }]}
          onPress={() => setConfirm(true)}
        >
          <AppText color={c.negative}>Tắt ngân sách</AppText>
        </Action>
      )}
    </>
  );
}
