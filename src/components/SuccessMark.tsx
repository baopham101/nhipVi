import { Animated } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useColors } from '../theme/Appearance';
import { useTween } from '../theme/motion';
import { styles } from './common';

export function SuccessMark() {
  const c = useColors();
  const progress = useTween(1, 340, false, 0);
  return (
    <Animated.View
      accessible={false}
      style={[
        styles.center,
        {
          width: 68,
          height: 68,
          borderRadius: 34,
          backgroundColor: c.foam,
          opacity: progress,
          transform: [
            {
              scale: progress.interpolate({
                inputRange: [0, 0.8, 1],
                outputRange: [0.7, 1.05, 1],
              }),
            },
          ],
        },
      ]}
    >
      <Svg width={36} height={36} viewBox="0 0 32 32">
        <Path
          d="M6 16L13 23L26 9"
          fill="none"
          stroke={c.positive}
          strokeWidth={3.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Animated.View>
  );
}
