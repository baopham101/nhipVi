import { useState } from 'react';
import { View } from 'react-native';
import {
  Action,
  AppButton,
  AppText,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import {
  defaultFilters,
  periods,
  filterProblem,
  type Filters,
} from '../../services/search';
import { useColors } from '../../theme/Appearance';
import { useSession } from '../../store';
import { CurrencyInput } from '../dashboard/Controls';
import { DateField, Choice } from '../transactions/Fields';

interface Props {
  initial: Filters;
  apply: (filters: Filters) => void;
  close: () => void;
}
export function FiltersSheet({ initial, apply, close }: Props) {
  const c = useColors();
  const [draft, update] = useState(initial);
  const { today, day, accounts, catalog, hidden } = useSession((s) => s);
  const patch = (change: Partial<Filters>) =>
    update((old) => ({ ...old, ...change }));
  const error = filterProblem(draft);
  const categories = catalog.filter(
    (item) => draft.type === 'all' || item.income === (draft.type === 'income'),
  );
  const names = categories.map((item) => {
    const parent = catalog.find((p) => p.id === item.parent);
    return (
      (item.income ? 'Thu' : 'Chi') +
      ' · ' +
      (parent ? parent.name + ' / ' : '') +
      item.name
    );
  });
  const wallets = accounts.map((w) => w.name);
  return (
    <Sheet title="Bộ lọc giao dịch" close={close}>
      <AppText variant="strong">Thời gian</AppText>
      <View style={[s.row, { flexWrap: 'wrap', gap: 8 }]}>
        {(Object.keys(periods) as Filters['period'][]).map((key) => {
          const active = draft.period === key;
          return (
            <Action
              key={key}
              accessibilityState={{ selected: active }}
              onPress={() => patch({ period: key })}
              style={[
                s.center,
                {
                  backgroundColor: active ? c.action : c.canvas,
                  minHeight: 40,
                  paddingHorizontal: 12,
                  borderRadius: 12,
                },
              ]}
            >
              <AppText variant="small" color={active ? c.onAction : c.ink}>
                {periods[key]}
              </AppText>
            </Action>
          );
        })}
      </View>
      {draft.period === 'custom' && (
        <View>
          <DateField
            label="Từ ngày"
            today={today}
            date={draft.start}
            choose={(start) => patch({ start })}
          />
          <DateField
            label="Đến ngày"
            today={today}
            date={draft.end}
            choose={(end) => patch({ end })}
          />
        </View>
      )}
      <View>
        <Choice
          label="Ví"
          value={
            accounts.find((w) => w.id === draft.wallet)?.name ?? 'Tất cả ví'
          }
          items={['Tất cả ví', ...wallets]}
          choose={(value) =>
            patch({ wallet: accounts[wallets.indexOf(value)]?.id })
          }
        />
        {draft.type !== 'transfer' && (
          <Choice
            label="Danh mục"
            items={['Tất cả danh mục', ...names]}
            value={
              names[
                categories.findIndex((item) => item.id === draft.category)
              ] ?? 'Tất cả danh mục'
            }
            choose={(value) =>
              patch({ category: categories[names.indexOf(value)]?.id })
            }
          />
        )}
      </View>
      {!hidden && (
        <View style={[s.row, { gap: 10 }]}>
          <View style={s.flex}>
            <CurrencyInput
              compact
              label="Tối thiểu"
              value={draft.min}
              change={(min) => patch({ min })}
            />
          </View>
          <View style={s.flex}>
            <CurrencyInput
              compact
              placeholder="Không giới hạn"
              label="Tối đa"
              value={draft.max}
              change={(max) => patch({ max })}
            />
          </View>
        </View>
      )}
      <Action
        accessibilityRole="checkbox"
        accessibilityState={{ checked: draft.attached }}
        style={[s.row, { gap: 10, minHeight: 44 }]}
        onPress={() => patch({ attached: !draft.attached })}
      >
        <View
          style={[
            s.center,
            {
              width: 24,
              height: 24,
              borderRadius: 7,
              borderWidth: 1,
              borderColor: c.primary,
              backgroundColor: draft.attached ? c.primary : c.card,
            },
          ]}
        >
          <AppText color={c.onAction}>{draft.attached ? '✓' : ''}</AppText>
        </View>
        <AppText variant="label">Chỉ giao dịch có ảnh</AppText>
      </Action>
      {!!error && (
        <AppText color={c.negative} variant="detail">
          {error}
        </AppText>
      )}
      <View style={[s.row, { gap: 12 }]}>
        <Action
          onPress={() => update(defaultFilters(today, day))}
          style={[s.center, { minHeight: 52, paddingHorizontal: 12 }]}
        >
          <AppText variant="value" color={c.link}>
            Đặt lại
          </AppText>
        </Action>
        <AppButton
          disabled={!!error}
          onPress={() => apply(draft)}
          style={s.flex}
        >
          Áp dụng
        </AppButton>
      </View>
    </Sheet>
  );
}
