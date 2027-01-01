import { View } from 'react-native';
import { Sheet } from '../../components/Sheet';
import { SuccessMark } from '../../components/SuccessMark';
import { AppButton, AppText, styles } from '../../components/common';
import {
  publishAccount,
  type PremiumCompletion,
} from '../../services/accountState';
import { useColors } from '../../theme/Appearance';

interface Props {
  kind: PremiumCompletion;
}

export function PremiumSuccess({ kind }: Props) {
  const c = useColors();
  const dismiss = () => publishAccount({ completion: null });
  return (
    <Sheet title="Nhịp Ví Premium" close={dismiss}>
      <View style={[styles.center, { gap: 8, paddingBottom: 10 }]}>
        <SuccessMark />
        <AppText
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          variant="title"
          style={{ textAlign: 'center' }}
        >
          {kind === 'purchased'
            ? 'Mua gói thành công!'
            : 'Đã khôi phục Premium!'}
        </AppText>
        <AppText
          color={c.sub}
          style={{ textAlign: 'center', paddingHorizontal: 8 }}
        >
          Bạn có thể tạo thêm ví, đặt ngân sách không giới hạn và xuất giao dịch
          ra CSV.
        </AppText>
      </View>
      <AppButton onPress={dismiss}>Tiếp tục</AppButton>
    </Sheet>
  );
}
