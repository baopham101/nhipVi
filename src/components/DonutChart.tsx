import { useTween } from '../theme/motion';
import { Animated, View, type ViewStyle, type StyleProp } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { AppText, styles } from './common';
import { useColors } from '../theme/Appearance';
interface ChartProps {
  segments: readonly {
    color: string;
    fraction: number;
    onPress?: () => void;
  }[];
  count: number;
  size?: number;
  style?: StyleProp<ViewStyle>;
}
export function DonutChart({ segments, count, size = 126, style }: ChartProps) {
  const c = useColors();
  const reveal = useTween(1, 380, false, 0);
  const length = 2 * Math.PI * 51;
  return (
    <View style={[styles.center, { width: size, height: size }, style]}>
      <Animated.View
        style={{
          position: 'absolute',
          opacity: reveal,
          transform: [
            {
              scale: reveal.interpolate({
                inputRange: [0, 1],
                outputRange: [0.87, 1],
              }),
            },
            {
              rotate: reveal.interpolate({
                inputRange: [0, 1],
                outputRange: ['-16deg', '0deg'],
              }),
            },
          ],
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 126 126">
          <Circle
            cx={63}
            cy={63}
            r={51}
            stroke={c.canvas}
            strokeWidth={24}
            fill="none"
          />
          {segments.map(({ color, fraction, onPress }, i) => {
            const start =
              segments.slice(0, i).reduce((v, s) => v + s.fraction, 0) * 360;
            const span = Math.max(
              0.1,
              length * fraction - (segments.length === 1 ? 0 : 2),
            );
            return (
              <Circle
                key={color + i}
                cx={63}
                cy={63}
                r={51}
                fill="none"
                stroke={color}
                strokeWidth={24}
                strokeDasharray={[span, length]}
                transform={`rotate(${start - 90} 63 63)`}
                onPress={onPress}
              />
            );
          })}
        </Svg>
      </Animated.View>
      <View style={styles.center} pointerEvents="none">
        <AppText variant="title">{count}</AppText>
        <AppText variant="caption" color={c.sub}>
          giao dịch
        </AppText>
      </View>
    </View>
  );
}
