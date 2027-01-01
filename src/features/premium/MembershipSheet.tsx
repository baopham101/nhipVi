import { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import {
  Action,
  AppButton,
  AppText,
  OceanCard,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { useAccount } from '../../services/accountState';
import { dateLabel, localDate } from '../../services/cycle';
import { membership } from '../../services/entitlement';
import { refreshPlan, store } from '../../services/playStore';
import { useColors } from '../../theme/Appearance';

const notes = {
  renewing:
    'Google Play sẽ tự động gia hạn. Bạn có thể hủy bất cứ lúc nào và dùng đến hết kỳ đã thanh toán.',
  cancelled:
    'Bạn vẫn dùng được Premium đến hết thời hạn bên dưới. Gói sẽ không tự gia hạn.',
  grace:
    'Bạn vẫn dùng được Premium trong thời gian ân hạn. Hãy kiểm tra phương thức thanh toán trên Google Play.',
  expired:
    'Bạn đang dùng gói miễn phí. Các ví, giao dịch và ngân sách đã tạo vẫn được giữ nguyên.',
  unverified: 'Kết nối mạng rồi chọn “Kiểm tra lại gói”. Bạn vẫn có thể ghi thu chi ngoại tuyến.',
  lifetime: 'Bạn đã thanh toán một lần. Gói này không có ngày hết hạn.',
  manual: 'Tài khoản của bạn được cấp quyền Premium trực tiếp từ Nhịp Ví.',
  active:
    'Bạn đang sử dụng Premium. Kiểm tra lại gói để xem thông tin gia hạn mới nhất.',
  free: 'Bạn đang dùng gói miễn phí.',
};
export const statusLabels = {
  renewing: 'Đang tự động gia hạn',
  cancelled: 'Đã hủy gia hạn',
  grace: 'Cần kiểm tra thanh toán',
  expired: 'Đã hết hạn',
  unverified: 'Cần xác minh lại',
  lifetime: 'Trọn đời',
  manual: 'Được cấp Premium',
  active: 'Đang sử dụng',
  free: 'So sánh với gói miễn phí',
};
function timeLabel(value: string) {
  const date = new Date(value);
  const clock = new Date(date.getTime() + 7 * 3600000)
    .toISOString()
    .slice(11, 16);
  return clock + ' · ' + dateLabel(localDate(date));
}
interface Props {
  close: () => void;
  compare: () => void;
  upgrade: () => void;
}
export function MembershipSheet({ close, compare, upgrade }: Props) {
  const c = useColors();
  const { account, premium, operation, message } = useAccount();
  const [failed, setFailed] = useState(false);
  const state = membership(account, premium);
  const kind = account?.premiumKind;
  const plan =
    state === 'lifetime'
      ? 'Trọn đời'
      : kind === 'monthly'
        ? 'Hằng tháng'
        : kind === 'yearly'
          ? 'Hằng năm'
          : state === 'manual'
            ? 'Cấp trực tiếp'
            : '';
  const subscription =
    store && premium && state !== 'manual' && state !== 'lifetime';
  const warning =
    state === 'cancelled' || state === 'grace' || state === 'unverified';
  const color = warning ? c.amber : premium ? c.positive : c.sub;
  useEffect(() => {
    if (!store) return;
    void refreshPlan();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refreshPlan();
    });
    return () => sub.remove();
  }, []);
  async function manage() {
    setFailed(false);
    try {
      await Linking.openURL(
        'https://play.google.com/store/account/subscriptions?sku=nhipvi_premium&package=com.nhipvi.app',
      );
    } catch {
      setFailed(true);
    }
  }
  return (
    <Sheet title="Quản lý Premium" close={close}>
      <OceanCard
        compact
        style={{
          minHeight: 122,
          paddingRight: '34%',
          justifyContent: 'center',
          gap: 5,
        }}
      >
        <AppText color={c.sunshine} variant="value">
          ✦ NHỊP VÍ PREMIUM
        </AppText>
        <AppText color={c.onAction} variant="title">
          {plan || (state === 'expired' ? 'Đã hết hạn' : 'Quyền thành viên')}
        </AppText>
        <AppText color={c.seaFoam} variant="detail">
          {premium
            ? 'Không quảng cáo · Không giới hạn ví'
            : state === 'expired'
              ? 'Gói hiện tại · Miễn phí'
              : 'Kiểm tra quyền lợi'}
        </AppText>
      </OceanCard>
      <View
        style={{
          borderRadius: 16,
          borderWidth: 1,
          borderColor: c.line,
          padding: 16,
          gap: 10,
        }}
      >
        <View style={[s.row, { gap: 8 }]}>
          <View
            style={{
              width: 9,
              height: 9,
              borderRadius: 5,
              backgroundColor: color,
            }}
          />
          <AppText variant="strong" style={s.flex} color={color}>
            {statusLabels[state]}
          </AppText>
        </View>
        <AppText variant="detail" color={c.sub}>
          {notes[state]}
        </AppText>
        {premium && account?.premiumUntil && state !== 'lifetime' && (
          <View
            style={{
              borderTopWidth: 1,
              borderColor: c.line,
              paddingTop: 12,
              gap: 4,
            }}
          >
            <AppText variant="caption" color={c.sub}>
              {state === 'renewing'
                ? 'Gia hạn dự kiến'
                : state === 'grace'
                  ? 'Ân hạn dự kiến đến'
                  : 'Sử dụng đến'}{' '}
              · Giờ Việt Nam
            </AppText>
            <AppText variant="section">
              {timeLabel(account.premiumUntil)}
            </AppText>
          </View>
        )}
      </View>
      {subscription && (
        <AppButton onPress={manage}>Quản lý trên Google Play</AppButton>
      )}
      {failed && (
        <AppText color={c.amber} variant="detail">
          Mở CH Play → Ảnh đại diện → Thanh toán và gói thuê bao → Gói thuê bao.
        </AppText>
      )}
      {state === 'expired' && store && (
        <AppButton onPress={upgrade}>Đăng ký lại Premium</AppButton>
      )}
      <Action style={[s.row, { minHeight: 46 }]} onPress={compare}>
        <AppText variant="value" style={s.flex}>
          Xem quyền lợi Premium
        </AppText>
        <AppText color={c.link} variant="section">
          ›
        </AppText>
      </Action>
      {store && (
        <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 8 }}>
          <Action
            style={[s.center, { minHeight: 44 }]}
            disabled={!!operation}
            onPress={() => void refreshPlan()}
          >
            <AppText color={c.link} variant="value">
              {operation ? 'Đang kiểm tra…' : 'Kiểm tra lại gói'}
            </AppText>
          </Action>
          {!!message && (
            <AppText variant="detail" color={c.amber}>
              {message}
            </AppText>
          )}
        </View>
      )}
    </Sheet>
  );
}
