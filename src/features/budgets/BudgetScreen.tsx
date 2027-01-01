import { walletName } from '../../services/wallets';
import { visibleItems, lookup } from '../../services/categories';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppText,
  AppCard,
  AppButton,
  Icon,
  SectionTitle,
  styles as s,
  Page,
} from '../../components/common';
import { CategoryIcon } from '../../components/CategoryIcon';
import { Sheet } from '../../components/Sheet';
import { TransactionItem } from '../../components/TransactionItem';
import { useDashboard } from '../dashboard/useDashboard';
import { PeriodControls } from '../dashboard/Controls';
import { actions, useAppDispatch, useSession } from '../../store';
import { useColors } from '../../theme/Appearance';
import { money } from '../../services/ledger';
import {
  budgetFor,
  categoryBudgets,
  titleFor,
  type Scope,
  type Budget,
} from '../../services/budgets';
import { BudgetEditor } from './BudgetEditor';
import { usePremium } from '../../services/accountState';
import { exceedsBudgetLimit, freeLimits } from '../../services/plans';
import { PremiumSheet, PlanUsage } from '../premium/PremiumSheet';
import { TotalCard, CategoryRow, statusColor } from './BudgetCard';

type Panel = { mode: 'pick' } | { mode: 'details' | 'edit'; scope: Scope };
export function BudgetScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'Budgets'>) {
  const c = useColors();
  const data = useDashboard();
  const premium = usePremium();
  const { budget, period, hidden, budgets, entries, day, offset } = data;
  const dispatch = useAppDispatch();
  const [panel, set] = useState<Panel | null>(null);
  const close = () => set(null);
  const open = (scope: Scope) => set({ mode: 'details', scope });
  const edit = (scope: Scope) => set({ mode: 'edit', scope });
  const list = categoryBudgets(budgets, entries, period, day);
  const available = visibleItems(data.catalog, false)
    .map((i) => i.id)
    .filter((k) => !list.some((b) => b.scope === k));
  const selected =
    panel && panel.mode !== 'pick'
      ? budgetFor(panel.scope, budgets, entries, period, day)
      : null;
  const editable = offset >= 0;
  const count = list.length + Number(budget.base > 0);
  return (
    <SafeAreaView style={s.flex} edges={['bottom']}>
      <Page>
        <View style={s.row}>
          <Action
            accessibilityLabel="Quay lại"
            style={[s.center, { width: 36, height: 44 }]}
            onPress={() => navigation.goBack()}
          >
            <AppText variant="hero" color={c.link}>
              ‹
            </AppText>
          </Action>
          <AppText variant="section" style={s.flex}>
            Quản lý ngân sách
          </AppText>
          <Action
            style={[s.center, { width: 42, height: 44 }]}
            accessibilityLabel={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'}
            onPress={() => dispatch(actions.togglePrivacy())}
          >
            <Icon name="eye" />
          </Action>
        </View>
        <AppCard style={{ paddingVertical: 4, paddingHorizontal: 6 }}>
          <PeriodControls />
        </AppCard>
        {budget.limit ? (
          <>
            <TotalCard
              budget={budget}
              hidden={hidden}
              remaining={period.remaining}
              forecast={offset > 0}
              open={() => open('total')}
            />
            {budget.usage >= 0.8 && (
              <AppText color={statusColor(c, budget.usage)} variant="value">
                Ngân sách tổng · {budget.status}
                {budget.usage > 1 ? ' ' + money(-budget.balance, hidden) : ''}
              </AppText>
            )}
            <AppCard>
              <SectionTitle
                title="Ngân sách tổng"
                link={editable ? 'Thiết lập' : 'Chi tiết'}
                onPress={() => (editable ? edit('total') : open('total'))}
              />
              <AppText variant="detail" color={c.sub}>
                {budget.canCarry
                  ? (offset < 0 ? 'Đã chuyển ' : 'Dự kiến chuyển ') +
                    money(budget.outgoing, hidden) +
                    ' sang kỳ sau'
                  : 'Không chuyển dư sang kỳ sau'}
              </AppText>
            </AppCard>
          </>
        ) : (
          <AppCard>
            <AppText variant="section">Chưa có ngân sách tổng</AppText>
            {editable && (
              <AppButton onPress={() => edit('total')}>
                Thiết lập ngân sách tổng
              </AppButton>
            )}
          </AppCard>
        )}
        <AppCard>
          <SectionTitle
            title="Theo danh mục"
            link={editable && available.length ? '＋ Thêm' : undefined}
            onPress={
              editable && available.length
                ? () => set({ mode: 'pick' })
                : undefined
            }
          />
          <PlanUsage feature="budgets" count={count} />
          {!list.length && (
            <AppText variant="detail" color={c.sub}>
              Chưa đặt hạn mức theo danh mục cho kỳ này.
            </AppText>
          )}
          {list.map((b) => (
            <View
              key={b.scope}
              style={{ borderTopWidth: 1, borderColor: c.line }}
            >
              <CategoryRow
                budget={b}
                hidden={hidden}
                open={() => open(b.scope)}
              />
            </View>
          ))}
        </AppCard>
        <AppText variant="caption" color={c.sub}>
          Hạn mức danh mục được theo dõi riêng và không cộng thêm vào ngân sách
          tổng. Chuyển nội bộ không tính vào chi tiêu.
        </AppText>
      </Page>
      {!premium &&
      panel &&
      (panel.mode === 'pick'
        ? count >= freeLimits.budgets
        : panel.mode === 'edit' &&
          exceedsBudgetLimit(budgets, panel.scope, period, day)) ? (
        <PremiumSheet feature="budgets" close={close} />
      ) : (
        panel && (
          <Sheet
            close={close}
            title={
              panel.mode === 'pick'
                ? 'Chọn danh mục'
                : titleFor(panel.scope, data.catalog)
            }
          >
            {panel.mode === 'pick'
              ? available.map((k) => (
                  <Action
                    key={k}
                    onPress={() => edit(k)}
                    style={[s.row, { minHeight: 44, gap: 12 }]}
                  >
                    <CategoryIcon category={k} />
                    <AppText variant="value" style={s.flex}>
                      {lookup(data.catalog, k).name}
                    </AppText>
                    <Icon name="right" />
                  </Action>
                ))
              : selected &&
                (panel.mode === 'edit' ? (
                  hidden ? (
                    <AppButton
                      onPress={() => dispatch(actions.togglePrivacy())}
                    >
                      Hiện số tiền để chỉnh sửa
                    </AppButton>
                  ) : (
                    <BudgetEditor budget={selected} data={data} close={close} />
                  )
                ) : (
                  <BudgetDetails
                    budget={selected}
                    hidden={hidden}
                    edit={editable ? () => edit(panel.scope) : undefined}
                  />
                ))}
          </Sheet>
        )
      )}
    </SafeAreaView>
  );
}
interface DetailProps {
  budget: Budget;
  hidden: boolean;
  edit?: () => void;
}
function BudgetDetails({ budget: b, hidden, edit }: DetailProps) {
  const c = useColors();
  const accounts = useSession((s) => s.accounts);
  const [selected, set] = useState('');
  return (
    <>
      <AppText variant="title" color={statusColor(c, b.usage)}>
        {b.status}
      </AppText>
      {(
        [
          ['Hạn mức mỗi kỳ', b.base],
          ['Dư kỳ trước', b.carry],
          ['Đã chi', b.spent],
          [b.balance < 0 ? 'Vượt hạn mức' : 'Còn lại', Math.abs(b.balance)],
          ['Có thể chi mỗi ngày', b.daily],
          ['Chuyển sang kỳ sau', b.outgoing],
        ] as const
      ).map(([label, value]) => (
        <View style={s.row} key={label}>
          <AppText style={s.flex} color={c.sub}>
            {label}
          </AppText>
          <AppText variant="value">{money(value, hidden)}</AppText>
        </View>
      ))}
      {edit && <AppButton onPress={edit}>Sửa hạn mức</AppButton>}
      <SectionTitle title={'Giao dịch chi (' + b.rows.length + ')'} />
      {b.rows.map((e) => (
        <View key={e.id}>
          <TransactionItem
            entry={e}
            hidden={hidden}
            onPress={() => set(selected === e.id ? '' : e.id)}
          />
          {selected === e.id && (
            <AppText variant="caption" color={c.link}>
              Ví · {walletName(accounts, e.wallet)} ·{' '}
              {e.date.split('-').reverse().join('/')}
            </AppText>
          )}
        </View>
      ))}
    </>
  );
}
