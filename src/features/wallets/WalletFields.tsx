import { AppText } from '../../components/common';
import { money } from '../../services/ledger';
import type { Draft } from '../../services/transactions';
import { walletName, type balances } from '../../services/wallets';
import { Choice } from '../transactions/Fields';
import { useColors } from '../../theme/Appearance';

interface Props {
  draft: Draft;
  available: ReturnType<typeof balances>;
  hidden: boolean;
  patch: (v: Partial<Draft>) => void;
}
export function WalletFields({ draft: d, available, hidden, patch }: Props) {
  const c = useColors();
  const active = available.filter((w) => w.active);
  const transfer = d.type === 'transfer';
  const recipients = active.filter((w) => w.id !== d.wallet);
  function select(
    list: typeof active,
    id: string,
    label: string,
    choose: (id: string) => void,
  ) {
    return (
      <Choice
        label={label}
        value={id ? walletName(available, id) : 'Chọn ví'}
        items={list.map((w) => w.name)}
        details={list.map((w) => money(w.balance, hidden))}
        choose={(name) => choose(list.find((w) => w.name === name)!.id)}
      />
    );
  }
  const source = active.find((w) => w.id === d.wallet);
  const target = recipients.find((w) => w.id === d.destination);
  return (
    <>
      {select(
        active,
        d.wallet,
        transfer ? 'Ví chuyển' : 'Ví giao dịch',
        (wallet) =>
          patch({
            wallet,
            destination: wallet === d.destination ? d.wallet : d.destination,
          }),
      )}
      {transfer &&
        (recipients.length ? (
          select(recipients, d.destination, 'Ví nhận', (destination) =>
            patch({ destination }),
          )
        ) : (
          <AppText color={c.negative}>
            Thêm hoặc bật một ví khác trong Quản lý ví.
          </AppText>
        ))}
      {transfer &&
        source &&
        target &&
        d.amount > 0 &&
        source.balance >= d.amount && (
          <AppText
            variant="detail"
            color={c.link}
            style={{ paddingVertical: 8 }}
          >
            Sau khi chuyển · {source.name}{' '}
            {money(source.balance - d.amount, hidden)} → {target.name}{' '}
            {money(target.balance + d.amount, hidden)}
          </AppText>
        )}
    </>
  );
}
