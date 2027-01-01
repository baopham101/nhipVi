import { KeyboardArea, FormInput } from '../../components/KeyboardForm';
import { SegmentedControl } from '../../components/SegmentedControl';
import { balances, fundingError, sourceWallet } from '../../services/wallets';

import { WalletFields } from '../wallets/WalletFields';
import { visibleItems } from '../../services/categories';
import {
  makeSchedule,
  reminders,
  reminderDays,
} from '../../services/recurring';
import { useState } from 'react';
import { View, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useIsFocused } from '@react-navigation/native';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppButton,
  AppCard,
  AppText,
  Page,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { useColors } from '../../theme/Appearance';
import { typography } from '../../theme';
import { actions, useAppDispatch, useSession, storageLabel } from '../../store';
import { type Entry } from '../../services/ledger';
import {
  frequencies,
  newDraft,
  similar,
  toEntry,
  types,
  validate,
  type Draft,
} from '../../services/transactions';
import { CurrencyInput } from '../dashboard/Controls';
import { Choice, DateField } from './Fields';
import { CategorySelector } from './CategorySelector';
import { PhotoSuggestions } from './PhotoSuggestions';
import { applySuggestion } from '../../services/ocr';
import { SuccessMark } from '../../components/SuccessMark';
import { Images } from './Images';
import { Summary } from './Details';
import { PremiumSheet } from '../premium/PremiumSheet';
import { atLimit } from '../../services/plans';
import { hasPremium } from '../../services/accountState';

const transactionTypes = Object.keys(types) as Entry['type'][];
type Props = BottomTabScreenProps<Tabs, 'Add'>;
export function AddScreen(props: Props) {
  const focused = useIsFocused();
  return focused ? (
    <Form key={props.route.params?.id ?? 'new'} {...props} />
  ) : null;
}
function Form({ route, navigation }: Props) {
  const c = useColors();
  const {
    entries,
    today,
    hidden,
    schedules,
    catalog,
    accounts,
    defaultWalletId,
  } = useSession((state) => state);
  const dispatch = useAppDispatch();
  const planning = !!route.params?.schedule;
  const current = schedules.find((s) => s.template.id === route.params?.id);
  const [reminder, setReminder] = useState<number | null>(
    current ? current.reminder : 1,
  );
  const original = planning
    ? current?.template
    : entries.find((e) => e.id === route.params?.id);
  const defaultId = (income: boolean) => {
    const available = visibleItems(catalog, income);
    return (
      available.find((i) => i.id === (income ? 'salary' : 'dining'))?.id ??
      available[0].id
    );
  };
  const build = (d: Draft, id: string) => toEntry(d, id, catalog);
  const active = accounts.filter((w) => w.active);
  function blank(asTransfer = false) {
    const source = sourceWallet(
      active,
      defaultWalletId,
      asTransfer,
      route.params?.source,
    );
    return {
      ...newDraft(today),
      type: asTransfer ? ('transfer' as const) : ('expense' as const),
      category: defaultId(false),
      wallet: source.id,
      destination: active.find((w) => w.id !== source.id)?.id ?? '',
    };
  }
  const [d, update] = useState(() => ({
    ...(original
      ? {
          ...newDraft(today, original),
          destination:
            original.destination ??
            active.find((w) => w.id !== (original.wallet ?? active[0].id))
              ?.id ??
            '',
        }
      : blank(!!route.params?.transfer)),
    category: original?.category ?? defaultId(false),
    ...(planning && !original ? { frequency: 'Hằng tháng' } : {}),
  }));
  const [assisted, markAssisted] = useState(false);
  const [photo, mode] = useState(false);
  const [review, show] = useState(false);
  const [limited, limit] = useState(false);
  const noScheduleSlot = () =>
    !original && atLimit('schedules', schedules.length, hasPremium());
  const [saved, finish] = useState(false);
  const patch = (delta: Partial<Draft>) =>
    update((prev) => ({ ...prev, ...delta }));
  const transfer = d.type === 'transfer';
  const duplicate = !planning && similar(d, entries);
  const alreadyPaid =
    planning &&
    entries.some(
      (e) => e.recurringId === d.id && e.dueDate && e.dueDate >= d.date,
    );
  const available = balances(accounts, entries, d.date, d.id);
  const walletError = fundingError(
    available,
    planning ? { ...d, amount: 0 } : d,
    hidden,
  );
  const error = alreadyPaid
    ? 'Chọn ngày sau hạn gần nhất đã ghi nhận.'
    : validate(d) || walletError;
  const blocked = !!error || (photo && !d.images.length);

  function save() {
    if (blocked || saved) return;
    if ((planning || d.frequency !== frequencies[0]) && noScheduleSlot()) {
      show(false);
      limit(true);
      return;
    }
    if (planning) {
      if (
        !dispatch(
          actions.saveSchedule(
            makeSchedule(
              build(d, d.id || 'schedule-' + Date.now()),
              reminder,
              current,
            ),
          ),
        )
      )
        return;
      navigation.goBack();
      return;
    }
    if (!dispatch(actions.record(build(d, d.id || String(Date.now()))))) return;
    show(false);
    finish(true);
  }
  if (saved) {
    // The tab navigator keeps the source screen mounted, including its filters.
    const state = navigation.getState();
    const previous = state.history.at(-2);
    const source =
      previous?.type === 'route'
        ? state.routes.find((r) => r.key === previous.key)?.name
        : undefined;
    const destinations: Partial<Record<keyof Tabs, string>> = {
      Calendar: 'Về Lịch',
      Wallets: 'Về Quản lý ví',
      Search: 'Về tìm kiếm',
      Dashboard: 'Về Tổng quan',
    };
    const backLabel = destinations[source ?? 'Dashboard'] ?? 'Quay lại';
    const exit = () =>
      navigation.canGoBack()
        ? navigation.goBack()
        : navigation.navigate('Dashboard');

    return (
      <Page>
        <AppCard style={[s.center, { gap: 16, paddingVertical: 32 }]}>
          <SuccessMark />
          <AppText variant="title">
            {original ? 'Đã cập nhật giao dịch' : 'Đã lưu giao dịch'}
          </AppText>
          <Summary entry={build(d, d.id)} hidden={hidden} />
          <AppText variant="caption" color={c.sub}>
            {storageLabel}
          </AppText>
        </AppCard>
        <AppButton onPress={exit}>{backLabel}</AppButton>
        <Action
          style={[s.center, { minHeight: 48 }]}
          onPress={() => {
            update(blank(!!route.params?.transfer));
            mode(false);
            markAssisted(false);
            finish(false);
            navigation.setParams({ id: undefined });
          }}
        >
          <AppText variant="value" color={c.link}>
            Nhập tiếp
          </AppText>
        </Action>
      </Page>
    );
  }
  return (
    <SafeAreaView edges={['bottom']} style={s.flex}>
      <KeyboardArea style={s.flex}>
        <Page style={{ gap: 10, paddingBottom: 16 }}>
          <View style={s.row}>
            <AppText variant="title" style={s.flex}>
              {planning
                ? original
                  ? 'Sửa lịch định kỳ'
                  : 'Thêm lịch định kỳ'
                : original
                  ? 'Chỉnh sửa giao dịch'
                  : 'Nhập giao dịch'}
            </AppText>
            <Action style={{ padding: 12 }} onPress={() => navigation.goBack()}>
              <AppText color={c.link}>Hủy</AppText>
            </Action>
          </View>
          {!original && !planning && (
            <SegmentedControl
              labels={['Nhập thủ công', 'Nhập bằng ảnh']}
              index={Number(photo)}
              change={(i) => mode(!!i)}
            />
          )}
          {photo && (
            <AppCard style={{ gap: 10 }}>
              <AppText variant="strong">Hóa đơn hoặc ảnh giao dịch</AppText>
              <AppText variant="detail" color={c.sub}>
                Chọn tối đa 3 ảnh cho một giao dịch. Ảnh được xử lý trên thiết
                bị và đính kèm khi bạn lưu.
              </AppText>
              <Images
                images={d.images}
                change={(images) => patch({ images })}
              />
              {!!d.images.length && (
                <PhotoSuggestions
                  key={JSON.stringify(d.images)}
                  images={d.images}
                  apply={(row) => {
                    markAssisted(true);
                    patch(
                      applySuggestion(d, row, defaultId(row.type === 'income')),
                    );
                  }}
                />
              )}
            </AppCard>
          )}
          {(!photo || !!d.images.length) && (
            <>
              <AppCard style={{ gap: 12 }}>
                <SegmentedControl
                  inset
                  labels={Object.values(types)}
                  index={transactionTypes.indexOf(d.type)}
                  change={(i) => {
                    const type = transactionTypes[i];
                    if (type !== d.type)
                      patch({ type, category: defaultId(type === 'income') });
                  }}
                />
                <CurrencyInput
                  label="Số tiền"
                  value={d.amount}
                  change={(amount) => patch({ amount })}
                />
                {transfer ? (
                  <AppText variant="detail" color={c.link}>
                    Chuyển nội bộ không tính vào thu chi và ngân sách.
                  </AppText>
                ) : (
                  <CategorySelector
                    income={d.type === 'income'}
                    value={d.category}
                    choose={(category) => patch({ category })}
                  />
                )}
              </AppCard>
              <AppCard style={{ gap: 2 }}>
                <DateField
                  planning={planning}
                  date={d.date}
                  today={today}
                  choose={(date) => patch({ date })}
                />
                <WalletFields
                  draft={d}
                  patch={patch}
                  available={available}
                  hidden={hidden}
                />
                {(!original || planning) && (
                  <Choice
                    label="Lặp lại"
                    items={frequencies}
                    value={d.frequency}
                    choose={(frequency) => {
                      if (frequency !== frequencies[0] && noScheduleSlot())
                        limit(true);
                      else patch({ frequency });
                    }}
                  />
                )}
                {(!original || planning) && d.frequency === 'Tùy chỉnh' && (
                  <FormInput
                    accessibilityLabel="Số ngày lặp lại"
                    keyboardType="number-pad"
                    style={[typography.body, { padding: 12, color: c.ink }]}
                    placeholder="Số ngày lặp lại"
                    value={d.interval ? String(d.interval) : ''}
                    onChangeText={(v) =>
                      patch({
                        interval: Number(v.replace(/\D/g, '').slice(0, 4)),
                      })
                    }
                  />
                )}
                {planning && (
                  <Choice
                    label="Nhắc trước"
                    items={reminders}
                    value={reminders[reminderDays.indexOf(reminder)]}
                    choose={(v) =>
                      setReminder(reminderDays[reminders.indexOf(v)])
                    }
                  />
                )}
                {planning ? (
                  <AppText variant="caption" color={c.link}>
                    Nhắc trong ứng dụng. Chỉ tính vào thu chi khi xác nhận.
                  </AppText>
                ) : (
                  !original &&
                  d.frequency !== frequencies[0] && (
                    <AppText variant="caption" color={c.amber}>
                      Ghi nhận giao dịch này và lên lịch cho lần tiếp theo.
                    </AppText>
                  )
                )}
                <FormInput
                  accessibilityLabel={
                    planning ? 'Tên khoản định kỳ' : 'Ghi chú'
                  }
                  placeholder={planning ? 'Tên khoản định kỳ' : 'Ghi chú'}
                  placeholderTextColor={c.sub}
                  maxLength={160}
                  style={[typography.label, { minHeight: 52, color: c.ink }]}
                  value={d.title}
                  onChangeText={(title) => patch({ title })}
                />
                {!photo && !planning && (
                  <Images
                    images={d.images}
                    change={(images) => patch({ images })}
                  />
                )}
              </AppCard>
            </>
          )}
        </Page>
        <View
          style={[
            s.page,
            { backgroundColor: c.card, paddingBottom: 10, gap: 4 },
          ]}
        >
          <AppText
            variant="caption"
            color={c.sub}
            style={{
              textAlign: 'center',
              color: error && d.amount ? c.negative : c.sub,
            }}
          >
            {error && d.amount ? error : storageLabel}
          </AppText>
          <AppButton
            disabled={blocked}
            onPress={() => {
              Keyboard.dismiss();
              if (photo || assisted || duplicate || (transfer && !planning))
                show(true);
              else save();
            }}
          >
            {planning
              ? 'Lưu lịch'
              : photo || assisted
                ? 'Kiểm tra giao dịch'
                : original
                  ? 'Lưu thay đổi'
                  : 'Lưu giao dịch'}
          </AppButton>
        </View>
        {limited && (
          <PremiumSheet feature="schedules" close={() => limit(false)} />
        )}
        {review && (
          <Sheet title="Kiểm tra giao dịch" close={() => show(false)}>
            {duplicate && (
              <AppText variant="value" color={c.amber}>
                Có thể bị trùng với “{duplicate.title}” cùng ngày, ví và số
                tiền.
              </AppText>
            )}
            <AppText variant="strong">{build(d, d.id).title}</AppText>
            <Summary entry={build(d, d.id)} hidden={hidden} />
            <AppButton onPress={save}>
              {duplicate ? 'Vẫn lưu giao dịch' : 'Xác nhận lưu'}
            </AppButton>
            <Action
              style={[s.center, { minHeight: 44 }]}
              onPress={() => show(false)}
            >
              <AppText color={c.link}>Chỉnh sửa</AppText>
            </Action>
          </Sheet>
        )}
      </KeyboardArea>
    </SafeAreaView>
  );
}
