import { membership } from '../../services/entitlement';
import { MembershipSheet } from './MembershipSheet';
import { PurchaseSheet } from './PurchaseSheet';
import { store } from '../../services/playStore';

import { useState } from 'react';
import { View } from 'react-native';
import {
  Action,
  AppButton,
  AppText,
  OceanCard,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { useAccount, usePremium } from '../../services/accountState';
import { dateLabel, localDate } from '../../services/cycle';
import {
  freeLimits as limits,
  type LimitedFeature,
} from '../../services/plans';
import { useColors } from '../../theme/Appearance';

const offers: Record<LimitedFeature, [string, string]> = {
  wallets: [
    'Thêm ví',
    'Bạn đang dùng ít nhất 2 ví. Hãy ngừng dùng một ví để thêm ví khác hoặc chọn Premium để quản lý nhiều ví hơn.',
  ],
  goals: [
    'Thêm mục tiêu tiết kiệm',
    'Gói miễn phí lưu được 2 mục tiêu. Bạn vẫn có thể góp tiền và xem lại lịch sử của các mục tiêu đã tạo.',
  ],
  schedules: [
    'Thêm lịch định kỳ',
    'Gói miễn phí lưu được 3 lịch, kể cả lịch tạm dừng. Để chỉ ghi giao dịch lần này, hãy chọn “Không lặp lại”.',
  ],
  budgets: [
    'Thêm ngân sách',
    'Gói miễn phí cho phép 2 ngân sách mỗi kỳ, tính cả ngân sách tổng. Hãy kiểm tra các hạn mức đang dùng và đã đặt cho kỳ sau.',
  ],
  comparison: [
    'So sánh chi tiết hai kỳ',
    'Xem thu nhập, chi tiêu và chênh lệch cùng thời điểm của hai kỳ lương. Báo cáo theo danh mục vẫn miễn phí.',
  ],
  csv: [
    'Xuất giao dịch ra CSV',
    'Mở dữ liệu giao dịch trong Excel hoặc Google Trang tính. Bạn vẫn có thể sao lưu và khôi phục sổ miễn phí.',
  ],
  ocr: [
    'Đã dùng hết lượt đọc ảnh',
    'Bạn có 5 lượt miễn phí mỗi tháng trên thiết bị. Bạn vẫn có thể nhập tay và đính kèm ảnh.',
  ],
};
const rows = [
  ['Ví đang dùng', limits.wallets],
  ['Ngân sách mỗi kỳ', limits.budgets],
  ['Lịch định kỳ', limits.schedules],
  ['Mục tiêu tiết kiệm', limits.goals],
  ['Đọc ảnh mỗi tháng', limits.ocr],
  ['So sánh chi tiết', '—', 'Có'],
  ['Xuất CSV', '—', 'Có'],
  ['Quảng cáo mẫu', 'Tùy chọn', 'Không'],
] as const;

export function PlanUsage({
  feature,
  count,
}: {
  feature: 'budgets' | 'goals' | 'schedules';
  count: number;
}) {
  const premium = usePremium();
  const c = useColors();
  if (premium) return null;
  const max = limits[feature];
  const unit = {
    budgets: 'ngân sách trong kỳ',
    schedules: 'lịch đã lưu',
    goals: 'mục tiêu đã lưu',
  }[feature];
  return (
    <AppText variant="caption" color={c.sub}>
      {count > max
        ? 'Bạn vẫn có thể dùng ' +
          count +
          ' ' +
          unit +
          '. Giới hạn miễn phí là ' +
          max +
          '.'
        : 'Miễn phí · ' + count + '/' + max + ' ' + unit}
    </AppText>
  );
}

export function PlanComparison() {
  const c = useColors();
  const { account, premium, demo } = useAccount();
  return (
    <>
      <OceanCard
        compact
        style={{
          minHeight: 104,
          gap: 5,
          justifyContent: 'center',
          paddingRight: '36%',
        }}
      >
        <AppText variant="value" color={c.seaFoam}>
          {premium ? 'Đang sử dụng' : 'Gói hiện tại · Miễn phí'}
        </AppText>
        <AppText variant="section" color={c.onAction}>
          Nhịp Ví Premium
        </AppText>
        <AppText variant="detail" color={c.onAction}>
          {demo
            ? 'Phiên Demo · Không gia hạn'
            : premium && account?.premiumUntil
              ? account.premiumUntil.startsWith('9999')
                ? 'Trọn đời'
                : 'Đến ' + dateLabel(localDate(new Date(account.premiumUntil)))
              : 'Thêm ví, thêm mục tiêu'}
        </AppText>
      </OceanCard>
      <View
        style={{
          borderRadius: 16,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: c.line,
        }}
      >
        {([['Tính năng', 'Miễn phí', 'Premium'], ...rows] as const).map(
          ([name, free, paid], i) => (
            <View
              key={name}
              style={[
                s.row,
                {
                  gap: 0,
                  borderTopWidth: i ? 1 : 0,
                  borderColor: c.line,
                  backgroundColor: i ? c.card : c.tint,
                },
              ]}
            >
              <AppText
                variant={i ? 'detail' : 'value'}
                style={{ flex: 1.6, paddingHorizontal: 8, paddingVertical: 11 }}
              >
                {name}
              </AppText>
              <AppText
                variant="detail"
                color={c.sub}
                style={{ flex: 0.9, textAlign: 'center' }}
              >
                {free}
              </AppText>
              <View
                style={[
                  s.center,
                  {
                    flex: 1.35,
                    backgroundColor: c.foam,
                    alignSelf: 'stretch',
                    padding: 6,
                  },
                ]}
              >
                <AppText
                  color={c.lagoon}
                  variant={i ? 'detail' : 'value'}
                  style={{ textAlign: 'center' }}
                >
                  {paid ?? 'Không giới hạn'}
                </AppText>
              </View>
            </View>
          ),
        )}
      </View>
      <AppText variant="detail" color={c.sub}>
        Cả hai gói đều có nhập giao dịch, chuyển tiền giữa ví, kỳ lương tùy
        chỉnh, báo cáo cơ bản và sao lưu. Dữ liệu cũ được giữ khi hết hạn.
      </AppText>
      {!premium && (
        <AppText variant="detail" color={c.link}>
          {account
            ? 'Đã được cấp Premium? Vào Cài đặt → Kiểm tra gói để cập nhật.'
            : 'Đã có Premium? Đăng nhập bằng Google trong Cài đặt để dùng gói.'}{' '}
          {!store && 'Thiết bị này chưa hỗ trợ mua gói.'}
        </AppText>
      )}
    </>
  );
}

interface Props {
  feature?: LimitedFeature;
  close: () => void;
}
export function PremiumSheet({ feature, close }: Props) {
  const c = useColors();
  const { account, premium, completion } = useAccount();
  const status = membership(account, premium);
  const [detail, setDetail] = useState<'manage' | 'compare' | 'upgrade'>(
    'manage',
  );
  const management = !!account && (premium || (!feature && status !== 'free'));
  const [showBuy, buy] = useState(!feature);
  const [expanded, expand] = useState(!feature);
  if (completion) return null;
  if (management && (detail === 'manage' || (premium && detail === 'upgrade')))
    return (
      <MembershipSheet
        close={close}
        compare={() => {
          expand(true);
          buy(false);
          setDetail('compare');
        }}
        upgrade={() => {
          buy(true);
          setDetail('upgrade');
        }}
      />
    );
  if (store && !premium && showBuy)
    return (
      <PurchaseSheet
        close={close}
        compare={() => {
          expand(true);
          buy(false);
        }}
      />
    );
  return (
    <Sheet
      title={expanded || premium ? 'Quyền lợi của bạn' : 'Nhịp Ví Premium'}
      close={close}
    >
      {expanded || premium || !feature ? (
        <PlanComparison />
      ) : (
        <>
          <OceanCard
            compact
            style={{
              minHeight: 98,
              justifyContent: 'center',
              gap: 6,
              paddingRight: '36%',
            }}
          >
            <AppText color={c.seaFoam} variant="value">
              Quyền lợi Premium
            </AppText>
            <AppText color={c.onAction} variant="section">
              {offers[feature][0]}
            </AppText>
          </OceanCard>
          <AppText>{offers[feature][1]}</AppText>
          <AppButton onPress={() => expand(true)}>So sánh hai gói</AppButton>
        </>
      )}
      {store && !premium && (
        <AppButton
          onPress={() => {
            buy(true);
            setDetail('upgrade');
          }}
        >
          Xem các gói Premium
        </AppButton>
      )}
      <Action
        onPress={management ? () => setDetail('manage') : close}
        style={[s.center, { minHeight: 46 }]}
      >
        <AppText variant="value" color={c.link}>
          {expanded || premium ? 'Quay lại' : 'Để sau'}
        </AppText>
      </Action>
    </Sheet>
  );
}
