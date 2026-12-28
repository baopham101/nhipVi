import { walletName } from '../../services/wallets';
import { lookup } from '../../services/categories';

import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppButton,
  AppText,
  styles as s,
} from '../../components/common';
import { dateLabel } from '../../services/cycle';
import { money, type Entry } from '../../services/ledger';
import { types } from '../../services/transactions';
import { actions, useAppDispatch, useSession } from '../../store';
import { useColors } from '../../theme/Appearance';
import { Images } from './Images';
interface Props {
  entry: Entry;
  hidden: boolean;
  close: () => void;
  fromWallets?: boolean;
  deleting?: boolean;
}
export function Summary({ entry, hidden }: Omit<Props, 'close'>) {
  const accounts = useSession((s) => s.accounts);
  const catalog = useSession((s) => s.catalog);
  return (
    <>
      <AppText variant="title">{money(entry.amount, hidden)}</AppText>
      <AppText>
        {types[entry.type]} · {dateLabel(entry.date)}
      </AppText>
      {entry.type !== 'transfer' && (
        <AppText>Danh mục · {lookup(catalog, entry.category).name}</AppText>
      )}
      <AppText>
        {walletName(accounts, entry.wallet)}
        {entry.destination
          ? ' → ' + walletName(accounts, entry.destination)
          : ''}
      </AppText>
      {entry.frequency && (
        <AppText>
          {entry.interval ? 'Mỗi ' + entry.interval + ' ngày' : entry.frequency}
        </AppText>
      )}
      {!!entry.images?.length && !hidden && <Images images={entry.images} />}
    </>
  );
}
export function Details({
  entry,
  hidden,
  close,
  fromWallets,
  deleting = false,
}: Props) {
  const c = useColors();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<BottomTabNavigationProp<Tabs>>();
  const [confirm, set] = useState(deleting);
  return (
    <>
      <Summary entry={entry} hidden={hidden} />
      {confirm ? (
        <>
          <AppText variant="strong">Xóa giao dịch này?</AppText>
          <AppText>Thao tác này không thể hoàn tác.</AppText>
          <AppButton
            style={{ backgroundColor: c.destructive }}
            onPress={() => {
              if (!dispatch(actions.remove(entry.id))) return;
              close();
            }}
          >
            Xác nhận xóa
          </AppButton>
          <Action
            style={[s.center, { minHeight: 44 }]}
            onPress={() => (deleting ? close() : set(false))}
          >
            <AppText color={c.link}>Giữ lại</AppText>
          </Action>
        </>
      ) : (
        <>
          <AppButton
            onPress={() => {
              close();
              navigation.navigate('Add', { id: entry.id, fromWallets });
            }}
          >
            Chỉnh sửa giao dịch
          </AppButton>
          <Action
            style={[s.center, { minHeight: 44 }]}
            onPress={() => set(true)}
          >
            <AppText color={c.negative}>Xóa giao dịch</AppText>
          </Action>
        </>
      )}
    </>
  );
}
