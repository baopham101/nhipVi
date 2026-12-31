import { FormInput } from '../../components/KeyboardForm';
import { useState } from 'react';
import { View } from 'react-native';
import {
  Action,
  AppButton,
  AppText,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { cycleFor, dateLabel } from '../../services/cycle';
import { money } from '../../services/ledger';
import {
  progress,
  saved,
  validGoal,
  type Goal,
  type Contribution,
} from '../../services/savings';
import { actions, useAppDispatch, useSession } from '../../store';
import { useColors } from '../../theme/Appearance';
import { typography } from '../../theme';
import { CurrencyInput } from '../dashboard/Controls';
import { DateField } from '../transactions/Fields';

interface Props {
  goal?: Goal;
  close: () => void;
}
type Mode = 'history' | 'edit' | 'add' | 'delete';
const newId = () =>
  Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);

export function GoalSheet({ goal, close }: Props) {
  const c = useColors();
  const [mode, set] = useState<Mode>(goal ? 'history' : 'edit');
  const [item, select] = useState<Contribution>();
  const dispatch = useAppDispatch();
  const hidden = useSession((state) => state.hidden);
  const back = () => (goal ? set('history') : close());
  function save(value: Goal) {
    if (validGoal(value) && dispatch(actions.saveGoal(value))) close();
  }
  if (!goal || mode === 'edit' || mode === 'add')
    return (
      <GoalForm goal={goal} adding={mode === 'add'} save={save} close={back} />
    );
  if (mode === 'delete')
    return (
      <Sheet title={item ? 'Xóa khoản góp?' : 'Xóa mục tiêu?'} close={back}>
        <AppText>
          {item
            ? 'Khoản góp ' +
              money(item.amount, hidden) +
              ' ngày ' +
              dateLabel(item.date) +
              ' sẽ bị xóa khỏi lịch sử.'
            : 'Toàn bộ lịch sử góp tiền cho “' +
              goal.name +
              '” sẽ bị xóa.'}{' '}
          Bạn không thể hoàn tác.
        </AppText>
        <AppButton
          style={{ backgroundColor: c.destructive }}
          onPress={() => {
            if (item)
              save({
                ...goal,
                contributions: goal.contributions.filter(
                  (v) => v.id !== item.id,
                ),
              });
            else if (dispatch(actions.removeGoal(goal.id))) close();
          }}
        >
          Xác nhận xóa
        </AppButton>
        <Action style={[s.center, { minHeight: 44 }]} onPress={back}>
          <AppText variant="value">Hủy</AppText>
        </Action>
      </Sheet>
    );
  const amount = saved(goal);
  return (
    <Sheet title={goal.name} close={close}>
      <AppText variant="strong">
        Đã góp {money(amount, hidden)} / {money(goal.target, hidden)}
      </AppText>
      {amount < goal.target && (
        <AppButton onPress={() => set('add')}>Góp thêm</AppButton>
      )}
      <View style={[s.row, { justifyContent: 'space-between', minHeight: 44 }]}>
        <Action
          onPress={() =>
            hidden ? dispatch(actions.togglePrivacy()) : set('edit')
          }
        >
          <AppText color={c.link} variant="value">
            {hidden ? 'Hiện tiền để sửa' : 'Sửa mục tiêu'}
          </AppText>
        </Action>
        <Action
          onPress={() => {
            select(undefined);
            set('delete');
          }}
        >
          <AppText color={c.negative} variant="value">
            Xóa mục tiêu
          </AppText>
        </Action>
      </View>
      <AppText variant="strong">Lịch sử đóng góp</AppText>
      {!goal.contributions.length && (
        <AppText color={c.sub}>Chưa có khoản góp nào.</AppText>
      )}
      {[...goal.contributions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((v) => (
          <View
            key={v.id}
            style={[
              s.row,
              { borderTopWidth: 1, borderColor: c.line, paddingVertical: 8 },
            ]}
          >
            <View style={s.flex}>
              <AppText variant="value" color={c.positive}>
                {money(v.amount, hidden)}
              </AppText>
              <AppText variant="detail" color={c.sub}>
                {dateLabel(v.date)}
                {v.note ? ' · ' + v.note : ''}
              </AppText>
            </View>
            <Action
              accessibilityLabel={'Xóa khoản góp ngày ' + dateLabel(v.date)}
              style={[s.center, { minHeight: 44, minWidth: 44 }]}
              onPress={() => {
                select(v);
                set('delete');
              }}
            >
              <AppText variant="link" color={c.negative}>
                Xóa
              </AppText>
            </Action>
          </View>
        ))}
    </Sheet>
  );
}

interface FormProps extends Props {
  adding: boolean;
  save: (value: Goal) => void;
}
function GoalForm({ goal, adding, save, close }: FormProps) {
  const c = useColors();
  const { today, day, hidden } = useSession((state) => state);
  const [name, change] = useState(adding ? '' : (goal?.name ?? ''));
  const [amount, enter] = useState(adding ? 0 : (goal?.target ?? 0));
  const [date, pick] = useState(
    adding ? today : (goal?.deadline ?? cycleFor(today, day, 2).end),
  );
  const paid = goal ? saved(goal) : 0;
  const error = adding
    ? date > today
      ? 'Ngày góp không được sau hôm nay.'
      : amount > (goal?.target ?? 0) - paid
        ? 'Khoản góp vượt số tiền còn thiếu.'
        : ''
    : date < today
      ? 'Chọn hạn từ hôm nay trở đi.'
      : amount < paid
        ? 'Mục tiêu phải bằng hoặc lớn hơn số đã góp.'
        : '';
  const draft: Goal = {
    id: goal?.id ?? 'draft',
    name: name.trim(),
    target: amount,
    deadline: date,
    contributions: goal?.contributions ?? [],
  };
  const valid = !error && amount > 0 && (adding || validGoal(draft));
  const label = adding ? 'Ghi chú' : 'Tên mục tiêu';
  function submit() {
    if (!valid) return;
    if (adding && goal)
      save({
        ...goal,
        contributions: [
          { id: newId(), amount, date, note: name.trim() },
          ...goal.contributions,
        ],
      });
    else save({ ...draft, id: goal?.id ?? newId() });
  }
  return (
    <Sheet
      title={adding ? 'Góp thêm' : goal ? 'Sửa mục tiêu' : 'Mục tiêu mới'}
      close={close}
    >
      {adding && goal && (
        <AppText variant="value">
          {goal.name} · Còn thiếu {money(goal.target - paid, hidden)}
        </AppText>
      )}
      <FormInput
        accessibilityLabel={label}
        placeholder={
          adding
            ? 'Ghi chú (không bắt buộc)'
            : 'Tên mục tiêu, ví dụ Du lịch Đà Lạt'
        }
        value={name}
        maxLength={adding ? 160 : 50}
        onChangeText={change}
        placeholderTextColor={c.sub}
        style={[
          typography.label,
          {
            color: c.ink,
            padding: 14,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: c.line,
          },
        ]}
      />
      <CurrencyInput
        value={amount}
        change={enter}
        label={adding ? 'Số tiền góp' : 'Số tiền mục tiêu'}
      />
      <DateField
        label={adding ? 'Ngày góp' : 'Hạn mục tiêu'}
        date={date}
        today={today}
        choose={pick}
      />
      {!!error && <AppText color={c.negative}>{error}</AppText>}
      {!adding && valid && amount > paid && (
        <AppText color={c.positive} variant="value">
          Cần dành {money(progress(draft, today, day).perCycle, hidden)} mỗi kỳ
          lương
        </AppText>
      )}
      <AppButton disabled={!valid} onPress={submit}>
        {adding ? 'Ghi nhận khoản góp' : 'Lưu mục tiêu'}
      </AppButton>
    </Sheet>
  );
}
