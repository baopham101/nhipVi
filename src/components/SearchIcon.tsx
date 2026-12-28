import Svg, { Circle, Path } from 'react-native-svg';
import { useColors } from '../theme/Appearance';
export function SearchIcon() {
  const c = useColors();
  return (
    <Svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke={c.link}
      strokeWidth={2}
    >
      <Circle cx={10} cy={10} r={7} />
      <Path d="M15 15L21 21" strokeLinecap="round" />
    </Svg>
  );
}
