import { usePremium } from '../../services/accountState';
import { PlanComparison } from '../premium/PremiumSheet';
import { useState } from 'react';
import { View } from 'react-native';
import {
  Action,
  AppText,
  AppButton,
  styles as s,
} from '../../components/common';
import { useColors } from '../../theme/Appearance';
import { actions, useAppDispatch, useSession } from '../../store';
import { money, type Entry } from '../../services/ledger';
import { dateLabel } from '../../services/cycle';
import {
  kinds,
  movement,
  walletProblem,
  freeWalletLimit,
  walletName,
  type Wallet,
} from '../../services/wallets';
import { WalletIcon } from './WalletIcon';
import { Details } from '../transactions/Details';
interface Props {
  item: Wallet;
  balance: number;
  edit: () => void;
  transfer: () => void;
  close: () => void;
  dismiss: () => void;
}
export function WalletDetails({
  item,
  balance,
  edit,
  transfer,
  close,
  dismiss,
}: Props) {
  const premium = usePremium();
  const [compare, setCompare] = useState(false);
  const c = useColors();
  const { hidden, entries, accounts, schedules, today } = useSession((s) => s);
  const dispatch = useAppDispatch();
  const [confirm, ask] = useState(false);
  const [selected, select] = useState<Entry | null>(null);
  const updated = { ...item, active: !item.active };
  const error = walletProblem(accounts, updated, premium);
  const rows = entries
    .filter((e) => movement(e, item.id) !== 0)
    .sort((a, b) => b.date.localeCompare(a.date));
  const pending = schedules.filter(
    (s) => movement(s.template, item.id) !== 0,
  ).length;
  function toggle() {
    if (!dispatch(actions.saveWallet(updated))) return;
    close();
  }
  if (selected)
    return (
      <>
        <Action style={{ paddingVertical: 8 }} onPress={() => select(null)}>
          <AppText color={c.link}>‹ Về chi tiết ví</AppText>
        </Action>
        <AppText variant="strong">{selected.title}</AppText>
        <Details entry={selected} hidden={hidden} close={dismiss} fromWallets />
      </>
    );
  if (confirm)
    return (
      <>
        <AppText variant="strong">Ngừng sử dụng ví này?</AppText>
        <AppText>
          Ví sẽ ẩn khi nhập giao dịch mới. Số dư và lịch sử vẫn được giữ lại.
        </AppText>
        {!premium &&
          accounts.filter((w) => w.active).length > freeWalletLimit && (
            <AppText color={c.amber}>
              Sổ này có hơn 2 ví đang dùng. Nếu ngừng ví này, bạn chỉ có thể bật
              lại khi còn một ví đang dùng.
            </AppText>
          )}
        {!!pending && (
          <AppText color={c.amber}>
            Có {pending} lịch liên quan. Cần đổi ví hoặc bật lại ví trước khi
            xác nhận.
          </AppText>
        )}
        <AppButton onPress={toggle}>Xác nhận ngừng</AppButton>
        <Action
          style={[s.center, { minHeight: 44 }]}
          onPress={() => ask(false)}
        >
          <AppText color={c.link}>Hủy</AppText>
        </Action>
      </>
    );
  return (
    <>
      <View style={[s.row, { gap: 12 }]}>
        <WalletIcon icon={item.icon} color={item.color} />
        <AppText variant="strong" style={s.flex}>
          {kinds[item.kind]}
        </AppText>
        <Action onPress={edit} style={{ paddingVertical: 12 }}>
          <AppText variant="value" color={c.link}>
            Sửa ví
          </AppText>
        </Action>
      </View>
      {(
        [
          ['Số dư ban đầu', item.initial],
          ['Biến động', balance - item.initial],
          ['Số dư hiện tại', balance],
        ] as const
      ).map(([name, value]) => (
        <View key={name} style={s.row}>
          <AppText style={s.flex} color={c.sub}>
            {name}
          </AppText>
          <AppText variant="value" color={value < 0 ? c.negative : c.ink}>
            {money(value, hidden)}
          </AppText>
        </View>
      ))}
      {item.active && accounts.some((a) => a.active && a.id !== item.id) && (
        <AppButton onPress={transfer}>Chuyển từ ví này</AppButton>
      )}
      {error ? (
        <>
          <AppText color={c.sub}>{error}</AppText>
          {!premium && !item.active && (
            <Action
              onPress={() => setCompare(!compare)}
              style={[s.center, { minHeight: 44 }]}
            >
              <AppText color={c.link} variant="value">
                {compare ? 'Thu gọn' : 'Xem quyền lợi Premium'}
              </AppText>
            </Action>
          )}
          {compare && <PlanComparison />}
        </>
      ) : (
        <Action
          style={[s.center, { minHeight: 40 }]}
          onPress={() => (item.active ? ask(true) : toggle())}
        >
          <AppText variant="value" color={item.active ? c.negative : c.link}>
            {item.active ? 'Ngừng sử dụng' : 'Sử dụng lại'}
          </AppText>
        </Action>
      )}
      <AppText variant="strong">Lịch sử giao dịch ({rows.length})</AppText>
      {!rows.length && <AppText color={c.sub}>Ví chưa có giao dịch.</AppText>}
      {rows.map((e) => {
        const delta = movement(e, item.id);
        return (
          <Action
            key={e.id}
            style={[s.row, { minHeight: 52, gap: 8 }]}
            onPress={() => select(e)}
          >
            <View style={s.flex}>
              <AppText variant="value">{e.title}</AppText>
              <AppText variant="caption" color={c.sub}>
                {dateLabel(e.date)}
                {e.date > today ? ' · Chưa tính vào số dư' : ''}
                {e.type === 'transfer'
                  ? (delta > 0 ? ' · Từ ' : ' · Đến ') +
                    walletName(accounts, delta > 0 ? e.wallet : e.destination)
                  : ''}
              </AppText>
            </View>
            <AppText color={delta > 0 ? c.positive : c.ink} variant="value">
              {delta > 0 && !hidden ? '+' : ''}
              {money(delta, hidden)}
            </AppText>
          </Action>
        );
      })}
    </>
  );
}
