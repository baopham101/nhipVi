import { useColors } from '../../theme/Appearance';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { WalletIcon as Symbol } from '../../services/wallets';
import { styles as s } from '../../components/common';
const paths: Record<Symbol, string> = {
  cash: 'M2 5H22V19H2Z M12 9a3 3 0 1 0 .01 0M5 9V10M19 14V15',
  bank: 'M2 8L12 2L22 8Z M5 11V18 M10 11V18 M14 11V18 M19 11V18 M2 21H22',
  digital:
    'M20 10V7H5Q2 7 3 4L16 2V7 M3 5V18Q3 21 6 21H20V16 M22 11H16Q12 14 16 16H22Z',
  credit:
    'M4 4H20Q22 4 22 6V18Q22 20 20 20H4Q2 20 2 18V6Q2 4 4 4Z M2 9H22 M6 15H11',
  saving:
    'M3 12Q4 6 12 6H16L20 3V9L22 11V15H19L17 20H14V18H9V20H6L5 16Q1 16 2 10 M9 9H13M17 11V12',
  travel: 'M4 7H20V21H4Z M9 7V3H15V7M8 7V21M16 7V21',
};
export function WalletIcon({ icon, color }: { icon: Symbol; color: string }) {
  const c = useColors();
  return (
    <View
      style={[
        s.center,
        {
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: color + (c.dark ? '55' : '1A'),
        },
      ]}
    >
      <Svg width={25} height={25} viewBox="0 0 24 24">
        <Path
          d={paths[icon]}
          stroke={c.dark ? c.ink : color}
          fill="none"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
