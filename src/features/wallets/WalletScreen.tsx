import { usePremium } from '../../services/accountState';
import { colors as swatches } from '../../theme';
import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppButton,
  AppCard,
  AppText,
  Page,
  Icon,
  OceanCard,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { useColors } from '../../theme/Appearance';
import { useSession, actions, useAppDispatch } from '../../store';
import { money } from '../../services/ledger';
import { dateLabel } from '../../services/cycle';
import {
  balances,
  freeWalletLimit,
  walletLimitReached,
  kinds,
  walletTotals,
  type Wallet,
} from '../../services/wallets';
import { WalletIcon } from './WalletIcon';
import { WalletEditor } from './WalletEditor';
import { WalletDetails } from './WalletDetails';
type Panel = { type: 'details' | 'edit'; id: string };
export function WalletScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'Wallets'>) {
  const premium = usePremium();
  const c = useColors();
  const { accounts, entries, today, hidden } = useSession((s) => s);
  const dispatch = useAppDispatch();
  const [panel, set] = useState<Panel | null>(null);
  const [showLimit, setShowLimit] = useState(false);
  const [inactive, filter] = useState(false);
  const all = balances(accounts, entries, today);
  const { net, assets, debt } = walletTotals(all);
  const active = all.filter((w) => w.active);
  const rows = all.filter((w) => w.active !== inactive);
  const selected = all.find((w) => w.id === panel?.id);
  const initial: Wallet = accounts.find((w) => w.id === panel?.id) ?? {
    id: 'wallet-' + accounts.length,
    initial: 0,
    active: true,
    color: swatches.primary,
    icon: 'bank',
    kind: 'bank',
    name: '',
  };
  const close = () => set(null);
  function transfer(source?: string) {
    close();
    navigation.navigate('Add', { transfer: true, fromWallets: true, source });
  }
  return (
    <SafeAreaView edges={['bottom']} style={s.flex}>
      <Page>
        <View style={s.row}>
          <Action
            accessibilityLabel="Quay lại"
            onPress={() => navigation.goBack()}
            style={[s.center, { width: 40, height: 44 }]}
          >
            <AppText variant="hero" color={c.link}>
              ‹
            </AppText>
          </Action>
          <AppText variant="title" style={s.flex}>
            Quản lý ví
          </AppText>
          <Action
            accessibilityLabel={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'}
            style={[s.center, { width: 44, height: 44 }]}
            onPress={() => dispatch(actions.togglePrivacy())}
          >
            <Icon name="eye" />
          </Action>
        </View>
        <OceanCard style={{ minHeight: 164, gap: 6 }}>
          <AppText color={c.seaFoam} variant="small">
            SỐ DƯ RÒNG
          </AppText>
          <AppText
            variant="hero"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ width: '68%', fontSize: 26 }}
            color={c.onAction}
          >
            {money(net, hidden)}
          </AppText>
          <AppText color={c.onAction} variant="caption">
            Đến ngày {dateLabel(today)}
          </AppText>
          <View
            style={[
              s.row,
              {
                marginTop: 6,
                borderTopWidth: 1,
                borderColor: c.glass,
                paddingTop: 9,
              },
            ]}
          >
            {[assets, debt].map((value, i) => (
              <View key={i} style={s.flex}>
                <AppText variant="caption" color={c.onAction}>
                  {i ? 'Tổng dư nợ' : 'Tổng tài sản'}
                </AppText>
                <AppText
                  variant="strong"
                  color={c.onAction}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {money(value, hidden)}
                </AppText>
              </View>
            ))}
          </View>
        </OceanCard>
        <AppText variant="caption" color={c.sub}>
          {premium
            ? 'Premium · Không giới hạn ví'
            : active.length > freeWalletLimit
              ? 'Bạn vẫn có thể dùng các ví cũ. Gói miễn phí giới hạn 2 ví khi thêm hoặc bật lại ví.'
              : 'Gói miễn phí · Đang dùng ' +
                active.length +
                '/' +
                freeWalletLimit +
                ' ví'}
        </AppText>
        <AppCard style={{ paddingHorizontal: 6, paddingVertical: 6 }}>
          <View style={s.row}>
            {[
              'Đang dùng · ' + active.length,
              'Đã ngừng · ' + (all.length - active.length),
            ].map((label, i) => (
              <Action
                key={i}
                accessibilityState={{ selected: !!i === inactive }}
                style={[
                  s.flex,
                  s.center,
                  {
                    minHeight: 42,
                    borderRadius: 14,
                    backgroundColor: !!i === inactive ? c.action : c.card,
                  },
                ]}
                onPress={() => filter(!!i)}
              >
                <AppText
                  variant="value"
                  color={!!i === inactive ? c.onAction : c.sub}
                >
                  {label}
                </AppText>
              </Action>
            ))}
          </View>
        </AppCard>
        <AppCard>
          {!rows.length && (
            <AppText
              style={{ paddingVertical: 18, textAlign: 'center' }}
              color={c.sub}
            >
              Chưa có ví ngừng sử dụng.
            </AppText>
          )}
          {rows.map((w) => (
            <Action
              key={w.id}
              accessibilityLabel={'Mở ví ' + w.name}
              onPress={() => set({ id: w.id, type: 'details' })}
              style={[
                s.row,
                {
                  gap: 10,
                  minHeight: 66,
                  borderBottomWidth: 1,
                  borderColor: c.line,
                },
              ]}
            >
              <WalletIcon color={w.color} icon={w.icon} />
              <View style={s.flex}>
                <AppText variant="value" numberOfLines={2}>
                  {w.name}
                </AppText>
                <AppText variant="caption" color={c.sub}>
                  {w.balance < 0
                    ? 'Dư nợ'
                    : w.kind === 'bank'
                      ? 'Ngân hàng'
                      : w.name === kinds[w.kind]
                        ? 'Đang dùng'
                        : kinds[w.kind]}
                </AppText>
              </View>
              <AppText
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ maxWidth: '45%' }}
                variant="value"
                color={w.balance < 0 ? c.negative : c.ink}
              >
                {money(w.balance, hidden)}
              </AppText>
              <Icon name="right" />
            </Action>
          ))}
        </AppCard>
        <AppText variant="caption" color={c.sub}>
          Số dư ròng gồm cả ví đã ngừng sử dụng. Chuyển giữa ví không làm thay
          đổi tổng thu chi.
        </AppText>
      </Page>
      <View
        style={[
          s.page,
          s.row,
          { paddingBottom: 10, backgroundColor: c.card, gap: 10 },
        ]}
      >
        <Action
          style={[
            s.center,
            s.flex,
            { minHeight: 52, backgroundColor: c.sky, borderRadius: 12 },
          ]}
          onPress={() =>
            walletLimitReached(accounts, premium)
              ? setShowLimit(true)
              : set({ type: 'edit', id: '' })
          }
        >
          <AppText variant="value" color={c.link}>
            ＋ Thêm ví
          </AppText>
        </Action>
        <AppButton disabled={active.length < 2} onPress={() => transfer()}>
          Chuyển giữa ví
        </AppButton>
      </View>
      {showLimit && (
        <Sheet title="Giới hạn ví miễn phí" close={() => setShowLimit(false)}>
          <AppText>
            Gói miễn phí cho phép dùng cùng lúc 2 ví và chuyển tiền giữa hai ví.
          </AppText>
          <AppText color={c.sub}>
            Bạn có thể đổi tên ví hiện có. Để thêm ví mới, hãy chọn “Ngừng sử
            dụng” trong chi tiết ví cho đến khi còn một ví đang dùng. Số dư và
            lịch sử vẫn được giữ lại.
          </AppText>
          <AppButton
            onPress={() => {
              filter(false);
              setShowLimit(false);
            }}
          >
            Xem ví đang dùng
          </AppButton>
        </Sheet>
      )}
      {panel && (
        <Sheet
          title={
            panel.type === 'details'
              ? initial.name
              : selected
                ? 'Chỉnh sửa ví'
                : 'Thêm ví'
          }
          close={close}
        >
          {panel.type === 'edit' ? (
            hidden ? (
              <AppButton onPress={() => dispatch(actions.togglePrivacy())}>
                Hiện số tiền để chỉnh sửa
              </AppButton>
            ) : (
              <WalletEditor
                initial={initial}
                change={selected ? selected.balance - initial.initial : 0}
                close={() => {
                  filter(!initial.active);
                  close();
                }}
              />
            )
          ) : (
            selected && (
              <WalletDetails
                item={initial}
                dismiss={close}
                balance={selected.balance}
                edit={() => set({ ...panel, type: 'edit' })}
                transfer={() => transfer(initial.id)}
                close={() => {
                  filter(initial.active);
                  close();
                }}
              />
            )
          )}
        </Sheet>
      )}
    </SafeAreaView>
  );
}
