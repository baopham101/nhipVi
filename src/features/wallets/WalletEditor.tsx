import { usePremium } from '../../services/accountState';
import { FormInput } from '../../components/KeyboardForm';
import { useState } from 'react';
import { View } from 'react-native';
import {
  AppText,
  Action,
  AppButton,
  styles as s,
} from '../../components/common';
import { CurrencyInput } from '../dashboard/Controls';
import { WalletIcon } from './WalletIcon';
import { useColors } from '../../theme/Appearance';
import { colors as swatches, typography } from '../../theme';
import { actions, useAppDispatch, useSession } from '../../store';
import {
  walletProblem,
  kinds,
  walletIcons,
  type Wallet,
  type Kind,
  type WalletIcon as Symbol,
} from '../../services/wallets';
import { money } from '../../services/ledger';

interface Props {
  initial: Wallet;
  change: number;
  close: () => void;
}
export function WalletEditor({ initial, change, close }: Props) {
  const premium = usePremium();
  const c = useColors();
  const accounts = useSession((s) => s.accounts);
  const existing = accounts.some((w) => w.id === initial.id);
  const dispatch = useAppDispatch();
  const [item, set] = useState(initial);
  const error = walletProblem(accounts, item, premium);
  const credit = item.kind === 'credit';
  const palette = [
    swatches.primary,
    swatches.action,
    swatches.positive,
    swatches.negative,
    swatches.amber,
    swatches.categories.education,
    swatches.categories.home,
    swatches.categories.travel,
    swatches.categories.investment,
    swatches.categories.entertainment,
    swatches.categories.coffee,
    swatches.categories.shopping,
  ];
  return (
    <>
      <View style={[s.row, { gap: 12 }]}>
        <WalletIcon icon={item.icon} color={item.color} />
        <FormInput
          accessibilityLabel="Tên ví"
          maxLength={36}
          placeholder="Tên ví"
          placeholderTextColor={c.sub}
          style={[
            s.flex,
            typography.body,
            {
              padding: 12,
              borderColor: c.line,
              borderWidth: 1,
              borderRadius: 12,
              color: c.ink,
            },
          ]}
          value={item.name}
          onChangeText={(name) => set({ ...item, name })}
        />
      </View>
      {!!item.name && !!error && (
        <AppText color={c.negative} variant="caption">
          {error}
        </AppText>
      )}
      <AppText variant="value">Loại ví</AppText>
      <View style={[s.row, { flexWrap: 'wrap', gap: 8 }]}>
        {(Object.keys(kinds) as Kind[]).map((kind) => (
          <Action
            key={kind}
            accessibilityState={{ selected: item.kind === kind }}
            onPress={() => {
              if (kind !== item.kind)
                set({
                  ...item,
                  kind,
                  icon: kind,
                  initial:
                    kind === 'credit'
                      ? -Math.abs(item.initial)
                      : Math.abs(item.initial),
                });
            }}
            style={[
              s.center,
              {
                width: '48%',
                minHeight: 44,
                borderRadius: 12,
                backgroundColor: item.kind === kind ? c.action : c.canvas,
              },
            ]}
          >
            <AppText
              variant="small"
              color={kind === item.kind ? c.onAction : c.ink}
            >
              {kinds[kind]}
            </AppText>
          </Action>
        ))}
      </View>
      <CurrencyInput
        label={credit ? 'Dư nợ ban đầu' : 'Số dư ban đầu'}
        value={Math.abs(item.initial)}
        change={(value) => set({ ...item, initial: credit ? -value : value })}
      />
      <AppText variant="detail" color={c.link}>
        Số dư hiện tại · {money(change + item.initial)}
      </AppText>
      <AppText variant="value">Biểu tượng</AppText>
      <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
        {(Object.keys(walletIcons) as Symbol[]).map((icon) => (
          <Action
            key={icon}
            accessibilityLabel={'Biểu tượng ' + walletIcons[icon]}
            accessibilityState={{ selected: item.icon === icon }}
            onPress={() => set({ ...item, icon })}
            style={{
              borderWidth: 2,
              borderColor: item.icon === icon ? c.primary : c.card,
              borderRadius: 15,
            }}
          >
            <WalletIcon icon={icon} color={item.color} />
          </Action>
        ))}
      </View>
      <AppText variant="value">Màu sắc</AppText>
      <View style={[s.row, { flexWrap: 'wrap', gap: 8 }]}>
        {palette.map((color, i) => (
          <Action
            key={color}
            accessibilityLabel={'Màu ví ' + (i + 1)}
            accessibilityState={{ selected: item.color === color }}
            onPress={() => set({ ...item, color })}
            style={[
              s.center,
              {
                width: 42,
                height: 42,
                borderRadius: 21,
                borderWidth: 2,
                borderColor: item.color === color ? c.action : c.card,
              },
            ]}
          >
            <View
              style={{
                width: 30,
                height: 30,
                borderRadius: 15,
                backgroundColor: color,
              }}
            />
          </Action>
        ))}
      </View>
      {existing && (
        <AppText variant="caption" color={c.sub}>
          Sửa số dư ban đầu sẽ cập nhật số dư ví, không tạo khoản thu hoặc chi.
        </AppText>
      )}
      <AppButton
        disabled={!!error}
        onPress={() => {
          if (!dispatch(actions.saveWallet(item))) return;
          close();
        }}
      >
        Lưu ví
      </AppButton>
    </>
  );
}
