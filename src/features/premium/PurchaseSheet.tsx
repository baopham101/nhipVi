import { useEffect, useState, useRef } from 'react';
import { View } from 'react-native';
import { Sheet } from '../../components/Sheet';
import {
  Action,
  AppText,
  AppButton,
  OceanCard,
  styles as s,
} from '../../components/common';
import { useColors } from '../../theme/Appearance';
import {
  plans,
  savings,
  type PlanId,
  type Offer,
} from '../../services/billing';
import { store, purchase, loginForPurchase } from '../../services/playStore';
import { useAccount } from '../../services/accountState';

const messages: Record<string, string> = {
  disabled: 'Máy chủ chưa mở bán Premium.',
  busy: 'Đang kiểm tra giao dịch. Vui lòng thử lại sau.',
  pending:
    'Google Play đang xử lý thanh toán. Bạn có thể khôi phục sau khi thanh toán xong.',
  cancelled: 'Bạn đã hủy thanh toán.',
  owner: 'Giao dịch thuộc tài khoản khác. Hãy đăng nhập đúng tài khoản đã mua.',
  empty: 'Không tìm thấy giao dịch trên tài khoản Google Play này.',
};
interface Props {
  close: () => void;
  compare: () => void;
}
export function PurchaseSheet({ close, compare }: Props) {
  const c = useColors();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const { account, operation, message } = useAccount();
  const [id, select] = useState<PlanId>('yearly');
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, load] = useState(true);
  const [attempt, retry] = useState(0);
  const [busy, setBusy] = useState('');
  const [notice, show] = useState('');
  useEffect(() => {
    let live = true;

    store
      ?.plans()
      .catch(() => [])
      .then((list) => {
        if (live) {
          setOffers(list);
          load(false);
        }
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  const selected = offers.find((o) => o.id === id);
  const discount = savings(offers);
  const waiting = !!busy || !!operation;
  async function submit(restore = false) {
    if (waiting) return;
    show('');
    setBusy(
      !account
        ? 'Đang đăng nhập…'
        : restore
          ? 'Đang khôi phục…'
          : 'Đang kiểm tra với Google Play…',
    );
    try {
      if (!account) {
        await loginForPurchase();
        return;
      }
      if (!restore && !selected) return;
      const result = await purchase(
        restore ? undefined : selected,
        () => mounted.current,
      );
      show(messages[result] ?? 'Đã cập nhật quyền Premium.');
    } catch (error) {
      show(
        error instanceof Error && error.message === 'INTEGRITY'
          ? 'Chưa xác minh được ứng dụng hoặc thiết bị. Hãy cập nhật Nhịp Ví từ Google Play rồi chọn Khôi phục giao dịch mua.'
          : error instanceof Error && error.message === 'OWNER'
            ? messages.owner
            : 'Chưa xác minh được giao dịch. Nếu đã thanh toán, hãy chọn Khôi phục giao dịch mua.',
      );
    } finally {
      setBusy('');
    }
  }
  const action = {
    monthly: 'Đăng ký gói tháng',
    yearly: 'Đăng ký gói năm',
    lifetime: 'Mua trọn đời',
  }[id];
  const footer = (
    <View
      style={{
        paddingTop: 10,
        paddingHorizontal: 16,
        borderTopWidth: 1,
        borderColor: c.line,
        gap: 6,
      }}
    >
      {!!(notice || (!account && message)) && (
        <AppText
          accessibilityLiveRegion="polite"
          variant="detail"
          color={c.link}
        >
          {notice || message}
        </AppText>
      )}
      <AppButton
        disabled={waiting || (!!account && !selected)}
        onPress={() => void submit()}
      >
        {busy ||
          (operation
            ? 'Đang kiểm tra tài khoản…'
            : !account
              ? 'Đăng nhập Google để tiếp tục'
              : selected
                ? action + ' · ' + selected.price
                : 'Chưa có giá từ Google Play')}
      </AppButton>
      {account && (
        <Action
          disabled={waiting}
          style={[s.center, { minHeight: 44 }]}
          onPress={() => void submit(true)}
        >
          <AppText variant="value" color={c.link}>
            Khôi phục giao dịch mua
          </AppText>
        </Action>
      )}
    </View>
  );
  return (
    <Sheet title="Nhịp Ví Premium" close={close} footer={footer}>
      <OceanCard
        compact
        style={{
          minHeight: 125,
          justifyContent: 'center',
          gap: 6,
          paddingRight: '34%',
        }}
      >
        <AppText variant="value" color={c.seaFoam}>
          ✦ PREMIUM
        </AppText>
        <AppText variant="section" color={c.onAction}>
          {'Không giới hạn ví.\nKhông quảng cáo.'}
        </AppText>
      </OceanCard>
      {[
        'Thêm ngân sách, lịch định kỳ và mục tiêu không giới hạn',
        'Đọc ảnh hóa đơn không giới hạn',
        'So sánh chi tiết hai kỳ lương',
        'Xuất CSV để mở trong Excel',
      ].map((label) => (
        <View key={label} style={s.row}>
          <AppText
            variant="value"
            color={c.lagoon}
            style={{
              textAlign: 'center',
              borderRadius: 12,
              width: 23,
              backgroundColor: c.tint,
            }}
          >
            ✓
          </AppText>
          <AppText variant="detail" style={s.flex}>
            {label}
          </AppText>
        </View>
      ))}
      <AppText variant="section">Chọn gói của bạn</AppText>
      {plans.map((plan) => {
        const offer = offers.find((o) => o.id === plan.id);
        const active = id === plan.id;
        const detail =
          plan.id === 'monthly'
            ? 'Thanh toán mỗi tháng'
            : plan.id === 'lifetime'
              ? 'Chỉ thanh toán một lần'
              : offer?.currency === 'VND'
                ? 'Khoảng ' +
                  Math.round(offer.micros / 12000000).toLocaleString('vi-VN') +
                  'đ/tháng'
                : 'Thanh toán mỗi năm';
        return (
          <Action
            key={plan.id}
            disabled={waiting}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => {
              select(plan.id);
              show('');
            }}
            style={[
              s.row,
              {
                minHeight: 70,
                padding: 10,
                borderRadius: 16,
                borderWidth: active ? 2 : 1,
                borderColor: active ? c.link : c.line,
                backgroundColor: active ? c.tint : c.card,
              },
            ]}
          >
            <View
              style={{
                height: 18,
                width: 18,
                borderRadius: 9,
                borderWidth: active ? 6 : 1,
                borderColor: active ? c.link : c.sub,
              }}
            />
            <View style={s.flex}>
              <View style={[s.row, { flexWrap: 'wrap', gap: 4 }]}>
                <AppText variant="strong">{plan.label}</AppText>
                {plan.id === 'yearly' && discount > 0 && (
                  <AppText variant="caption" color={c.lagoon}>
                    Tiết kiệm {discount}%
                  </AppText>
                )}
              </View>
              <AppText variant="caption" color={c.sub}>
                {detail}
              </AppText>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              {!offer && (
                <AppText variant="caption" color={c.sub}>
                  Giá dự kiến
                </AppText>
              )}
              <AppText variant="strong" color={active ? c.link : undefined}>
                {offer?.price ?? plan.example}
              </AppText>
            </View>
          </Action>
        );
      })}
      <AppText variant="caption" color={c.sub} style={{ textAlign: 'center' }}>
        {id === 'lifetime'
          ? 'Thanh toán một lần, không gia hạn.'
          : 'Gói tự động gia hạn mỗi ' +
            (id === 'yearly' ? 'năm' : 'tháng') +
            '. Bạn có thể hủy gia hạn trong Google Play.'}
      </AppText>
      {!selected && (
        <Action
          disabled={loading || waiting}
          onPress={() => {
            load(true);
            retry(attempt + 1);
          }}
          style={s.center}
        >
          <AppText color={c.link} variant="detail">
            {loading
              ? 'Đang tải giá…'
              : 'Gói chưa có trên Google Play · Thử lại'}
          </AppText>
        </Action>
      )}
      <Action
        disabled={waiting}
        onPress={compare}
        style={[s.center, { minHeight: 44 }]}
      >
        <AppText variant="value" color={c.link}>
          So sánh hai gói
        </AppText>
      </Action>
    </Sheet>
  );
}
