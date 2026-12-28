import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useColors } from '../../theme/Appearance';
import { styles as s } from '../../components/common';

const shapes = {
  add: 'M5 3H15L20 8V21H5Z M14 3V9H20 M9 14H16 M12.5 10.5V17.5',
  trend: 'M3 20V15 M9 20V12 M15 20V15 M21 20V10 M3 10L9 5L14 9L21 2 M15 2H21V8',
  categories:
    'M2 7Q2 4 5 4H10L13 7H20Q22 7 22 9V17Q22 20 19 20H5Q2 20 2 17Z M2 10H22',
  classify: 'M3 4H13L22 13L13 22L3 12Z M9 9A1 1 0 1 1 7 9A1 1 0 1 1 9 9',
  repeat:
    'M4 11V6Q4 4 6 4H18Q20 4 20 6V10 M4 9H20 M8 2V6 M16 2V6 M6 15A6 6 0 0 1 17 16L18 18M18 14V18H14 M18 20A7 7 0 0 1 6 18L5 16 M5 20V16H9',
  budget:
    'M9 7L6 3H18L15 7M8 7H16C24 16 22 21 16 21H8C2 21 0 16 8 7Z M14 12H11C9 12 9 15 11 15H13C15 15 15 18 13 18H10 M12 11V12 M12 18V19',
  wallets:
    'M19 7V3L5 5Q3 5 3 8V18Q3 21 6 21H20V7H4 M21 11H16A3 3 0 0 0 16 17H21Z M16 14H16.2',
  transfer: 'M3 7H21L16 2 M21 17H3L8 22',
  cycle: 'M20 7A9 9 0 1 0 21 14 M20 3V8H15 M12 7V12L15 14',
  calendar:
    'M3 7Q3 4 6 4H18Q21 4 21 7V18Q21 21 18 21H6Q3 21 3 18Z M7 2V6 M17 2V6 M3 9H21 M8 13H9 M14 13H15 M8 17H9',
  report: 'M10 3A9 9 0 1 0 21 14H10Z M14 2V10H22A9 9 0 0 0 14 2Z',
  privacy: 'M12 2L20 5V11Q20 18 12 22Q4 18 4 11V5Z M8 12L11 15L16 9',
  bell: 'M5 10A7 7 0 0 1 19 10Q19 15 21 17H3Q5 15 5 10 M10 20Q12 23 14 20',
  goal: 'M19 10A8 8 0 1 1 14 5 M14 10A4 4 0 1 0 15 14 M11 13L21 3 M17 3V7H21',
  backup:
    'M6 18A5 5 0 0 1 5 8A7 7 0 0 1 18 9A5 5 0 0 1 18 18 M12 21V11L8 15 M12 11L16 15',
  export: 'M4 15V20H20V15 M12 3V15L7 10 M12 15L17 10',
  lock: 'M5 10H19V21H5Z M8 10V7A4 4 0 0 1 16 7V10 M12 14V17',
  settings: 'M3 7H8 M12 7H21 M3 17H12 M16 17H21 M8 5H12V9H8Z M12 15H16V19H12Z',
};
export type SymbolName = keyof typeof shapes;
interface IconProps {
  name: SymbolName;
  muted?: boolean;
  style?: StyleProp<ViewStyle>;
}
export function UtilityIcon({ name, muted, style }: IconProps) {
  const c = useColors();
  const blue = name === 'bell';
  return (
    <View
      style={[
        s.center,
        {
          width: 48,
          height: 48,
          borderRadius: 16,
          backgroundColor: muted ? c.canvas : blue ? c.tint : c.foam,
        },
        style,
      ]}
    >
      <Svg width={26} height={26} viewBox="0 0 24 24">
        <Path
          d={shapes[name]}
          fill="none"
          stroke={muted ? c.sub : blue ? c.primary : c.lagoon}
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
