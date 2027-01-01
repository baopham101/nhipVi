import { fundingError, balances } from '../../services/wallets';
import { atLimit } from '../../services/plans';
import { hasPremium } from '../../services/accountState';
import { PremiumSheet, PlanUsage } from '../premium/PremiumSheet';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppCard,
  AppText,
  AppButton,
  Page,
  Icon,
  OceanCard,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { CategoryIcon } from '../../components/CategoryIcon';
import { TransactionItem } from '../../components/TransactionItem';
import { useColors } from '../../theme/Appearance';
import { useAppDispatch, useSession, actions } from '../../store';
import { dateLabel } from '../../services/cycle';
import { money } from '../../services/ledger';
import {
  advance,
  dueLabel,
  needsReminder,
  sortedSchedules,
  reminders,
  reminderDays,
  type Schedule,
} from '../../services/recurring';
import { Summary, Details } from '../transactions/Details';

type Props = BottomTabScreenProps<Tabs, 'Recurring'>;
export function RecurringScreen(props: Props) {
  return useIsFocused() ? <List {...props} /> : null;
}
function List({ route, navigation }: Props) {
  const c = useColors();
  const { schedules, entries, today, remindersEnabled, hidden } = useSession(
    (state) => state,
  );
  const dispatch = useAppDispatch();
  const [id, select] = useState(route.params?.id);
  const [notice, notify] = useState('');
  const active = sortedSchedules(schedules),
    paused = sortedSchedules(schedules, true);
  const [tab, switchTab] = useState(active.length ? 0 : paused.length ? 1 : 0);
  const history = entries.filter((e) => e.recurringId);
  const rows = tab === 1 ? paused : active;
  const selected = schedules.find((s) => s.template.id === id);
  const actual = history.find((e) => e.id === id);
  const close = () => select(undefined);
  function edit(id?: string) {
    if (!id && atLimit('schedules', schedules.length, hasPremium())) {
      limit(true);
      return;
    }
    close();
    navigation.setParams({ id: undefined });
    navigation.navigate('Add', { schedule: true, id });
  }
  const next = active[0]?.template;
  const [limited, limit] = useState(false);
  return (
    <SafeAreaView edges={['bottom']} style={s.flex}>
      <Page>
        <View style={s.row}>
          <Action
            accessibilityLabel="Quay lại"
            style={[s.center, { width: 38, height: 44 }]}
            onPress={() => navigation.goBack()}
          >
            <AppText variant="hero" color={c.link}>
              ‹
            </AppText>
          </Action>
          <AppText variant="section" style={s.flex}>
            Giao dịch định kỳ
          </AppText>
          <Action
            style={[s.center, { width: 42, height: 44 }]}
            accessibilityLabel={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'}
            onPress={() => dispatch(actions.togglePrivacy())}
          >
            <Icon name="eye" />
          </Action>
        </View>
        <OceanCard style={{ minHeight: 150, gap: 5 }}>
          <AppText variant="small" color={c.seaFoam}>
            {next ? 'HẠN GẦN NHẤT' : 'LỊCH THANH TOÁN'}
          </AppText>
          <AppText
            variant="title"
            numberOfLines={2}
            style={{ width: '65%' }}
            color={c.onAction}
          >
            {next?.title ?? 'Chưa có khoản sắp tới'}
          </AppText>
          {next ? (
            <>
              <AppText variant="title" color={c.onAction}>
                {money(next.amount, hidden)}
              </AppText>
              <AppText variant="label" color={c.onAction}>
                {dateLabel(next.date)} · {dueLabel(next.date, today)}
              </AppText>
            </>
          ) : (
            <AppText variant="label" color={c.onAction}>
              Thêm lịch để theo dõi thu chi.
            </AppText>
          )}
        </OceanCard>
        {!!notice && (
          <AppText accessibilityRole="alert" color={c.positive} variant="value">
            {notice}
          </AppText>
        )}
        <View
          style={[
            s.row,
            { backgroundColor: c.card, padding: 4, borderRadius: 15 },
          ]}
        >
          {['Sắp tới', 'Tạm dừng', 'Đã ghi nhận'].map((label, i) => (
            <Action
              key={label}
              accessibilityState={{ selected: tab === i }}
              onPress={() => {
                notify('');
                switchTab(i);
              }}
              style={[
                s.flex,
                s.center,
                {
                  minHeight: 44,
                  borderRadius: 12,
                  backgroundColor: tab === i ? c.action : c.card,
                },
              ]}
            >
              <AppText variant="link" color={tab === i ? c.onAction : c.sub}>
                {label}
              </AppText>
            </Action>
          ))}
        </View>
        {tab === 2
          ? history.map((e) => (
              <AppCard key={e.id}>
                <TransactionItem
                  entry={e}
                  hidden={hidden}
                  onPress={() => {
                    notify('');
                    select(e.id);
                  }}
                />
              </AppCard>
            ))
          : rows.map((item) => {
              const e = item.template;
              return (
                <Action
                  key={e.id}
                  onPress={() => {
                    notify('');
                    select(e.id);
                  }}
                >
                  <AppCard style={{ gap: 12 }}>
                    <View style={[s.row, { gap: 10 }]}>
                      <View
                        style={[
                          s.center,
                          {
                            width: 44,
                            height: 44,
                            backgroundColor: c.sky,
                            borderRadius: 14,
                          },
                        ]}
                      >
                        {e.title === 'Internet' ? (
                          <Icon name="wifi" />
                        ) : (
                          <CategoryIcon category={e.category} />
                        )}
                      </View>
                      <View style={s.flex}>
                        <AppText variant="strong" numberOfLines={2}>
                          {e.title}
                        </AppText>
                        <AppText variant="caption" color={c.sub}>
                          {e.interval
                            ? 'Mỗi ' + e.interval + ' ngày'
                            : e.frequency}
                        </AppText>
                      </View>
                      <AppText
                        numberOfLines={1}
                        style={{ maxWidth: '42%' }}
                        adjustsFontSizeToFit
                        variant="value"
                        color={e.type === 'income' ? c.positive : c.ink}
                      >
                        {money(e.amount, hidden)}
                      </AppText>
                      <Icon name="right" />
                    </View>
                    <View
                      style={[
                        s.row,
                        {
                          borderTopWidth: 1,
                          borderColor: c.line,
                          paddingTop: 10,
                        },
                      ]}
                    >
                      <AppText style={s.flex} variant="caption" color={c.sub}>
                        {dateLabel(e.date)}
                      </AppText>
                      <AppText
                        variant="small"
                        color={
                          remindersEnabled && needsReminder(item, today)
                            ? c.amber
                            : c.link
                        }
                      >
                        {item.paused ? 'Đã tạm dừng' : dueLabel(e.date, today)}
                      </AppText>
                    </View>
                  </AppCard>
                </Action>
              );
            })}
        {!(tab === 2 ? history : rows).length && (
          <AppCard style={[s.center, { gap: 12, paddingVertical: 28 }]}>
            <View
              style={[
                s.center,
                {
                  width: 72,
                  height: 72,
                  borderRadius: 25,
                  backgroundColor: c.tint,
                },
              ]}
            >
              <Icon name="calendar" style={{ transform: [{ scale: 1.6 }] }} />
            </View>
            <AppText variant="strong">
              {
                [
                  'Chưa có lịch sắp tới',
                  'Không có lịch tạm dừng',
                  'Chưa ghi nhận giao dịch',
                ][tab]
              }
            </AppText>
            {tab === 0 && (
              <AppText
                variant="detail"
                color={c.sub}
                style={{ textAlign: 'center' }}
              >
                Tạo lịch cho tiền lương, hóa đơn hoặc tiền thuê nhà để được nhắc
                khi mở ứng dụng.
              </AppText>
            )}
          </AppCard>
        )}
        <AppText variant="caption" color={c.sub}>
          Chỉ các khoản đã xác nhận mới được tính vào thu chi. Quản lý lời nhắc
          trong Tiện ích.
        </AppText>
      </Page>
      <View style={[s.page, { backgroundColor: c.card, paddingBottom: 12 }]}>
        <PlanUsage feature="schedules" count={schedules.length} />
        <AppButton onPress={() => edit()}>＋ Thêm lịch định kỳ</AppButton>
      </View>
      {limited && (
        <PremiumSheet feature="schedules" close={() => limit(false)} />
      )}
      {selected && (
        <Manage
          item={selected}
          close={close}
          edit={() => edit(selected.template.id)}
          done={(message, index) => {
            notify(message);
            switchTab(index);
            close();
          }}
        />
      )}
      {actual && (
        <Sheet title={actual.title} close={close}>
          <Details entry={actual} close={close} hidden={hidden} />
        </Sheet>
      )}
    </SafeAreaView>
  );
}

interface ManageProps {
  item: Schedule;
  close: () => void;
  edit: () => void;
  done: (message: string, index: number) => void;
}
function Manage({ item, close, edit, done }: ManageProps) {
  const c = useColors();
  const { today, hidden, accounts, entries } = useSession((s) => s);
  const dispatch = useAppDispatch();
  const [step, set] = useState<'view' | 'delete' | 'pay'>('view');
  const e = item.template;
  const next = advance(item);
  const error = fundingError(balances(accounts, entries, today), e, hidden);
  const confirm =
    e.type === 'income'
      ? 'Đã nhận tiền'
      : e.type === 'transfer'
        ? 'Đã chuyển tiền'
        : 'Đã thanh toán';
  return (
    <Sheet title={e.title} close={close}>
      <Summary entry={e} hidden={hidden} />
      {step === 'view' ? (
        <>
          <AppText color={c.link}>
            {item.reminder === null
              ? 'Không nhắc'
              : 'Nhắc hạn · ' + reminders[reminderDays.indexOf(item.reminder)]}
          </AppText>
          {!!error && <AppText color={c.negative}>{error}</AppText>}
          {!item.paused && (
            <AppButton disabled={!!error} onPress={() => set('pay')}>
              {confirm}
            </AppButton>
          )}
          <View style={s.row}>
            <Action
              style={[
                s.center,
                s.flex,
                { minHeight: 48, backgroundColor: c.sky, borderRadius: 12 },
              ]}
              onPress={edit}
            >
              <AppText color={c.link}>Sửa lịch</AppText>
            </Action>
            <Action
              style={[
                s.center,
                s.flex,
                { minHeight: 48, backgroundColor: c.sky, borderRadius: 12 },
              ]}
              onPress={() => {
                if (!dispatch(actions.toggleSchedule(e.id))) return;
                done(
                  item.paused ? 'Đã tiếp tục lịch' : 'Đã tạm dừng lịch',
                  item.paused ? 0 : 1,
                );
              }}
            >
              <AppText color={c.link}>
                {item.paused ? 'Tiếp tục' : 'Tạm dừng lịch'}
              </AppText>
            </Action>
          </View>
          <Action
            style={[s.center, { minHeight: 44 }]}
            onPress={() => set('delete')}
          >
            <AppText color={c.negative}>Xóa lịch</AppText>
          </Action>
        </>
      ) : (
        <>
          {step === 'delete' ? (
            <>
              <AppText>
                Xóa lịch này? Các giao dịch đã ghi nhận vẫn được giữ lại.
              </AppText>
              <AppButton
                style={{ backgroundColor: c.destructive }}
                onPress={() => {
                  if (!dispatch(actions.deleteSchedule(e.id))) return;
                  done('Đã xóa lịch', 0);
                }}
              >
                Xác nhận xóa
              </AppButton>
            </>
          ) : (
            <>
              <AppText>
                Ghi nhận vào ngày {dateLabel(today)}.{' '}
                {next
                  ? 'Hạn tiếp theo là ' + dateLabel(next.template.date) + '.'
                  : 'Lịch kết thúc sau lần này.'}
              </AppText>
              <AppButton
                onPress={() => {
                  if (!dispatch(actions.pay({ id: e.id, due: e.date }))) return;
                  done('Đã ghi nhận ' + e.title, 2);
                }}
              >
                Xác nhận giao dịch
              </AppButton>
            </>
          )}
          <Action
            onPress={() => set('view')}
            style={[s.center, { minHeight: 44 }]}
          >
            <AppText color={c.link}>Hủy</AppText>
          </Action>
        </>
      )}
    </Sheet>
  );
}
